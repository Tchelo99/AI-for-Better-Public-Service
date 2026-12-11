/**
 * Loads the fictional demo data. Usage: pnpm db:seed
 * Applies migrations first, then replaces all demo rows (idempotent).
 * Every record is validated with the Zod schemas before insertion.
 */
import {
  BriefRecordSchema,
  CaseSchema,
  ProfessionalSchema,
} from "@/lib/brief";
import { getChecklist } from "@/lib/checklists";
import { createDatabase, databasePath, runMigrations, type Db } from "./client";
import { briefs, cases, consents, drafts, professionals } from "./schema";
import { seedBriefs, seedCases, seedProfessionals } from "./seed-data";

function validate() {
  const pros = seedProfessionals.map((p) => ProfessionalSchema.parse(p));
  const records = seedBriefs.map((b) => BriefRecordSchema.parse(b));
  const caseRows = seedCases.map((c) => CaseSchema.parse(c));

  // Notary documents must reference items of their deed-type checklist.
  for (const r of records) {
    if (r.content.kind !== "notary") continue;
    const ids = new Set(getChecklist(r.content.deedType).items.map((i) => i.id));
    const refs = [
      ...r.content.documentsInHand.map((d) => d.type),
      ...r.content.documentsMissing,
    ];
    const unknown = refs.filter((id) => !ids.has(id));
    if (unknown.length) {
      throw new Error(`Brief ${r.id}: unknown checklist items ${unknown.join(", ")}`);
    }
  }
  return { pros, records, caseRows };
}

export function seed(db: Db) {
  const { pros, records, caseRows } = validate();
  db.transaction((tx) => {
    tx.delete(drafts).run();
    tx.delete(cases).run();
    tx.delete(consents).run();
    tx.delete(briefs).run();
    tx.delete(professionals).run();

    tx.insert(professionals).values(pros).run();
    for (const r of records) {
      tx.insert(briefs)
        .values({
          id: r.id,
          professionalId: r.professionalId,
          kind: r.content.kind,
          clientFirstName: r.clientFirstName,
          wilaya: r.wilaya,
          summary: r.summary,
          receivedAt: r.receivedAt,
          status: r.status,
          declineReason: r.declineReason ?? null,
          content: r.content,
        })
        .run();
      tx.insert(consents)
        .values({ briefId: r.id, givenAt: r.consent.givenAt, scope: r.consent.scope })
        .run();
    }
    if (caseRows.length) tx.insert(cases).values(caseRows).run();
  });
  return { professionals: pros.length, briefs: records.length, cases: caseRows.length };
}

// Run when executed directly (tsx db/seed.ts).
if (process.argv[1] && /seed\.ts$/.test(process.argv[1])) {
  const db = createDatabase();
  runMigrations(db);
  const counts = seed(db);
  console.log(`Seeded ${databasePath()}:`, counts);
}
