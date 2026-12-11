import { describe, expect, it } from "vitest";
import { createDatabase, runMigrations } from "./client";
import { BriefActionError, acceptBrief, declineBrief, saveDraft, updateDraft } from "./mutations";
import { getBrief, getCaseIdForBrief, getDraftForCase } from "./queries";
import { seed } from "./seed";

const LAWYER = "pro-lawyer-ferhat";
const NOTARY = "pro-notary-bouzid";
const YASMINE = "brief-yasmine-licenciement";
const KARIM = "brief-karim-salaires";

function seededDb() {
  const db = createDatabase(":memory:");
  runMigrations(db);
  seed(db);
  return db;
}

describe("acceptBrief", () => {
  it("accepts a new brief and creates a case", () => {
    const db = seededDb();
    const { caseId } = acceptBrief(db, LAWYER, YASMINE);
    expect(getBrief(db, LAWYER, YASMINE)?.status).toBe("accepted");
    expect(getCaseIdForBrief(db, YASMINE)).toBe(caseId);
  });

  it("is idempotent", () => {
    const db = seededDb();
    const first = acceptBrief(db, LAWYER, YASMINE);
    expect(acceptBrief(db, LAWYER, YASMINE)).toEqual(first);
  });

  it("refuses another professional's brief", () => {
    const db = seededDb();
    expect(() => acceptBrief(db, NOTARY, YASMINE)).toThrow(BriefActionError);
    expect(getBrief(db, LAWYER, YASMINE)?.status).toBe("new");
  });

  it("refuses a declined brief", () => {
    const db = seededDb();
    declineBrief(db, LAWYER, KARIM, { code: "unavailable" });
    expect(() => acceptBrief(db, LAWYER, KARIM)).toThrow(/declined/);
  });
});

describe("declineBrief", () => {
  it("declines with a reason", () => {
    const db = seededDb();
    declineBrief(db, LAWYER, KARIM, { code: "out_of_scope" });
    const b = getBrief(db, LAWYER, KARIM);
    expect(b?.status).toBe("declined");
    expect(b?.declineReason).toEqual({ code: "out_of_scope" });
  });

  it("requires a note for 'other'", () => {
    const db = seededDb();
    expect(() => declineBrief(db, LAWYER, KARIM, { code: "other", note: "  " })).toThrow(
      BriefActionError,
    );
    declineBrief(db, LAWYER, KARIM, { code: "other", note: "Conflit d'intérêts" });
    expect(getBrief(db, LAWYER, KARIM)?.declineReason).toEqual({
      code: "other",
      note: "Conflit d'intérêts",
    });
  });

  it("refuses an accepted brief", () => {
    const db = seededDb();
    acceptBrief(db, LAWYER, YASMINE);
    expect(() => declineBrief(db, LAWYER, YASMINE, { code: "unavailable" })).toThrow(
      BriefActionError,
    );
  });

  it("rejects an unknown reason code", () => {
    const db = seededDb();
    expect(() =>
      declineBrief(db, LAWYER, KARIM, { code: "bored" } as never),
    ).toThrow(BriefActionError);
  });
});

describe("saveDraft", () => {
  const draft = {
    title: "Mise en demeure",
    bodyMarkdown: "Texte [1]",
    citations: [{ marker: "[1]", articleId: "loi-90-11-art-73" }],
    model: "claude-sonnet-5-5",
  };

  it("stores one draft per case and replaces it on regeneration", () => {
    const db = seededDb();
    const { caseId } = acceptBrief(db, LAWYER, YASMINE);
    const first = saveDraft(db, LAWYER, caseId, draft);
    const second = saveDraft(db, LAWYER, caseId, { ...draft, title: "Version 2" });
    expect(second.draftId).not.toBe(first.draftId);
    const stored = getDraftForCase(db, LAWYER, caseId);
    expect(stored?.id).toBe(second.draftId);
    expect(stored?.title).toBe("Version 2");
    expect(stored?.citations).toEqual(draft.citations);
  });

  it("refuses another professional's case and notary cases", () => {
    const db = seededDb();
    const { caseId } = acceptBrief(db, LAWYER, YASMINE);
    expect(() => saveDraft(db, NOTARY, caseId, draft)).toThrow(BriefActionError);
    expect(getDraftForCase(db, NOTARY, caseId)).toBeUndefined();
    expect(() => saveDraft(db, NOTARY, "case-rachid-succession", draft)).toThrow(
      expect.objectContaining({ code: "not_found" }),
    );
  });
});

describe("updateDraft", () => {
  const draft = {
    title: "Mise en demeure",
    bodyMarkdown: "Selon [1] et [2].",
    citations: [
      { marker: "[1]", articleId: "loi-90-11-art-73" },
      { marker: "[2]", articleId: "loi-90-11-art-73-2" },
    ],
    model: "claude-sonnet-5-5",
  };

  it("saves edits and drops citations whose chip was deleted", () => {
    const db = seededDb();
    const { caseId } = acceptBrief(db, LAWYER, YASMINE);
    const { draftId } = saveDraft(db, LAWYER, caseId, draft);
    const at = new Date("2026-12-11T10:00:00Z");
    updateDraft(db, LAWYER, caseId, draftId, { title: "  ", bodyMarkdown: "Selon [2] et [9]." }, at);
    const stored = getDraftForCase(db, LAWYER, caseId);
    expect(stored?.bodyMarkdown).toBe("Selon [2] et [9].");
    expect(stored?.title).toBe("Mise en demeure");
    expect(stored?.citations).toEqual([draft.citations[1]]);
    expect(stored?.updatedAt).toBe(at.toISOString());
  });

  it("refuses a replaced draft and another professional", () => {
    const db = seededDb();
    const { caseId } = acceptBrief(db, LAWYER, YASMINE);
    const old = saveDraft(db, LAWYER, caseId, draft);
    saveDraft(db, LAWYER, caseId, draft);
    const edit = { title: "x", bodyMarkdown: "y" };
    expect(() => updateDraft(db, LAWYER, caseId, old.draftId, edit)).toThrow(BriefActionError);
    const current = getDraftForCase(db, LAWYER, caseId)!;
    expect(() => updateDraft(db, NOTARY, caseId, current.id, edit)).toThrow(BriefActionError);
  });
});
