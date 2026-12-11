import { describe, expect, it } from "vitest";
import { createDatabase, runMigrations } from "./client";
import { BriefActionError, acceptBrief, declineBrief } from "./mutations";
import { getBrief, getCaseIdForBrief } from "./queries";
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
