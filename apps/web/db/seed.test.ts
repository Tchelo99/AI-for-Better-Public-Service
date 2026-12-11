import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { createDatabase, runMigrations } from "./client";
import { briefs, cases, consents, professionals } from "./schema";
import { seed } from "./seed";
import { seedBriefs, seedProfessionals } from "./seed-data";

function freshDb() {
  const db = createDatabase(":memory:");
  runMigrations(db);
  return db;
}

describe("seed", () => {
  it("loads 2 professionals, 4 briefs with consent, 1 case", () => {
    const db = freshDb();
    expect(seed(db)).toEqual({ professionals: 2, briefs: 4, cases: 1 });
    expect(db.select().from(professionals).all()).toHaveLength(2);
    expect(db.select().from(briefs).all()).toHaveLength(4);
    expect(db.select().from(consents).all()).toHaveLength(4);
    expect(db.select().from(cases).all()).toHaveLength(1);
  });

  it("is idempotent", () => {
    const db = freshDb();
    seed(db);
    seed(db);
    expect(db.select().from(briefs).all()).toHaveLength(4);
  });

  it("gives the lawyer 2 new briefs, including Yasmine's", () => {
    const db = freshDb();
    seed(db);
    const lawyerNew = db
      .select()
      .from(briefs)
      .where(eq(briefs.professionalId, "pro-lawyer-ferhat"))
      .all()
      .filter((b) => b.status === "new");
    expect(lawyerNew.map((b) => b.clientFirstName).sort()).toEqual(["Karim", "Yasmine"]);
  });

  it("uses fictional professionals only", () => {
    expect(seedProfessionals.every((p) => p.fictional)).toBe(true);
  });

  it("never marks a seed article as verified (FR-30, until checked on joradp.dz)", () => {
    const all = seedBriefs.flatMap((b) => b.content.citedArticles);
    expect(all.length).toBeGreaterThan(0);
    expect(all.every((c) => c.verified === false)).toBe(true);
  });

  it("includes one lawyer brief with no cited article (sourced-or-silent demo)", () => {
    const empty = seedBriefs.filter(
      (b) => b.content.kind === "lawyer" && b.content.citedArticles.length === 0,
    );
    expect(empty).toHaveLength(1);
  });

  it("has an apartment brief with 2 missing documents", () => {
    const apt = seedBriefs.find(
      (b) => b.content.kind === "notary" && b.content.deedType === "apartment_sale",
    );
    expect(apt?.content.kind === "notary" && apt.content.documentsMissing).toHaveLength(2);
  });
});
