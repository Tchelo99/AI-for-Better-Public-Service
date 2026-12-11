import { describe, expect, it, vi } from "vitest";
import Anthropic from "@anthropic-ai/sdk";
import type { LawyerBrief } from "@/lib/brief";
import { seedBriefs } from "@/db/seed-data";
import { generateDraft, type DraftClient } from "./generate";
import { DRAFT_SYSTEM_PROMPT, MISSING_VALUE, buildDraftUserMessage } from "./prompt";
import { validateDraft } from "./validate";

const TODAY = "2026-12-11";

function lawyerBrief(id: string): LawyerBrief {
  const record = seedBriefs.find((b) => b.id === id);
  if (!record || record.content.kind !== "lawyer") throw new Error(`no lawyer brief ${id}`);
  return record.content;
}

const YASMINE = lawyerBrief("brief-yasmine-licenciement");
const KARIM = lawyerBrief("brief-karim-salaires");

const GOOD = {
  title: "Mise en demeure : licenciement sans préavis",
  body_markdown: [
    "Madame, Monsieur,",
    "Le 2 décembre 2026, Yasmine B. a été licenciée oralement, sans décision écrite.",
    "Le licenciement doit respecter la procédure prévue par la loi [1] et le délai-congé [2].",
    "Nous vous mettons en demeure de régulariser sous 8 jours. Rappel : la procédure [1].",
    `Signature : ${MISSING_VALUE}`,
  ].join("\n\n"),
  citations: [
    { marker: "[2]", articleId: "loi-90-11-art-73-4" },
    { marker: "[1]", articleId: "loi-90-11-art-73-2" },
  ],
};

describe("buildDraftUserMessage", () => {
  it("contains the brief facts and only the brief's articles", () => {
    const msg = buildDraftUserMessage(YASMINE, TODAY);
    expect(msg).toContain(YASMINE.facts);
    expect(msg).toContain(`Date du jour : ${TODAY}`);
    for (const a of YASMINE.citedArticles) expect(msg).toContain(`id="${a.id}"`);
    expect(msg.match(/<article id=/g)).toHaveLength(YASMINE.citedArticles.length);
  });

  it("sorts the timeline and adds the retry note", () => {
    const msg = buildDraftUserMessage(YASMINE, TODAY, "raison X");
    expect(msg.indexOf("2020-11-01")).toBeLessThan(msg.indexOf("2026-12-02"));
    expect(msg).toContain("raison X");
  });

  it("system prompt forbids other sources and invented values", () => {
    expect(DRAFT_SYSTEM_PROMPT).toContain("<articles>");
    expect(DRAFT_SYSTEM_PROMPT).toContain(MISSING_VALUE);
  });
});

describe("validateDraft", () => {
  it("accepts a well-cited draft and orders citations by first use", () => {
    const result = validateDraft(GOOD, YASMINE, TODAY);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.draft.citations).toEqual([
        { marker: "[1]", articleId: "loi-90-11-art-73-2" },
        { marker: "[2]", articleId: "loi-90-11-art-73-4" },
      ]);
    }
  });

  it("drops declared citations the body does not use", () => {
    const result = validateDraft(
      { ...GOOD, citations: [...GOOD.citations, { marker: "[3]", articleId: "loi-90-11-art-73" }] },
      YASMINE,
      TODAY,
    );
    expect(result.ok && result.draft.citations.map((c) => c.marker)).toEqual(["[1]", "[2]"]);
  });

  it("rejects an article that is not in the brief", () => {
    const result = validateDraft(
      { ...GOOD, citations: [GOOD.citations[0], { marker: "[1]", articleId: "code-civil-art-124" }] },
      YASMINE,
      TODAY,
    );
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.issues).toContainEqual({
        code: "unknown_article",
        marker: "[1]",
        articleId: "code-civil-art-124",
      });
    }
  });

  it("rejects a body marker missing from citations", () => {
    const result = validateDraft({ ...GOOD, citations: [GOOD.citations[1]] }, YASMINE, TODAY);
    expect(!result.ok && result.issues).toContainEqual({ code: "unknown_marker", marker: "[2]" });
  });

  it("rejects one marker mapped to two articles", () => {
    const result = validateDraft(
      { ...GOOD, citations: [...GOOD.citations, { marker: "[1]", articleId: "loi-90-11-art-73" }] },
      YASMINE,
      TODAY,
    );
    expect(!result.ok && result.issues).toContainEqual({ code: "conflicting_marker", marker: "[1]" });
  });

  it("rejects a draft with no citation at all", () => {
    const result = validateDraft(
      { ...GOOD, body_markdown: "Madame, Monsieur, veuillez payer.", citations: [] },
      YASMINE,
      TODAY,
    );
    expect(!result.ok && result.issues).toContainEqual({ code: "no_citation" });
  });

  it("rejects amounts and years that are not in the brief", () => {
    const result = validateDraft(
      { ...GOOD, body_markdown: `${GOOD.body_markdown}\n\nSoit 150 000 DA depuis 2019 [1].` },
      YASMINE,
      TODAY,
    );
    expect(!result.ok && result.issues).toEqual([
      { code: "unsupported_number", value: "150000" },
      { code: "unsupported_number", value: "2019" },
    ]);
  });

  it("allows dates from the brief in any format, small integers and today", () => {
    const body = `${GOOD.body_markdown}\n\nEmbauchée le 01/11/2020, Blida, le 11 décembre 2026, sous 15 jours [1].`;
    expect(validateDraft({ ...GOOD, body_markdown: body }, YASMINE, TODAY).ok).toBe(true);
  });

  it("rejects a malformed output", () => {
    const result = validateDraft({ title: "", body_markdown: "x" }, YASMINE, TODAY);
    expect(!result.ok && result.issues[0].code).toBe("schema");
  });
});

// --- generateDraft with a fake client (no API call) -------------------------

function fakeResponse(parsed: unknown, stop_reason = "end_turn") {
  return {
    model: "claude-sonnet-5-5",
    stop_reason,
    parsed_output: parsed,
    usage: { input_tokens: 1200, output_tokens: 800 },
  };
}

function fakeClient(...responses: unknown[]) {
  const parse = vi.fn();
  for (const r of responses) {
    if (r instanceof Error) parse.mockRejectedValueOnce(r);
    else parse.mockResolvedValueOnce(r);
  }
  return { client: { beta: { messages: { parse } } } as unknown as DraftClient, parse };
}

const quiet = () => {};

describe("generateDraft", () => {
  it("refuses a brief without cited articles and never calls the model (AC-5)", async () => {
    const { client, parse } = fakeClient();
    const result = await generateDraft({ client, brief: KARIM, caseId: "c1", today: TODAY, log: quiet });
    expect(result).toEqual({ ok: false, code: "no_sources" });
    expect(parse).not.toHaveBeenCalled();
  });

  it("returns a validated draft and logs the call", async () => {
    const { client, parse } = fakeClient(fakeResponse(GOOD));
    const log = vi.fn();
    const result = await generateDraft({ client, brief: YASMINE, caseId: "c1", today: TODAY, log });
    expect(result.ok).toBe(true);
    expect(result.ok && result.attempts).toBe(1);
    expect(parse).toHaveBeenCalledTimes(1);
    const params = parse.mock.calls[0][0];
    expect(params.model).toBe("claude-sonnet-5-5");
    expect(params.fallbacks).toBe("default");
    expect(params.output_config.effort).toBe("medium");
    expect(log.mock.calls[0][0]).toMatch(
      /^\[draft\] case=c1 attempt=1 model=claude-sonnet-5-5 duration=\d+ms tokens_in=1200 tokens_out=800 validation=ok$/,
    );
  });

  it("retries once when an article is unknown, then succeeds", async () => {
    const bad = { ...GOOD, citations: [{ marker: "[1]", articleId: "x" }, GOOD.citations[0]] };
    const { client, parse } = fakeClient(fakeResponse(bad), fakeResponse(GOOD));
    const result = await generateDraft({ client, brief: YASMINE, caseId: "c1", today: TODAY, log: quiet });
    expect(result.ok && result.attempts).toBe(2);
    expect(result.ok && result.usage).toEqual({ inputTokens: 2400, outputTokens: 1600 });
    expect(parse.mock.calls[1][0].messages[0].content).toContain("absent du brief (x)");
  });

  it("gives up after the retry", async () => {
    const bad = { ...GOOD, citations: [] };
    const { client, parse } = fakeClient(fakeResponse(bad), fakeResponse(bad));
    const result = await generateDraft({ client, brief: YASMINE, caseId: "c1", today: TODAY, log: quiet });
    expect(result.ok).toBe(false);
    expect(!result.ok && result.code).toBe("invalid_output");
    expect(parse).toHaveBeenCalledTimes(2);
  });

  it("treats a truncated response as invalid", async () => {
    const { client } = fakeClient(fakeResponse(null, "max_tokens"), fakeResponse(null, "max_tokens"));
    const result = await generateDraft({ client, brief: YASMINE, caseId: "c1", today: TODAY, log: quiet });
    expect(!result.ok && result.code).toBe("invalid_output");
  });

  it("stops on a refusal", async () => {
    const { client, parse } = fakeClient(fakeResponse(null, "refusal"));
    const result = await generateDraft({ client, brief: YASMINE, caseId: "c1", today: TODAY, log: quiet });
    expect(result).toEqual({ ok: false, code: "refused" });
    expect(parse).toHaveBeenCalledTimes(1);
  });

  it("maps a missing configuration to not_configured", async () => {
    const result = await generateDraft({
      client: () => {
        throw new Anthropic.AnthropicError("Could not resolve authentication method");
      },
      brief: YASMINE,
      caseId: "c1",
      today: TODAY,
      log: quiet,
    });
    expect(result).toEqual({ ok: false, code: "not_configured" });
  });

  it("maps an API connection failure to api_error", async () => {
    const { client } = fakeClient(new Anthropic.APIConnectionError({ message: "offline" }));
    const result = await generateDraft({ client, brief: YASMINE, caseId: "c1", today: TODAY, log: quiet });
    expect(result).toEqual({ ok: false, code: "api_error" });
  });
});
