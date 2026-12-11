/**
 * Server-side guardrails on the model output (FR-26, FR-27). Pure, unit-tested.
 *
 * - The output must match DraftOutputSchema.
 * - Every citation must point to an article present in the brief.
 * - Every marker in the body must be declared in `citations`, with one article each.
 * - The body must carry at least one marker (sourced or silent).
 * - Numbers (amounts, dates, references) must come from the brief or today's date;
 *   small integers (1 to 31: days, delays) are allowed. A heuristic against
 *   invented values, on top of the prompt rule.
 */
import { DraftOutputSchema, type DraftOutput, type LawyerBrief } from "@/lib/brief";

export type DraftIssue =
  | { code: "schema"; detail: string }
  | { code: "no_citation" }
  | { code: "unknown_article"; marker: string; articleId: string }
  | { code: "unknown_marker"; marker: string }
  | { code: "conflicting_marker"; marker: string }
  | { code: "unsupported_number"; value: string };

export type DraftValidation =
  | { ok: true; draft: DraftOutput }
  | { ok: false; issues: DraftIssue[] };

const MARKER_RE = /\[\d+\]/g;
const NUMBER_RE = /\d+(?:[   .]\d{3})*(?:,\d+)?/g;
const MAX_FREE_INTEGER = 31;

function normalizeNumber(raw: string): string {
  const [intPart, decimals] = raw.replace(/[   .]/g, "").split(",");
  const int = intPart.replace(/^0+(?=\d)/, "");
  return decimals ? `${int},${decimals}` : int;
}

function numbersIn(text: string): string[] {
  return (text.match(NUMBER_RE) ?? []).map(normalizeNumber);
}

/** Numbers the draft may use: everything in the brief, plus today's date. */
function allowedNumbers(brief: LawyerBrief, today: string): Set<string> {
  return new Set(numbersIn(`${JSON.stringify(brief)} ${today}`));
}

export function validateDraft(
  output: unknown,
  brief: LawyerBrief,
  today: string,
): DraftValidation {
  const parsed = DraftOutputSchema.safeParse(output);
  if (!parsed.success) {
    return { ok: false, issues: [{ code: "schema", detail: parsed.error.message }] };
  }
  const draft = parsed.data;
  const issues: DraftIssue[] = [];
  const articleIds = new Set(brief.citedArticles.map((a) => a.id));

  // Marker -> article map; one article per marker.
  const byMarker = new Map<string, string>();
  for (const c of draft.citations) {
    if (!articleIds.has(c.articleId)) {
      issues.push({ code: "unknown_article", marker: c.marker, articleId: c.articleId });
    }
    const existing = byMarker.get(c.marker);
    if (existing !== undefined && existing !== c.articleId) {
      issues.push({ code: "conflicting_marker", marker: c.marker });
    }
    byMarker.set(c.marker, c.articleId);
  }

  const usedMarkers = new Set(draft.body_markdown.match(MARKER_RE) ?? []);
  if (usedMarkers.size === 0) issues.push({ code: "no_citation" });
  for (const marker of usedMarkers) {
    if (!byMarker.has(marker)) issues.push({ code: "unknown_marker", marker });
  }

  const allowed = allowedNumbers(brief, today);
  const seen = new Set<string>();
  for (const value of numbersIn(draft.body_markdown.replace(MARKER_RE, " "))) {
    if (seen.has(value)) continue;
    seen.add(value);
    const small = /^\d+$/.test(value) && Number(value) <= MAX_FREE_INTEGER;
    if (!small && !allowed.has(value)) issues.push({ code: "unsupported_number", value });
  }

  if (issues.length > 0) return { ok: false, issues };

  // Keep only citations actually used in the body, in order of first appearance.
  const order = [...usedMarkers];
  const citations = order.map((marker) => ({ marker, articleId: byMarker.get(marker)! }));
  return { ok: true, draft: { ...draft, citations } };
}

/** Short French summary of the issues, fed back to the model on retry. */
export function describeIssues(issues: DraftIssue[]): string {
  return issues
    .map((i) => {
      switch (i.code) {
        case "schema":
          return "réponse hors format";
        case "no_citation":
          return "aucun marqueur de citation dans le corps";
        case "unknown_article":
          return `le marqueur ${i.marker} renvoie à un article absent du brief (${i.articleId})`;
        case "unknown_marker":
          return `le marqueur ${i.marker} n'est pas déclaré dans citations`;
        case "conflicting_marker":
          return `le marqueur ${i.marker} renvoie à plusieurs articles`;
        case "unsupported_number":
          return `la valeur ${i.value} n'apparaît pas dans le brief`;
      }
    })
    .join(" ; ");
}
