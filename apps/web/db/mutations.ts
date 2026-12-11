/**
 * Write operations on briefs (FR-8, FR-9). Parameterised by the database for tests.
 * Both go through getBrief(), so they only touch a consented brief addressed to the
 * acting professional.
 */
import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import {
  CaseSchema,
  DeclineReasonSchema,
  DraftSchema,
  type DeclineReason,
  type DraftCitation,
} from "@/lib/brief";
import type { Db } from "./client";
import { keepUsedCitations } from "@/lib/drafting/markdown";
import { getBrief, getCase, getCaseIdForBrief, getDraftForCase } from "./queries";
import { briefs, cases, drafts } from "./schema";

export class BriefActionError extends Error {
  constructor(
    public readonly code: "not_found" | "not_new" | "invalid_reason",
    message: string,
  ) {
    super(message);
    this.name = "BriefActionError";
  }
}

/**
 * Accepts a new brief: status -> accepted and a case is created (one per brief).
 * Idempotent: accepting an already accepted brief returns its existing case.
 */
export function acceptBrief(
  db: Db,
  professionalId: string,
  briefId: string,
  now: Date = new Date(),
): { caseId: string } {
  const brief = getBrief(db, professionalId, briefId);
  if (!brief) throw new BriefActionError("not_found", `Brief ${briefId} not found`);

  if (brief.status === "accepted") {
    const existing = getCaseIdForBrief(db, briefId);
    if (existing) return { caseId: existing };
  }
  if (brief.status !== "new" && brief.status !== "accepted") {
    throw new BriefActionError("not_new", `Brief ${briefId} is ${brief.status}`);
  }

  const row = CaseSchema.parse({
    id: `case-${randomUUID()}`,
    briefId,
    professionalId,
    acceptedAt: now.toISOString(),
    status: "open",
  });

  db.transaction((tx) => {
    tx.update(briefs)
      .set({ status: "accepted" })
      .where(and(eq(briefs.id, briefId), eq(briefs.professionalId, professionalId)))
      .run();
    tx.insert(cases).values(row).run();
  });
  return { caseId: row.id };
}

/** Declines a new brief with a reason. "other" requires a note. */
export function declineBrief(
  db: Db,
  professionalId: string,
  briefId: string,
  reason: DeclineReason,
): void {
  const parsed = DeclineReasonSchema.safeParse(reason);
  const note = parsed.success ? parsed.data.note?.trim() : undefined;
  if (!parsed.success || (parsed.data.code === "other" && !note)) {
    throw new BriefActionError("invalid_reason", "A decline reason is required");
  }

  const brief = getBrief(db, professionalId, briefId);
  if (!brief) throw new BriefActionError("not_found", `Brief ${briefId} not found`);
  if (brief.status !== "new") {
    throw new BriefActionError("not_new", `Brief ${briefId} is ${brief.status}`);
  }

  db.update(briefs)
    .set({
      status: "declined",
      declineReason: { code: parsed.data.code, ...(note ? { note } : {}) },
    })
    .where(and(eq(briefs.id, briefId), eq(briefs.professionalId, professionalId)))
    .run();
}

/**
 * Stores the generated draft of a case (FR-26). One draft per case: a new
 * generation replaces the previous one (FR-21 "Régénérer"). Only the professional
 * who owns the case can write it.
 */
export function saveDraft(
  db: Db,
  professionalId: string,
  caseId: string,
  draft: { title: string; bodyMarkdown: string; citations: DraftCitation[]; model: string },
  now: Date = new Date(),
): { draftId: string } {
  const found = getCase(db, professionalId, caseId);
  if (!found) throw new BriefActionError("not_found", `Case ${caseId} not found`);
  if (found.brief.content.kind !== "lawyer") {
    throw new BriefActionError("not_found", `Case ${caseId} has no lawyer brief`);
  }

  const at = now.toISOString();
  const row = DraftSchema.parse({
    id: `draft-${randomUUID()}`,
    caseId,
    kind: "mise_en_demeure",
    ...draft,
    createdAt: at,
    updatedAt: at,
  });
  db.transaction((tx) => {
    tx.delete(drafts).where(eq(drafts.caseId, caseId)).run();
    tx.insert(drafts).values(row).run();
  });
  return { draftId: row.id };
}

/**
 * Saves the lawyer's edits (FR-21 autosave). Citations are recomputed from the
 * body: a chip the lawyer deleted drops its article; nothing new can be added.
 * Fails with not_found if the draft was replaced meanwhile (regeneration).
 */
export function updateDraft(
  db: Db,
  professionalId: string,
  caseId: string,
  draftId: string,
  edit: { title: string; bodyMarkdown: string },
  now: Date = new Date(),
): { updatedAt: string } {
  const current = getDraftForCase(db, professionalId, caseId);
  if (!current || current.id !== draftId) {
    throw new BriefActionError("not_found", `Draft ${draftId} not found`);
  }
  const title = edit.title.trim() || current.title;
  const updatedAt = now.toISOString();
  db.update(drafts)
    .set({
      title,
      bodyMarkdown: edit.bodyMarkdown,
      citations: keepUsedCitations(edit.bodyMarkdown, current.citations),
      updatedAt,
    })
    .where(eq(drafts.id, draftId))
    .run();
  return { updatedAt };
}
