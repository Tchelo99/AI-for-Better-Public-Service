import { describe, expect, it } from "vitest";
import { createDatabase, runMigrations } from "./client";
import { acceptBrief } from "./mutations";
import { countNewBriefs, getBrief, getCase, listBriefs, listCases } from "./queries";
import { briefs } from "./schema";
import { seed } from "./seed";
import { seedBriefs } from "./seed-data";

const LAWYER = "pro-lawyer-ferhat";

function seededDb() {
  const db = createDatabase(":memory:");
  runMigrations(db);
  seed(db);
  return db;
}

/** Inserts a brief for the lawyer WITHOUT a consent record. */
function insertBriefWithoutConsent(db: ReturnType<typeof seededDb>) {
  const template = seedBriefs[0]!;
  db.insert(briefs)
    .values({
      id: "brief-no-consent",
      professionalId: LAWYER,
      kind: "lawyer",
      clientFirstName: "Sans",
      wilaya: "Blida",
      summary: "Brief sans consentement.",
      receivedAt: "2026-12-11T08:00:00+01:00",
      status: "new",
      content: template.content,
    })
    .run();
}

describe("brief queries", () => {
  it("lists the lawyer's briefs newest first", () => {
    const list = listBriefs(seededDb(), LAWYER);
    expect(list.map((b) => b.clientFirstName)).toEqual(["Yasmine", "Karim"]);
  });

  it("filters by status", () => {
    const db = seededDb();
    expect(listBriefs(db, LAWYER, "new")).toHaveLength(2);
    expect(listBriefs(db, LAWYER, "accepted")).toHaveLength(0);
    expect(listBriefs(db, "pro-notary-bouzid", "accepted")).toHaveLength(1);
  });

  it("never returns another professional's brief", () => {
    const db = seededDb();
    expect(getBrief(db, LAWYER, "brief-nadia-appartement")).toBeUndefined();
  });

  it("FR-10: hides a brief without a consent record", () => {
    const db = seededDb();
    insertBriefWithoutConsent(db);
    expect(listBriefs(db, LAWYER).map((b) => b.id)).not.toContain("brief-no-consent");
    expect(getBrief(db, LAWYER, "brief-no-consent")).toBeUndefined();
    expect(countNewBriefs(db, LAWYER)).toBe(2);
  });

  it("returns the consent with each brief", () => {
    const b = getBrief(seededDb(), LAWYER, "brief-yasmine-licenciement");
    expect(b?.consent.givenAt).toBeTruthy();
    expect(b?.content.kind).toBe("lawyer");
  });
});

describe("case queries", () => {
  it("returns a case with its brief for its owner only", () => {
    const db = seededDb();
    const c = getCase(db, "pro-notary-bouzid", "case-rachid-succession");
    expect(c?.brief.clientFirstName).toBe("Rachid");
    expect(c?.brief.content.kind).toBe("notary");
    expect(getCase(db, LAWYER, "case-rachid-succession")).toBeUndefined();
  });

  it("lists a new case after acceptance", () => {
    const db = seededDb();
    expect(listCases(db, LAWYER)).toHaveLength(0);
    const { caseId } = acceptBrief(db, LAWYER, "brief-yasmine-licenciement");
    const list = listCases(db, LAWYER);
    expect(list.map((c) => c.id)).toEqual([caseId]);
    expect(list[0]?.brief.status).toBe("accepted");
  });
});
