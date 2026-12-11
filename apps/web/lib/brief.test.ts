import { describe, expect, it } from "vitest";
import {
  BriefRecordSchema,
  BriefSchema,
  CitationSchema,
  DraftOutputSchema,
  LawyerBriefSchema,
  NotaryBriefSchema,
  ProfessionalSchema,
  isOfficialSourceUrl,
  type Citation,
  type LawyerBrief,
  type NotaryBrief,
} from "./brief";

// Test fixtures only. Fictional people; article content is a placeholder marked
// verified: false, as real excerpts must be copied from joradp.dz (FR-30).
const citation: Citation = {
  id: "cit-1",
  textName: "Texte de test",
  textRef: "Loi n° 00-00",
  article: "1",
  excerpt: "[extrait de test]",
  textDate: "2000-01-01",
  url: "https://www.joradp.dz/",
  confidence: "medium",
  verified: false,
};

const lawyerBrief: LawyerBrief = {
  kind: "lawyer",
  caseType: "Licenciement",
  facts: "Faits de test.",
  timeline: [{ date: "2026-01-15", event: "Événement de test" }],
  parties: [
    { name: "Cliente Test", role: "salariée" },
    { name: "Société Test", role: "employeur" },
  ],
  clientRequest: "Demande de test.",
  documents: [{ id: "doc-1", name: "Contrat", type: "contrat", receivedAt: "2026-01-20" }],
  citedArticles: [citation],
  openQuestions: ["Question de test ?"],
};

const notaryBrief: NotaryBrief = {
  kind: "notary",
  deedType: "apartment_sale",
  parties: [{ name: "Vendeur Test", role: "vendeur" }],
  asset: "Appartement de test",
  operation: "Vente",
  documentsInHand: [],
  documentsMissing: ["Pièce manquante de test"],
  citedArticles: [],
};

const record = {
  id: "brief-1",
  professionalId: "pro-1",
  clientFirstName: "Test",
  wilaya: "Blida",
  summary: "Résumé de test.",
  receivedAt: "2026-12-10T09:00:00+01:00",
  status: "new" as const,
  consent: { givenAt: "2026-12-10T08:55:00+01:00", scope: "partage du brief" },
  content: lawyerBrief,
};

describe("isOfficialSourceUrl", () => {
  it.each([
    "https://www.joradp.dz/HFR/Index.htm",
    "https://joradp.dz/",
    "https://www.mtess.gov.dz/",
    "https://www.mjustice.dz/",
  ])("accepts %s", (url) => expect(isOfficialSourceUrl(url)).toBe(true));

  it.each([
    "https://example.com/joradp.dz",
    "https://joradp.dz.example.com/",
    "https://notjoradp.dz/",
    "ftp://www.joradp.dz/",
    "pas une url",
  ])("rejects %s", (url) => expect(isOfficialSourceUrl(url)).toBe(false));
});

describe("CitationSchema", () => {
  it("accepts a complete citation", () => {
    expect(CitationSchema.safeParse(citation).success).toBe(true);
  });

  it("rejects a non-official source", () => {
    const r = CitationSchema.safeParse({ ...citation, url: "https://blog.example.com/loi" });
    expect(r.success).toBe(false);
  });

  it("requires a confidence level", () => {
    const { confidence: _omit, ...rest } = citation;
    void _omit;
    expect(CitationSchema.safeParse(rest).success).toBe(false);
    expect(CitationSchema.safeParse({ ...citation, confidence: "certain" }).success).toBe(false);
  });

  it("requires a dated text", () => {
    expect(CitationSchema.safeParse({ ...citation, textDate: "1990" }).success).toBe(false);
  });

  it("requires the verified flag", () => {
    const { verified: _omit, ...rest } = citation;
    void _omit;
    expect(CitationSchema.safeParse(rest).success).toBe(false);
  });
});

describe("BriefSchema", () => {
  it("parses a lawyer brief", () => {
    const r = BriefSchema.parse(lawyerBrief);
    expect(r.kind).toBe("lawyer");
  });

  it("parses a notary brief", () => {
    const r = BriefSchema.parse(notaryBrief);
    expect(r.kind).toBe("notary");
  });

  it("rejects an unknown kind", () => {
    expect(BriefSchema.safeParse({ ...lawyerBrief, kind: "bailiff" }).success).toBe(false);
  });

  it("rejects duplicate cited article ids", () => {
    const r = LawyerBriefSchema.safeParse({
      ...lawyerBrief,
      citedArticles: [citation, { ...citation }],
    });
    expect(r.success).toBe(false);
  });

  it("rejects an unknown deed type", () => {
    expect(NotaryBriefSchema.safeParse({ ...notaryBrief, deedType: "donation" }).success).toBe(
      false,
    );
  });

  it("rejects a bad timeline date", () => {
    const r = LawyerBriefSchema.safeParse({
      ...lawyerBrief,
      timeline: [{ date: "15/01/2026", event: "x" }],
    });
    expect(r.success).toBe(false);
  });
});

describe("BriefRecordSchema", () => {
  it("accepts a record with consent", () => {
    expect(BriefRecordSchema.safeParse(record).success).toBe(true);
  });

  it("rejects a record without consent", () => {
    const { consent: _omit, ...rest } = record;
    void _omit;
    expect(BriefRecordSchema.safeParse(rest).success).toBe(false);
  });

  it("requires a reason when declined", () => {
    expect(BriefRecordSchema.safeParse({ ...record, status: "declined" }).success).toBe(false);
    expect(
      BriefRecordSchema.safeParse({
        ...record,
        status: "declined",
        declineReason: { code: "unavailable" },
      }).success,
    ).toBe(true);
  });
});

describe("ProfessionalSchema", () => {
  const pro = {
    id: "pro-1",
    name: "Maître Test",
    profession: "lawyer",
    specialties: ["droit du travail"],
    wilaya: "Blida",
    verified: false,
    fictional: true,
  };

  it("accepts a fictional profile", () => {
    expect(ProfessionalSchema.safeParse(pro).success).toBe(true);
  });

  it("rejects a non-fictional profile", () => {
    expect(ProfessionalSchema.safeParse({ ...pro, fictional: false }).success).toBe(false);
  });
});

describe("DraftOutputSchema", () => {
  it("accepts the structured model output", () => {
    const r = DraftOutputSchema.safeParse({
      title: "Mise en demeure",
      body_markdown: "Texte [1].",
      citations: [{ marker: "[1]", articleId: "cit-1" }],
    });
    expect(r.success).toBe(true);
  });

  it("rejects malformed markers", () => {
    const r = DraftOutputSchema.safeParse({
      title: "Mise en demeure",
      body_markdown: "Texte.",
      citations: [{ marker: "1", articleId: "cit-1" }],
    });
    expect(r.success).toBe(false);
  });
});
