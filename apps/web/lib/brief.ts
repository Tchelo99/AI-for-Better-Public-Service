/**
 * The brief: the one data object of the web MVP (PRD section 7).
 * Defined once here; Drizzle tables, the inbox, the case page, the draft action
 * and (later) the mobile app all read these types.
 *
 * "Sourced or silent": every cited article carries its text, article number, date,
 * official link, confidence level and a `verified` flag. Unverified articles are
 * allowed in data but must be shown with an "à vérifier" badge, never as verified.
 */
import { z } from "zod";

// ---------------------------------------------------------------------------
// Official sources

/**
 * Hosts accepted as official sources. Journal officiel first; official procedure
 * pages live under gov.dz. Keep this list short and explicit.
 */
export const OFFICIAL_SOURCE_HOSTS = ["joradp.dz", "gov.dz", "mjustice.dz"] as const;

export function isOfficialSourceUrl(value: string): boolean {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return false;
  const host = url.hostname.toLowerCase();
  return OFFICIAL_SOURCE_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));
}

// ---------------------------------------------------------------------------
// Building blocks

export const ConfidenceSchema = z.enum(["high", "medium", "low"]);
export type Confidence = z.infer<typeof ConfidenceSchema>;

export const CitationSchema = z.object({
  id: z.string().min(1),
  /** Name of the text, e.g. "Loi relative aux relations de travail". */
  textName: z.string().min(1),
  /** Reference of the text, e.g. "Loi n° 90-11". */
  textRef: z.string().min(1),
  /** Article number as written in the text, e.g. "73" or "73-4". */
  article: z.string().min(1),
  /** Short excerpt copied from the official text. */
  excerpt: z.string().min(1),
  /** Date of the text (ISO date). */
  textDate: z.iso.date(),
  /** Link to the official source (joradp.dz or an official .gov.dz page). */
  url: z.url().refine(isOfficialSourceUrl, {
    message: "La source doit être un site officiel (joradp.dz, gov.dz).",
  }),
  confidence: ConfidenceSchema,
  /** True only once the excerpt was checked against the official text. */
  verified: z.boolean(),
});
export type Citation = z.infer<typeof CitationSchema>;

export const PartySchema = z.object({
  name: z.string().min(1),
  /** employeur, salarié, vendeur, acquéreur, héritier… */
  role: z.string().min(1),
});
export type Party = z.infer<typeof PartySchema>;

export const TimelineEventSchema = z.object({
  date: z.iso.date(),
  event: z.string().min(1),
});
export type TimelineEvent = z.infer<typeof TimelineEventSchema>;

export const DocumentRefSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  type: z.string().min(1),
  receivedAt: z.iso.date(),
});
export type DocumentRef = z.infer<typeof DocumentRefSchema>;

const uniqueCitationIds = (articles: Citation[]) =>
  new Set(articles.map((a) => a.id)).size === articles.length;
const uniqueCitationIdsMessage = "Chaque article cité doit avoir un identifiant unique.";

// ---------------------------------------------------------------------------
// Brief variants

export const LawyerBriefSchema = z.object({
  kind: z.literal("lawyer"),
  caseType: z.string().min(1),
  facts: z.string().min(1),
  timeline: z.array(TimelineEventSchema),
  parties: z.array(PartySchema).min(1),
  clientRequest: z.string().min(1),
  documents: z.array(DocumentRefSchema),
  citedArticles: z
    .array(CitationSchema)
    .refine(uniqueCitationIds, uniqueCitationIdsMessage),
  openQuestions: z.array(z.string().min(1)),
});
export type LawyerBrief = z.infer<typeof LawyerBriefSchema>;

/** Deed types with a document checklist (FR-31). */
export const DEED_TYPES = ["apartment_sale", "inheritance"] as const;
export const DeedTypeSchema = z.enum(DEED_TYPES);
export type DeedType = z.infer<typeof DeedTypeSchema>;

export const NotaryBriefSchema = z.object({
  kind: z.literal("notary"),
  deedType: DeedTypeSchema,
  parties: z.array(PartySchema).min(1),
  asset: z.string().min(1),
  operation: z.string().min(1),
  documentsInHand: z.array(DocumentRefSchema),
  documentsMissing: z.array(z.string().min(1)),
  citedArticles: z
    .array(CitationSchema)
    .refine(uniqueCitationIds, uniqueCitationIdsMessage),
});
export type NotaryBrief = z.infer<typeof NotaryBriefSchema>;

export const BriefSchema = z.discriminatedUnion("kind", [
  LawyerBriefSchema,
  NotaryBriefSchema,
]);
export type Brief = z.infer<typeof BriefSchema>;

// ---------------------------------------------------------------------------
// Records

export const ProfessionSchema = z.enum(["lawyer", "notary"]);
export type Profession = z.infer<typeof ProfessionSchema>;

export const ProfessionalSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  profession: ProfessionSchema,
  specialties: z.array(z.string().min(1)),
  wilaya: z.string().min(1),
  verified: z.boolean(),
  /** Demo data only: every profile must be fictional. */
  fictional: z.literal(true),
});
export type Professional = z.infer<typeof ProfessionalSchema>;

export const BriefStatusSchema = z.enum(["new", "accepted", "declined"]);
export type BriefStatus = z.infer<typeof BriefStatusSchema>;

export const DeclineReasonSchema = z.object({
  code: z.enum(["out_of_scope", "unavailable", "other"]),
  note: z.string().optional(),
});
export type DeclineReason = z.infer<typeof DeclineReasonSchema>;

/** No brief reaches a professional without explicit user consent. */
export const ConsentSchema = z.object({
  givenAt: z.iso.datetime({ offset: true }),
  scope: z.string().min(1),
});
export type Consent = z.infer<typeof ConsentSchema>;

export const BriefRecordSchema = z
  .object({
    id: z.string().min(1),
    professionalId: z.string().min(1),
    clientFirstName: z.string().min(1),
    wilaya: z.string().min(1),
    summary: z.string().min(1),
    receivedAt: z.iso.datetime({ offset: true }),
    status: BriefStatusSchema,
    declineReason: DeclineReasonSchema.optional(),
    consent: ConsentSchema,
    content: BriefSchema,
  })
  .refine((r) => r.status !== "declined" || r.declineReason !== undefined, {
    message: "Une demande refusée doit avoir un motif.",
    path: ["declineReason"],
  });
export type BriefRecord = z.infer<typeof BriefRecordSchema>;

export const CaseSchema = z.object({
  id: z.string().min(1),
  briefId: z.string().min(1),
  professionalId: z.string().min(1),
  acceptedAt: z.iso.datetime({ offset: true }),
  status: z.literal("open"),
});
export type Case = z.infer<typeof CaseSchema>;

// ---------------------------------------------------------------------------
// Draft (the one AI action)

export const DraftCitationSchema = z.object({
  /** Marker as it appears in the body, e.g. "[1]". */
  marker: z.string().regex(/^\[\d+\]$/),
  /** Must be the id of a citation present in the brief (checked in T10). */
  articleId: z.string().min(1),
});
export type DraftCitation = z.infer<typeof DraftCitationSchema>;

/** Structured output expected from the model (FR-26). */
export const DraftOutputSchema = z.object({
  title: z.string().min(1),
  body_markdown: z.string().min(1),
  citations: z.array(DraftCitationSchema),
});
export type DraftOutput = z.infer<typeof DraftOutputSchema>;

export const DraftSchema = z.object({
  id: z.string().min(1),
  caseId: z.string().min(1),
  kind: z.literal("mise_en_demeure"),
  title: z.string().min(1),
  bodyMarkdown: z.string(),
  citations: z.array(DraftCitationSchema),
  model: z.string().min(1),
  createdAt: z.iso.datetime({ offset: true }),
  updatedAt: z.iso.datetime({ offset: true }),
});
export type Draft = z.infer<typeof DraftSchema>;
