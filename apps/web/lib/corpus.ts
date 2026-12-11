/**
 * Demo corpus for "Textes officiels" and the assistant: every distinct article cited
 * by the fictional seed briefs. Same sourced-or-silent rules as the briefs: articles
 * stay "à vérifier" until checked against the Journal officiel.
 */
import type { Citation } from "@/lib/brief";
import { seedBriefs } from "@/db/seed-data";

const byId = new Map<string, Citation>();
for (const b of seedBriefs) for (const c of b.content.citedArticles) byId.set(c.id, c);

export const CORPUS: Citation[] = [...byId.values()].sort(
  (a, b) => a.textRef.localeCompare(b.textRef) || a.article.localeCompare(b.article, "fr", { numeric: true }),
);

export function getArticle(id: string): Citation | undefined {
  return byId.get(id);
}

/** Simple accent-insensitive keyword filter over text name, reference, article and excerpt. */
export function searchCorpus(query: string): Citation[] {
  const norm = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  const terms = norm(query).split(/\s+/).filter(Boolean);
  if (!terms.length) return CORPUS;
  return CORPUS.filter((c) => {
    const hay = norm(`${c.textName} ${c.textRef} ${c.article} ${c.excerpt}`);
    return terms.every((t) => hay.includes(t));
  });
}

/** Groups articles by official text, in corpus order. */
export function groupByText(items: Citation[]) {
  const groups = new Map<string, { textRef: string; textName: string; items: Citation[] }>();
  for (const c of items) {
    const g = groups.get(c.textRef) ?? { textRef: c.textRef, textName: c.textName, items: [] };
    g.items.push(c);
    groups.set(c.textRef, g);
  }
  return [...groups.values()];
}
