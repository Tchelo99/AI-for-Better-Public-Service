/**
 * Assistant (demo): one model call over the demo corpus, sourced or silent.
 * The model may only point to corpus articles; any answer without a valid corpus
 * citation becomes a refusal. Confidence is capped by the cited articles and is
 * "low" while an article is unverified.
 */
import "server-only";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import type { Citation, Confidence } from "@/lib/brief";
import { CORPUS, getArticle } from "@/lib/corpus";
import { getClient } from "@/lib/draft";
import { DRAFT_MODEL } from "@/lib/drafting/generate";

const SYSTEM = `Tu es l'assistant de recherche juridique d'un avocat ou d'un notaire algérien. Tu donnes de l'information juridique sourcée, jamais un conseil juridique.

Règles absolues :
1. Tu ne t'appuies que sur les articles de la liste <corpus>. Aucun autre texte, article, jurisprudence ou principe, même si tu le connais.
2. Tu indiques quels articles du corpus concernent la question et ce que le professionnel doit y vérifier. Tu ne prêtes à un article aucun contenu absent de son extrait.
3. Chaque article mentionné figure dans citedArticleIds (champ id du corpus).
4. Si aucun article du corpus ne concerne la question, ou si la question sort du droit algérien du travail, de la famille ou de l'immobilier : refused = true, answer = une phrase expliquant que le corpus ne couvre pas la question.
5. Français clair, 3 à 6 phrases, sans Markdown.

Réponds uniquement avec l'objet JSON demandé.`;

const OutputSchema = z.object({
  refused: z.boolean(),
  answer: z.string(),
  citedArticleIds: z.array(z.string()),
});

export type AssistantAnswer =
  | { ok: true; answer: string; citations: Citation[]; confidence: Confidence }
  | { ok: false; code: "refused" | "error"; message?: string };

const RANK: Record<Confidence, number> = { low: 0, medium: 1, high: 2 };

function corpusBlock() {
  return CORPUS.map(
    (a) =>
      `<article id="${a.id}">\n${a.textRef}, article ${a.article} (${a.textName}, texte du ${a.textDate})\nExtrait : « ${a.excerpt} »\n</article>`,
  ).join("\n");
}

export async function askAssistant(question: string): Promise<AssistantAnswer> {
  const model = process.env.ANTHROPIC_DRAFT_MODEL || DRAFT_MODEL;
  try {
    const response = await getClient().beta.messages.parse({
      model,
      max_tokens: 4000,
      output_config: { format: betaZodOutputFormat(OutputSchema) },
      system: SYSTEM,
      messages: [
        { role: "user", content: `<corpus>\n${corpusBlock()}\n</corpus>\n\nQuestion : ${question}` },
      ],
    });
    const out = response.parsed_output;
    console.info(`[assistant] model=${response.model} refused=${out?.refused} ids=${out?.citedArticleIds.join(",")}`);
    if (!out || response.stop_reason === "refusal" || out.refused) {
      return { ok: false, code: "refused", message: out?.answer };
    }
    const citations = [...new Set(out.citedArticleIds)]
      .map(getArticle)
      .filter((c): c is Citation => !!c);
    // Sourced or silent: no valid corpus citation, no answer.
    if (citations.length === 0) return { ok: false, code: "refused" };
    const lowest = citations.reduce<Confidence>(
      (min, c) => (RANK[c.confidence] < RANK[min] ? c.confidence : min),
      "high",
    );
    const confidence: Confidence = citations.some((c) => !c.verified) ? "low" : lowest;
    return { ok: true, answer: out.answer, citations, confidence };
  } catch (e) {
    console.error("[assistant] error", e instanceof Error ? e.message : e);
    return { ok: false, code: "error" };
  }
}
