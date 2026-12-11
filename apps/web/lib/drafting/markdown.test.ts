import { describe, expect, it } from "vitest";
import { docToMarkdown, keepUsedCitations, markdownToHtml, type EditorNode } from "./markdown";

const CITATIONS = [
  { marker: "[1]", articleId: "loi-90-11-art-73-2" },
  { marker: "[2]", articleId: "loi-90-11-art-73-4" },
];

describe("markdownToHtml", () => {
  it("renders headings, paragraphs with line breaks and lists", () => {
    const html = markdownToHtml(
      "## Objet\n\nMadame, Monsieur,\nNous vous écrivons.\n\n- premier\n- second\n\n1. un\n2. deux",
      [],
    );
    expect(html).toBe(
      "<h2>Objet</h2><p>Madame, Monsieur,<br>Nous vous écrivons.</p>" +
        "<ul><li><p>premier</p></li><li><p>second</p></li></ul>" +
        "<ol><li><p>un</p></li><li><p>deux</p></li></ol>",
    );
  });

  it("keeps items separated by blank lines in one list", () => {
    expect(markdownToHtml("- a\n\n- b\n\nfin", [])).toBe(
      "<ul><li><p>a</p></li><li><p>b</p></li></ul><p>fin</p>",
    );
    expect(markdownToHtml("- a\n\n1. b", [])).toBe(
      "<ul><li><p>a</p></li></ul><ol><li><p>b</p></li></ol>",
    );
  });

  it("maps # to h2 and #### to h3", () => {
    expect(markdownToHtml("# A\n\n#### B", [])).toBe("<h2>A</h2><h3>B</h3>");
  });

  it("turns declared markers into citation chips and leaves others as text", () => {
    const html = markdownToHtml("Selon la loi [1], voir aussi [3].", CITATIONS);
    expect(html).toContain(
      '<span data-citation="" data-marker="[1]" data-article-id="loi-90-11-art-73-2">[1]</span>',
    );
    expect(html).toContain("voir aussi [3].");
  });

  it("keeps the [à compléter] placeholder as text", () => {
    expect(markdownToHtml("Délai : [à compléter]", CITATIONS)).toBe(
      "<p>Délai : [à compléter]</p>",
    );
  });

  it("renders bold and italic and escapes HTML", () => {
    expect(markdownToHtml("**Objet** : *mise en demeure* <script>", [])).toBe(
      "<p><strong>Objet</strong> : <em>mise en demeure</em> &lt;script&gt;</p>",
    );
  });
});

describe("docToMarkdown", () => {
  const text = (t: string, marks: string[] = []): EditorNode => ({
    type: "text",
    text: t,
    marks: marks.map((type) => ({ type })),
  });
  const chip = (marker: string): EditorNode => ({ type: "citation", attrs: { marker } });

  it("serialises the editor document back to the stored format", () => {
    const doc: EditorNode = {
      type: "doc",
      content: [
        { type: "heading", attrs: { level: 2 }, content: [text("Objet")] },
        {
          type: "paragraph",
          content: [text("Madame,"), { type: "hardBreak" }, text("selon la loi "), chip("[1]"), text(".")],
        },
        { type: "paragraph" },
        {
          type: "bulletList",
          content: [
            { type: "listItem", content: [{ type: "paragraph", content: [text("payer", ["bold"])] }] },
            { type: "listItem", content: [{ type: "paragraph", content: [text("réintégrer", ["italic"])] }] },
          ],
        },
        {
          type: "orderedList",
          content: [{ type: "listItem", content: [{ type: "paragraph", content: [text("un")] }] }],
        },
      ],
    };
    expect(docToMarkdown(doc)).toBe(
      "## Objet\n\nMadame,\nselon la loi [1].\n\n- **payer**\n- *réintégrer*\n\n1. un",
    );
  });

  it("round-trips through markdownToHtml for the same structure", () => {
    const md = "## Objet\n\nMadame,\nselon la loi [1].\n\n- **payer**";
    const html = markdownToHtml(md, CITATIONS);
    expect(html).toBe(
      '<h2>Objet</h2><p>Madame,<br>selon la loi <span data-citation="" data-marker="[1]" data-article-id="loi-90-11-art-73-2">[1]</span>.</p>' +
        "<ul><li><p><strong>payer</strong></p></li></ul>",
    );
  });
});

describe("keepUsedCitations", () => {
  it("keeps only markers still in the body, in order of first use", () => {
    expect(keepUsedCitations("voir [2] puis [1] et [2]", CITATIONS)).toEqual([
      CITATIONS[1],
      CITATIONS[0],
    ]);
    expect(keepUsedCitations("plus de citation", CITATIONS)).toEqual([]);
    expect(keepUsedCitations("marqueur tapé [7]", CITATIONS)).toEqual([]);
  });
});
