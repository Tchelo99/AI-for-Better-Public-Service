/**
 * Write operations on briefs (FR-8, FR-9). Parameterised by the database for tests.
 * Both go through getBrief(), so they only touch a consented brief addressed to the
 * acting professional.
 */
import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { CaseSchema, DeclineReasonSchema, type DeclineReason } from "@/lib/brief";
import type { Db } from "./client";
import { getBrief, getCaseIdForBrief } from "./queries";
import { briefs, cases } from "./schema";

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
