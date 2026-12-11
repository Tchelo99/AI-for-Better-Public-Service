/**
 * Draft body <-> editor conversion (FR-19). The draft is stored as simple Markdown
 * (what the prompt asks for: paragraphs, ## / ### headings, lists, bold, italic)
 * with citation markers "[n]". The editor works on HTML in and TipTap JSON out.
 *
 * Deliberately small and strict instead of a full Markdown library: the format is
 * ours, both directions are tested, and a marker only becomes a citation chip when
 * the draft declares it (sourced or silent: no chip without an article).
 * Pure module, shared by the server and the editor.
 */
import type { DraftCitation } from "@/lib/brief";

const MARKER_RE = /\[\d+\]/g;

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function inlineToHtml(text: string, byMarker: Map<string, string>): string {
  let html = escapeHtml(text)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*(?!\s)(.+?)\*(?!\*)/g, "$1<em>$2</em>")
    .replace(/(^|[\s(])_(?!\s)(.+?)_(?=$|[\s.,;:!?)])/g, "$1<em>$2</em>");
  html = html.replace(MARKER_RE, (marker) => {
    const articleId = byMarker.get(marker);
    if (!articleId) return marker;
    return `<span data-citation="" data-marker="${marker}" data-article-id="${escapeHtml(articleId)}">${marker}</span>`;
  });
  return html;
}

type Block =
  | { kind: "heading"; level: 2 | 3; text: string }
  | { kind: "list"; ordered: boolean; items: string[] }
  | { kind: "paragraph"; lines: string[] };

const BULLET_RE = /^\s*[-*+]\s+(.*)$/;
const ORDERED_RE = /^\s*\d+[.)]\s+(.*)$/;
const HEADING_RE = /^(#{1,6})\s+(.*)$/;

function toBlocks(markdown: string): Block[] {
  const blocks: Block[] = [];
  let paragraph: string[] | null = null;
  let list: Extract<Block, { kind: "list" }> | null = null;
  const flush = () => {
    if (paragraph) blocks.push({ kind: "paragraph", lines: paragraph });
    if (list) blocks.push(list);
    paragraph = null;
    list = null;
  };

  for (const raw of markdown.replace(/\r\n?/g, "\n").split("\n")) {
    const line = raw.trimEnd();
    if (line.trim() === "") {
      // A blank line ends a paragraph; a list stays open for a following item.
      if (paragraph) flush();
      continue;
    }
    const heading = HEADING_RE.exec(line);
    if (heading) {
      flush();
      blocks.push({ kind: "heading", level: heading[1].length >= 3 ? 3 : 2, text: heading[2] });
      continue;
    }
    const bullet = BULLET_RE.exec(line);
    const ordered = bullet ? null : ORDERED_RE.exec(line);
    const item = bullet ?? ordered;
    if (item) {
      const isOrdered = ordered !== null;
      if (!list || list.ordered !== isOrdered) {
        flush();
        list = { kind: "list", ordered: isOrdered, items: [] };
      }
      list.items.push(item[1]);
      continue;
    }
    if (list) flush();
    (paragraph ??= []).push(line.trim());
  }
  flush();
  return blocks;
}

/** Markdown body -> editor HTML. Undeclared markers stay plain text. */
export function markdownToHtml(markdown: string, citations: DraftCitation[]): string {
  const byMarker = new Map(citations.map((c) => [c.marker, c.articleId]));
  return toBlocks(markdown)
    .map((b) => {
      switch (b.kind) {
        case "heading":
          return `<h${b.level}>${inlineToHtml(b.text, byMarker)}</h${b.level}>`;
        case "list": {
          const tag = b.ordered ? "ol" : "ul";
          const items = b.items.map((i) => `<li><p>${inlineToHtml(i, byMarker)}</p></li>`).join("");
          return `<${tag}>${items}</${tag}>`;
        }
        case "paragraph":
          return `<p>${b.lines.map((l) => inlineToHtml(l, byMarker)).join("<br>")}</p>`;
      }
    })
    .join("");
}

// --- editor JSON -> Markdown ---------------------------------------------------

/** Subset of TipTap's JSONContent used here (kept local: no editor import server-side). */
export type EditorNode = {
  type?: string;
  attrs?: Record<string, unknown>;
  content?: EditorNode[];
  marks?: { type: string }[];
  text?: string;
};

function inlineToMarkdown(nodes: EditorNode[] = []): string {
  return nodes
    .map((n) => {
      if (n.type === "citation") return String(n.attrs?.marker ?? "");
      if (n.type === "hardBreak") return "\n";
      if (n.type !== "text" || !n.text) return "";
      const marks = new Set((n.marks ?? []).map((m) => m.type));
      let text = n.text;
      if (marks.has("italic")) text = `*${text}*`;
      if (marks.has("bold")) text = `**${text}**`;
      return text;
    })
    .join("");
}

function listItemText(item: EditorNode): string {
  return (item.content ?? [])
    .map((child) => inlineToMarkdown(child.content).replace(/\n/g, " "))
    .join(" ");
}

/** Editor document -> Markdown body, the format stored in the database. */
export function docToMarkdown(doc: EditorNode): string {
  return (doc.content ?? [])
    .map((block) => {
      switch (block.type) {
        case "heading": {
          const level = block.attrs?.level === 3 ? "###" : "##";
          return `${level} ${inlineToMarkdown(block.content).replace(/\n/g, " ")}`;
        }
        case "bulletList":
          return (block.content ?? []).map((i) => `- ${listItemText(i)}`).join("\n");
        case "orderedList":
          return (block.content ?? []).map((i, n) => `${n + 1}. ${listItemText(i)}`).join("\n");
        case "paragraph":
          return inlineToMarkdown(block.content);
        default:
          return inlineToMarkdown(block.content);
      }
    })
    .filter((s) => s.trim() !== "")
    .join("\n\n");
}

/** Citations whose marker still appears in the body, in order of first use. */
export function keepUsedCitations(
  markdown: string,
  citations: DraftCitation[],
): DraftCitation[] {
  const byMarker = new Map(citations.map((c) => [c.marker, c]));
  const used = new Set(markdown.match(MARKER_RE) ?? []);
  return [...used].flatMap((m) => {
    const c = byMarker.get(m);
    return c ? [c] : [];
  });
}
