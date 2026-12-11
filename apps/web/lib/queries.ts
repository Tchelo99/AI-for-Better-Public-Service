/**
 * Read queries for the professional app. Every brief query inner-joins `consents`:
 * a brief without a consent record is never returned (FR-10).
 */
import "server-only";
import { and, count, desc, eq } from "drizzle-orm";
import { briefs, cases, consents } from "@/db/schema";
import { db } from "@/lib/db";
import { t } from "@/lib/i18n";
import type { Brief } from "@/lib/brief";

/** Short label for a brief: lawyer case type or notary deed type. */
export function briefTypeLabel(content: Brief): string {
  return content.kind === "lawyer" ? content.caseType : t.deedTypes[content.deedType];
}

export function countNewBriefs(professionalId: string): number {
  const [row] = db
    .select({ n: count() })
    .from(briefs)
    .innerJoin(consents, eq(consents.briefId, briefs.id))
    .where(and(eq(briefs.professionalId, professionalId), eq(briefs.status, "new")))
    .all();
  return row?.n ?? 0;
}

export function listRecentCases(professionalId: string, limit = 5) {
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
    .all()
    .map((c) => ({
      id: c.id,
      label: `${c.clientFirstName} · ${briefTypeLabel(c.content)}`,
    }));
}
