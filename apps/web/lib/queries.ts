/**
 * App-facing queries bound to the server database. Logic lives in db/queries.ts
 * (consent-gated, FR-10); this file only binds it to the singleton and adds labels.
 */
import "server-only";
import * as q from "@/db/queries";
import type { Brief, BriefStatus } from "@/lib/brief";
import { db } from "@/lib/db";
import { t } from "@/lib/i18n";

/** Short label for a brief: lawyer case type or notary deed type. */
export function briefTypeLabel(content: Brief): string {
  return content.kind === "lawyer" ? content.caseType : t.deedTypes[content.deedType];
}

export const countNewBriefs = (professionalId: string) =>
  q.countNewBriefs(db, professionalId);

export const listBriefs = (professionalId: string, status?: BriefStatus) =>
  q.listBriefs(db, professionalId, status);

export const getBrief = (professionalId: string, briefId: string) =>
  q.getBrief(db, professionalId, briefId);

export const getCaseIdForBrief = (briefId: string) => q.getCaseIdForBrief(db, briefId);

export function listRecentCases(professionalId: string, limit = 5) {
  return q.listRecentCases(db, professionalId, limit).map((c) => ({
    id: c.id,
    label: `${c.clientFirstName} · ${briefTypeLabel(c.content)}`,
  }));
}

export const listCases = (professionalId: string) => q.listCases(db, professionalId);

export const getCase = (professionalId: string, caseId: string) =>
  q.getCase(db, professionalId, caseId);

export const getDraftForCase = (professionalId: string, caseId: string) =>
  q.getDraftForCase(db, professionalId, caseId);
