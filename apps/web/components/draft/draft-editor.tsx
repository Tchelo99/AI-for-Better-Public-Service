"use client";

import { useEffect, useRef } from "react";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { NodeSelection } from "@tiptap/pm/state";
import { Bold, Heading2, Italic, List, ListOrdered } from "lucide-react";
import type { DraftCitation } from "@/lib/brief";
import { docToMarkdown, markdownToHtml, type EditorNode } from "@/lib/drafting/markdown";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { CitationNode } from "./citation-node";

const d = t.cases.draft;

/**
 * TipTap editor for the draft body (FR-19, FR-20). Emits Markdown on change;
 * clicking a chip (or Enter on a selected chip) reports its marker.
 */
export function DraftEditor({
  bodyMarkdown,
  citations,
  disabled,
  onChange,
  onCitation,
}: {
  bodyMarkdown: string;
  citations: DraftCitation[];
  disabled?: boolean;
  onChange: (markdown: string) => void;
  onCitation: (marker: string) => void;
}) {
  const onChangeRef = useRef(onChange);
  const onCitationRef = useRef(onCitation);
  useEffect(() => {
    onChangeRef.current = onChange;
    onCitationRef.current = onCitation;
  });

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        code: false,
        codeBlock: false,
        blockquote: false,
        horizontalRule: false,
        strike: false,
        link: false,
        underline: false,
      }),
      CitationNode,
    ],
    content: markdownToHtml(bodyMarkdown, citations),
    editorProps: {
      attributes: {
        class: "draft-prose min-h-[24rem] px-8 py-6 outline-none",
        "aria-label": d.editorLabel,
        "aria-multiline": "true",
        role: "textbox",
      },
      handleClickOn(_view, _pos, node) {
        if (node.type.name !== "citation") return false;
        onCitationRef.current(String(node.attrs.marker));
        return true;
      },
      handleKeyDown(view, event) {
        const sel = view.state.selection;
        if (event.key === "Enter" && sel instanceof NodeSelection && sel.node.type.name === "citation") {
          onCitationRef.current(String(sel.node.attrs.marker));
          return true;
        }
        return false;
      },
    },
    onUpdate({ editor }) {
      onChangeRef.current(docToMarkdown(editor.getJSON() as EditorNode));
    },
  });

  useEffect(() => {
    // emitUpdate false: toggling editability is not an edit (no autosave).
    if (editor && editor.isEditable === !!disabled) editor.setEditable(!disabled, false);
  }, [editor, disabled]);

  return (
    <div className={cn("flex flex-col", disabled && "opacity-60")}>
      {editor && <Toolbar editor={editor} />}
      <EditorContent editor={editor} />
    </div>
  );
}

function Toolbar({ editor }: { editor: Editor }) {
  const state = useEditorState({
    editor,
    selector: ({ editor }) => ({
      bold: editor.isActive("bold"),
      italic: editor.isActive("italic"),
      heading: editor.isActive("heading", { level: 2 }),
      bulletList: editor.isActive("bulletList"),
      orderedList: editor.isActive("orderedList"),
    }),
  });

  const buttons = [
    { key: "bold", icon: Bold, label: d.toolbar.bold, run: () => editor.chain().focus().toggleBold().run() },
    { key: "italic", icon: Italic, label: d.toolbar.italic, run: () => editor.chain().focus().toggleItalic().run() },
    {
      key: "heading",
      icon: Heading2,
      label: d.toolbar.heading,
      run: () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
    },
    {
      key: "bulletList",
      icon: List,
      label: d.toolbar.bulletList,
      run: () => editor.chain().focus().toggleBulletList().run(),
    },
    {
      key: "orderedList",
      icon: ListOrdered,
      label: d.toolbar.orderedList,
      run: () => editor.chain().focus().toggleOrderedList().run(),
    },
  ] as const;

  return (
    <div
      role="toolbar"
      aria-label={d.toolbar.label}
      className="flex gap-1 border-b px-4 py-2 print:hidden"
    >
      {buttons.map(({ key, icon: Icon, label, run }) => (
        <button
          key={key}
          type="button"
          onClick={run}
          aria-label={label}
          aria-pressed={state[key]}
          title={label}
          className={cn(
            "rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground",
            state[key] && "bg-brand-soft text-brand",
          )}
        >
          <Icon aria-hidden className="size-4" />
        </button>
      ))}
    </div>
  );
}
