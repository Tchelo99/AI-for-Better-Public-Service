import { describe, expect, it } from "vitest";
import { seedBriefs } from "@/db/seed-data";
import type { NotaryBrief } from "@/lib/brief";
import { checklistStatus, getChecklist } from "./index";

function notaryBrief(id: string): NotaryBrief {
  const b = seedBriefs.find((x) => x.id === id);
  if (!b || b.content.kind !== "notary") throw new Error(`no notary brief ${id}`);
  return b.content;
}

describe("checklistStatus", () => {
  it("apartment sale: counts received and lists the declared missing items", () => {
    const s = checklistStatus(notaryBrief("brief-nadia-appartement"));
    expect(s.total).toBe(getChecklist("apartment_sale").items.length);
    expect(s.received).toBe(5);
    const missing = s.items.filter((i) => i.status === "missing").map((i) => i.id);
    expect(missing).toEqual(["negative_mortgage_certificate", "property_tax_certificate"]);
  });

  it("links each received item to the client's document", () => {
    const s = checklistStatus(notaryBrief("brief-nadia-appartement"));
    const deed = s.items.find((i) => i.id === "title_deed");
    expect(deed?.status).toBe("received");
    expect(deed?.document?.name).toBeTruthy();
  });

  it("an item neither received nor declared missing is still missing", () => {
    const brief = notaryBrief("brief-nadia-appartement");
    const s = checklistStatus({ ...brief, documentsInHand: [], documentsMissing: [] });
    expect(s.received).toBe(0);
    expect(s.items.every((i) => i.status === "missing")).toBe(true);
  });
});
