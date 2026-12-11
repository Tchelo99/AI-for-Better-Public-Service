/**
 * Draft generation (FR-24 to FR-28): one Claude call, validated server-side,
 * retried once if the guardrails reject it. The client is injected so the flow
 * can be tested without the API; lib/draft.ts wires the real client.
 */
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import type { DraftOutput, LawyerBrief } from "@/lib/brief";
import { DRAFT_SYSTEM_PROMPT, buildDraftUserMessage } from "./prompt";
import { describeIssues, validateDraft, type DraftIssue } from "./validate";

/** FR-25. Opus 5.5 if draft quality falls short (CLAUDE.md). */
export const DRAFT_MODEL = "claude-sonnet-5-5";
const MAX_ATTEMPTS = 2; // FR-27: retry once

/**
 * Shape the model fills (structured outputs). Kept loose on purpose: format
 * rules (marker pattern, article ids) are checked by validateDraft, so a
 * violation becomes a retry instead of an unparseable response.
 */
const ModelDraftSchema = z.object({
  title: z.string(),
  body_markdown: z.string(),
  citations: z.array(z.object({ marker: z.string(), articleId: z.string() })),
});

export type DraftClient = { beta: { messages: Pick<Anthropic.Beta.Messages, "parse"> } };

export type DraftErrorCode =
  | "no_sources"
  | "not_configured"
  | "refused"
  | "invalid_output"
  | "api_error";

export type DraftResult =
  | {
      ok: true;
      output: DraftOutput;
      model: string;
      attempts: number;
      usage: { inputTokens: number; outputTokens: number };
    }
  | { ok: false; code: DraftErrorCode; issues?: DraftIssue[] };

type Logger = (line: string) => void;

export async function generateDraft(options: {
  client: DraftClient | (() => DraftClient);
  brief: LawyerBrief;
  caseId: string;
  /** ISO date used to date the letter. */
  today: string;
  model?: string;
  /** Server-side refusal fallback; off for gateways that reject it (e.g. OpenRouter). */
  serverFallbacks?: boolean;
  log?: Logger;
}): Promise<DraftResult> {
  const { brief, caseId, today, model = DRAFT_MODEL, serverFallbacks = true, log = console.info } = options;

  // FR-27, sourced or silent: no article, no call.
  if (brief.citedArticles.length === 0) {
    log(`[draft] case=${caseId} skipped: no cited articles`);
    return { ok: false, code: "no_sources" };
  }

  let client: DraftClient;
  try {
    client = typeof options.client === "function" ? options.client() : options.client;
  } catch (e) {
    if (e instanceof Anthropic.AnthropicError) {
      log(`[draft] case=${caseId} not configured: ${e.message}`);
      return { ok: false, code: "not_configured" };
    }
    throw e;
  }

  let lastIssues: DraftIssue[] = [];
  const usage = { inputTokens: 0, outputTokens: 0 };

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const started = Date.now();
    const retryNote = attempt > 1 ? describeIssues(lastIssues) : undefined;
    let response: Awaited<ReturnType<typeof callModel>>;
    try {
      response = await callModel(client, model, buildDraftUserMessage(brief, today, retryNote), serverFallbacks);
    } catch (e) {
      const duration = Date.now() - started;
      const code = errorCode(e);
      log(`[draft] case=${caseId} attempt=${attempt} model=${model} duration=${duration}ms error=${code}`);
      if (code === null) throw e;
      return { ok: false, code };
    }

    const duration = Date.now() - started;
    usage.inputTokens += response.usage.input_tokens;
    usage.outputTokens += response.usage.output_tokens;
    const tokens = `tokens_in=${response.usage.input_tokens} tokens_out=${response.usage.output_tokens}`;

    if (response.stop_reason === "refusal") {
      log(`[draft] case=${caseId} attempt=${attempt} model=${response.model} duration=${duration}ms ${tokens} validation=refused`);
      return { ok: false, code: "refused" };
    }

    const validation =
      response.stop_reason === "max_tokens" || response.parsed_output === null
        ? { ok: false as const, issues: [{ code: "schema" as const, detail: `stop_reason=${response.stop_reason}` }] }
        : validateDraft(response.parsed_output, brief, today);

    log(
      `[draft] case=${caseId} attempt=${attempt} model=${response.model} duration=${duration}ms ${tokens} validation=${
        validation.ok ? "ok" : validation.issues.map((i) => i.code).join(",")
      }`,
    );

    if (validation.ok) {
      return { ok: true, output: validation.draft, model: response.model, attempts: attempt, usage };
    }
    lastIssues = validation.issues;
  }

  return { ok: false, code: "invalid_output", issues: lastIssues };
}

function callModel(client: DraftClient, model: string, userMessage: string, serverFallbacks: boolean) {
  return client.beta.messages.parse({
    model,
    max_tokens: 16000,
    // Refusal fallback chosen by the API per refusal category.
    ...(serverFallbacks
      ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const }
      : {}),
    output_config: { effort: "medium", format: betaZodOutputFormat(ModelDraftSchema) },
    system: DRAFT_SYSTEM_PROMPT,
    messages: [{ role: "user", content: userMessage }],
  });
}

/** Maps SDK errors to a user-facing code; null for anything unexpected. */
function errorCode(e: unknown): DraftErrorCode | null {
  if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) {
    return "not_configured";
  }
  if (e instanceof Anthropic.APIError) return "api_error";
  if (e instanceof Anthropic.AnthropicError) return "not_configured";
  return null;
}
