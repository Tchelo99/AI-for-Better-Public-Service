/**
 * Citation chip [n] in the draft editor (FR-19). An inline atom: it can be
 * deleted as a whole but not edited, so a marker always points to the article
 * declared for it. Parsed from the HTML produced by markdownToHtml.
 */
import { Node, mergeAttributes } from "@tiptap/react";

export const CitationNode = Node.create({
  name: "citation",
  group: "inline",
  inline: true,
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      marker: {
        default: "",
        parseHTML: (el) => el.getAttribute("data-marker") ?? "",
        renderHTML: (attrs) => ({ "data-marker": attrs.marker }),
      },
      articleId: {
        default: "",
        parseHTML: (el) => el.getAttribute("data-article-id") ?? "",
        renderHTML: (attrs) => ({ "data-article-id": attrs.articleId }),
      },
    };
  },

  parseHTML() {
    return [{ tag: "span[data-citation]" }];
  },

  renderHTML({ node, HTMLAttributes }) {
    return [
      "span",
      mergeAttributes(HTMLAttributes, {
        "data-citation": "",
        contenteditable: "false",
        role: "button",
        class:
          "mx-0.5 inline-flex cursor-pointer items-center rounded-md border border-brand/25 bg-brand-soft px-1.5 align-baseline font-sans text-[0.75em] font-semibold text-brand hover:bg-brand hover:text-white",
      }),
      String(node.attrs.marker),
    ];
  },

  renderText({ node }) {
    return String(node.attrs.marker);
  },
});
