/**
 * Prompt for the one AI action: lawyer brief -> first draft of a mise en demeure.
 * FR-24: the only legal sources are the brief's own cited articles.
 * Pure module (no SDK, no server-only) so it can be unit-tested.
 */
import type { LawyerBrief } from "@/lib/brief";

/** Placeholder the model must use for any value the brief does not give. */
export const MISSING_VALUE = "[à compléter]";

export const DRAFT_SYSTEM_PROMPT = `Tu rédiges, pour un avocat algérien, le premier projet d'une mise en demeure à partir d'un brief client. L'avocat relira, corrigera et signera le texte : c'est un projet, pas un conseil juridique.

Règles absolues :
1. Sources : tu ne t'appuies que sur les articles fournis dans la liste <articles>. Tu ne cites aucun autre texte, article, jurisprudence ou principe, même si tu le connais.
2. Citations : chaque affirmation juridique porte un marqueur numéroté [1], [2]… placé juste après elle. Chaque marqueur correspond à exactement un article de la liste, référencé par son identifiant (champ id). Réutilise le même marqueur pour le même article. Numérote dans l'ordre d'apparition.
3. Faits : tu n'inventes aucun nom, aucune date, aucun montant, aucune adresse, aucun numéro. Tu reprends les noms exactement comme ils sont écrits dans le brief. Toute valeur absente du brief est remplacée par ${MISSING_VALUE}.
4. Forme : français juridique formel, ton ferme et courtois. Structure : objet, rappel des faits, fondement juridique (avec marqueurs), demande précise, délai (${MISSING_VALUE} si le brief ne le donne pas), réserve d'action en justice, formule de politesse, signature de l'avocat (${MISSING_VALUE}).
5. Le corps est en Markdown simple (paragraphes, titres de niveau 2 ou 3, listes). Pas de tableau, pas de lien.

Réponds uniquement avec l'objet JSON demandé : title, body_markdown, citations (liste des marqueurs utilisés avec l'id de l'article correspondant).`;

function formatParties(brief: LawyerBrief): string {
  return brief.parties.map((p) => `- ${p.name} (${p.role})`).join("\n");
}

function formatTimeline(brief: LawyerBrief): string {
  return [...brief.timeline]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((e) => `- ${e.date} : ${e.event}`)
    .join("\n");
}

function formatArticles(brief: LawyerBrief): string {
  return brief.citedArticles
    .map(
      (a) =>
        `<article id="${a.id}">\n${a.textRef}, article ${a.article} (${a.textName}, texte du ${a.textDate})\nExtrait : « ${a.excerpt} »\n</article>`,
    )
    .join("\n");
}

/**
 * User message for one draft request. `today` (ISO date) is the only value not
 * taken from the brief: it dates the letter. `retryNote` explains why a previous
 * attempt was rejected (FR-27: retry once).
 */
export function buildDraftUserMessage(
  brief: LawyerBrief,
  today: string,
  retryNote?: string,
): string {
  const parts = [
    `Date du jour : ${today}`,
    `<brief>`,
    `Type d'affaire : ${brief.caseType}`,
    `Parties :\n${formatParties(brief)}`,
    `Faits :\n${brief.facts}`,
    `Chronologie :\n${formatTimeline(brief)}`,
    `Demande du client :\n${brief.clientRequest}`,
    `</brief>`,
    `<articles>\n${formatArticles(brief)}\n</articles>`,
    `Rédige le projet de mise en demeure adressé à la partie adverse, au nom du client.`,
  ];
  if (retryNote) {
    parts.push(
      `Une tentative précédente a été rejetée pour ces raisons : ${retryNote}. Corrige-les : n'utilise que les identifiants de la liste <articles> et aucune valeur absente du brief.`,
    );
  }
  return parts.join("\n\n");
}
