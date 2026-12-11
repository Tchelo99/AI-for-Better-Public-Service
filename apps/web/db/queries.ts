/**
 * Read queries, parameterised by the database so they can be unit-tested.
 * Every brief query inner-joins `consents`: a brief without a consent record is
 * never returned (FR-10, enforced here, not in the UI).
 */
import { and, count, desc, eq } from "drizzle-orm";
import {
  BriefSchema,
  type BriefRecord,
  type BriefStatus,
} from "@/lib/brief";
import type { Db } from "./client";
import { briefs, cases, consents, drafts } from "./schema";

const briefColumns = {
  id: briefs.id,
  professionalId: briefs.professionalId,
  clientFirstName: briefs.clientFirstName,
  wilaya: briefs.wilaya,
  summary: briefs.summary,
  receivedAt: briefs.receivedAt,
  status: briefs.status,
  declineReason: briefs.declineReason,
  content: briefs.content,
  consentGivenAt: consents.givenAt,
  consentScope: consents.scope,
};

type BriefRow = {
  [K in keyof typeof briefColumns]: (typeof briefColumns)[K]["_"]["data"] | null;
};

function toRecord(row: BriefRow): BriefRecord {
  return {
    id: row.id!,
    professionalId: row.professionalId!,
    clientFirstName: row.clientFirstName!,
    wilaya: row.wilaya!,
    summary: row.summary!,
    receivedAt: row.receivedAt!,
    status: row.status!,
    declineReason: row.declineReason ?? undefined,
    consent: { givenAt: row.consentGivenAt!, scope: row.consentScope! },
    // Stored JSON is re-validated on read: the schema stays the source of truth.
    content: BriefSchema.parse(row.content),
  };
}

export function countNewBriefs(db: Db, professionalId: string): number {
  const [row] = db
    .select({ n: count() })
    .from(briefs)
    .innerJoin(consents, eq(consents.briefId, briefs.id))
    .where(and(eq(briefs.professionalId, professionalId), eq(briefs.status, "new")))
    .all();
  return row?.n ?? 0;
}

/** Briefs addressed to a professional, newest first, consented only. */
export function listBriefs(
  db: Db,
  professionalId: string,
  status?: BriefStatus,
): BriefRecord[] {
  return db
    .select(briefColumns)
    .from(briefs)
    .innerJoin(consents, eq(consents.briefId, briefs.id))
    .where(
      and(
        eq(briefs.professionalId, professionalId),
        status ? eq(briefs.status, status) : undefined,
      ),
    )
    .orderBy(desc(briefs.receivedAt))
    .all()
    .map(toRecord);
}

/** One brief, only if addressed to this professional and consented. */
export function getBrief(
  db: Db,
  professionalId: string,
  briefId: string,
): BriefRecord | undefined {
  const row = db
    .select(briefColumns)
    .from(briefs)
    .innerJoin(consents, eq(consents.briefId, briefs.id))
    .where(and(eq(briefs.id, briefId), eq(briefs.professionalId, professionalId)))
    .get();
  return row ? toRecord(row) : undefined;
}

export function listRecentCases(db: Db, professionalId: string, limit = 5) {
  return db
    .select({
      id: cases.id,
      clientFirstName: briefs.clientFirstName,
      content: briefs.content,
    })
    .from(cases)
    .innerJoin(briefs, eq(briefs.id, cases.briefId))
    .innerJoin(consents, eq(consents.briefId, briefs.id))
    .where(eq(cases.professionalId, professionalId))
    .orderBy(desc(cases.acceptedAt))
    .limit(limit)
    .all();
}

/** Case id for an accepted brief, if any. */
export function getCaseIdForBrief(db: Db, briefId: string): string | undefined {
  return db
    .select({ id: cases.id })
    .from(cases)
    .where(eq(cases.briefId, briefId))
    .get()?.id;
}

export type CaseWithBrief = {
  id: string;
  acceptedAt: string;
  status: "open";
  brief: BriefRecord;
};

/** Cases of a professional, newest first, each with its (consented) brief. */
export function listCases(db: Db, professionalId: string): CaseWithBrief[] {
  return db
    .select({
      caseId: cases.id,
      acceptedAt: cases.acceptedAt,
      caseStatus: cases.status,
      ...briefColumns,
    })
    .from(cases)
    .innerJoin(briefs, eq(briefs.id, cases.briefId))
    .innerJoin(consents, eq(consents.briefId, briefs.id))
    .where(eq(cases.professionalId, professionalId))
    .orderBy(desc(cases.acceptedAt))
    .all()
    .map(({ caseId, acceptedAt, caseStatus, ...row }) => ({
      id: caseId,
      acceptedAt,
      status: caseStatus,
      brief: toRecord(row),
    }));
}

/** One case, only if it belongs to this professional and its brief is consented. */
export function getCase(
  db: Db,
  professionalId: string,
  caseId: string,
): CaseWithBrief | undefined {
  const row = db
    .select({
      caseId: cases.id,
      acceptedAt: cases.acceptedAt,
      caseStatus: cases.status,
      ...briefColumns,
    })
    .from(cases)
    .innerJoin(briefs, eq(briefs.id, cases.briefId))
    .innerJoin(consents, eq(consents.briefId, briefs.id))
    .where(and(eq(cases.id, caseId), eq(cases.professionalId, professionalId)))
    .get();
  if (!row) return undefined;
  const { caseId: id, acceptedAt, caseStatus, ...brief } = row;
  return { id, acceptedAt, status: caseStatus, brief: toRecord(brief) };
}

/** The current draft of a case, if any. Ownership is checked through getCase. */
export function getDraftForCase(db: Db, professionalId: string, caseId: string) {
  if (!getCase(db, professionalId, caseId)) return undefined;
  return db.select().from(drafts).where(eq(drafts.caseId, caseId)).get();
}
