"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, FileText, Printer, RefreshCw, Sparkles, X } from "lucide-react";
import {
  generateDraftAction,
  updateDraftAction,
  type GenerateDraftState,
} from "@/app/(pro)/cases/[id]/draft/actions";
import { CitationCard, ConfidenceBadge } from "@/components/case/citation-card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import type { Citation, Confidence, DraftCitation } from "@/lib/brief";
import { keepUsedCitations } from "@/lib/drafting/markdown";
import { formatDate, formatDateTime } from "@/lib/format";
import { t } from "@/lib/i18n";
import { DraftEditor } from "./draft-editor";

const d = t.cases.draft;
const AUTOSAVE_MS = 1000;

export type WorkspaceDraft = {
  id: string;
  title: string;
  bodyMarkdown: string;
  citations: DraftCitation[];
  createdAt: string;
  updatedAt: string;
};

type SaveState =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "saved"; at: string }
  | { kind: "error" }
  | { kind: "stale" };

/** Rédaction screen body (FR-18 to FR-21, FR-23). Keyed by draft id by the page. */
export function DraftWorkspace({
  caseId,
  draft,
  articles,
}: {
  caseId: string;
  draft: WorkspaceDraft | null;
  articles: Citation[];
}) {
  const router = useRouter();
  const [generating, startGenerating] = useTransition();
  const [error, setError] = useState<NonNullable<GenerateDraftState["error"]> | null>(null);

  const generate = () => {
    setError(null);
    startGenerating(async () => {
      const result = await generateDraftAction(caseId);
      if (result.error) setError(result.error);
      else router.refresh();
    });
  };

  // Sourced or silent (FR-27, AC-5): no article in the brief, no draft.
  if (articles.length === 0) {
    return (
      <EmptyCard
        icon={<AlertTriangle aria-hidden className="size-5 text-amber-700" />}
        title={d.noSourcesTitle}
        text={d.errors.no_sources}
      />
    );
  }

  if (!draft) {
    return (
      <EmptyCard
        icon={<FileText aria-hidden className="size-5 text-brand" />}
        title={d.emptyTitle}
        text={d.description}
      >
        {generating ? (
          <GeneratingSkeleton />
        ) : (
          <Button onClick={generate} className="mt-4">
            <Sparkles aria-hidden />
            {d.cta}
          </Button>
        )}
        {error && <ErrorText code={error} />}
      </EmptyCard>
    );
  }

  return (
    <Editor
      caseId={caseId}
      draft={draft}
      articles={articles}
      generating={generating}
      error={error}
      onRegenerate={generate}
    />
  );
}

function Editor({
  caseId,
  draft,
  articles,
  generating,
  error,
  onRegenerate,
}: {
  caseId: string;
  draft: WorkspaceDraft;
  articles: Citation[];
  generating: boolean;
  error: NonNullable<GenerateDraftState["error"]> | null;
  onRegenerate: () => void;
}) {
  const [title, setTitle] = useState(draft.title);
  const [citations, setCitations] = useState(draft.citations);
  const [selected, setSelected] = useState<string | null>(null);
  const [save, setSave] = useState<SaveState>({ kind: "idle" });

  // Latest values and debounce timer for the autosave (FR-21).
  const latest = useRef({ title: draft.title, body: draft.bodyMarkdown });
  const dirty = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const flush = useCallback(async () => {
    clearTimeout(timer.current);
    if (!dirty.current) return;
    dirty.current = false;
    setSave({ kind: "saving" });
    const result = await updateDraftAction({
      caseId,
      draftId: draft.id,
      title: latest.current.title,
      bodyMarkdown: latest.current.body,
    });
    if (result.error === undefined) setSave({ kind: "saved", at: result.updatedAt });
    else if (result.error === "not_found") setSave({ kind: "stale" });
    else {
      dirty.current = true;
      setSave({ kind: "error" });
    }
  }, [caseId, draft.id]);

  const schedule = useCallback(() => {
    dirty.current = true;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), AUTOSAVE_MS);
  }, [flush]);

  // Do not lose the last keystrokes when leaving the page.
  useEffect(() => () => void flush(), [flush]);

  const byId = new Map(articles.map((a) => [a.id, a]));
  // A chip deleted from the text closes its panel.
  const selectedCitation = citations.find((c) => c.marker === selected);
  const panelMarker = selectedCitation ? selected : null;
  const selectedArticle = selectedCitation ? byId.get(selectedCitation.articleId) : undefined;
  const confidence = lowestConfidence(
    citations.flatMap((c) => byId.get(c.articleId)?.confidence ?? []),
  );

  return (
    <div className="flex flex-col gap-3">
      {/* FR-23 */}
      <p
        role="note"
        className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 print:hidden"
      >
        <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0" />
        <span>
          {d.banner} <span className="text-amber-800/80">{d.placeholderHint}</span>
        </span>
      </p>

      <div className="flex flex-wrap items-center justify-between gap-3 px-1 text-xs text-muted-foreground print:hidden">
        <div className="flex flex-wrap items-center gap-3">
          <span>{d.meta(formatDateTime(draft.createdAt), formatDateTime(draft.updatedAt))}</span>
          {confidence && (
            <span title={d.confidence.hint}>
              <ConfidenceBadge level={confidence} />
            </span>
          )}
          <SaveStatus state={save} />
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={generating}
            onClick={async () => {
              // FR-22: save pending edits, then the browser prints the letter view.
              await flush();
              window.print();
            }}
          >
            <Printer aria-hidden />
            {d.exportPdf}
          </Button>
          <RegenerateButton disabled={generating} onConfirm={onRegenerate} />
        </div>
      </div>
      {error && (
        <div className="print:hidden">
          <ErrorText code={error} />
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_22rem] print:block">
        <div className="relative flex flex-col gap-3 print:block">
          <article className="draft-letter rounded-2xl border bg-background shadow-sm transition-shadow has-[.ProseMirror-focused]:border-brand/40 has-[.ProseMirror-focused]:ring-2 has-[.ProseMirror-focused]:ring-brand/15 print:rounded-none print:border-0 print:shadow-none print:ring-0">
            <h1 className="hidden print:block">{title}</h1>
            <label htmlFor="draft-title" className="sr-only">
              {d.titleLabel}
            </label>
            <input
              id="draft-title"
              value={title}
              disabled={generating}
              onChange={(e) => {
                setTitle(e.target.value);
                latest.current.title = e.target.value;
                schedule();
              }}
              className="w-full rounded-t-2xl border-b bg-transparent px-8 pt-6 pb-4 font-heading text-2xl outline-none focus-visible:bg-muted/40 print:hidden"
            />
            <DraftEditor
              bodyMarkdown={draft.bodyMarkdown}
              citations={draft.citations}
              disabled={generating}
              onChange={(markdown) => {
                latest.current.body = markdown;
                setCitations(keepUsedCitations(markdown, draft.citations));
                schedule();
              }}
              onCitation={setSelected}
            />
            {/* Print only: every [n] in the letter resolves to its official text. */}
            {citations.length > 0 && (
              <footer className="hidden print:block">
                <h2>{d.references}</h2>
                <ol>
                  {citations.map((c) => {
                    const a = byId.get(c.articleId);
                    if (!a) return null;
                    return (
                      <li key={c.marker}>
                        <span>{c.marker}</span>{" "}
                        {d.referenceLine(a.textRef, a.article, a.textName, formatDate(a.textDate))}
                        {" — "}
                        {a.url}
                      </li>
                    );
                  })}
                </ol>
              </footer>
            )}
          </article>
          {generating && (
            <div
              role="status"
              className="absolute inset-0 flex items-center justify-center rounded-2xl bg-background/70"
            >
              <GeneratingSkeleton />
            </div>
          )}

          <section aria-labelledby="draft-sources" className="rounded-xl border bg-background p-4 print:hidden">
            <h2 id="draft-sources" className="font-sans text-sm font-semibold">
              {d.sources.title}
            </h2>
            {citations.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">{d.sources.empty}</p>
            ) : (
              <ul className="mt-2 flex flex-wrap gap-2">
                {citations.map((c) => {
                  const a = byId.get(c.articleId);
                  return (
                    <li key={c.marker}>
                      <button
                        type="button"
                        onClick={() => setSelected(c.marker)}
                        aria-label={d.sources.open(c.marker)}
                        aria-pressed={selected === c.marker}
                        className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs hover:bg-muted aria-pressed:border-brand/40 aria-pressed:bg-brand-soft"
                      >
                        <span className="font-semibold text-brand">{c.marker}</span>
                        {a ? `${a.textRef}, art. ${a.article}` : c.articleId}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        {/* FR-20 */}
        {panelMarker && (
          <aside
            aria-label={d.panel.title(panelMarker)}
            className="h-fit rounded-2xl border bg-background p-4 shadow-sm lg:sticky lg:top-4 print:hidden"
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-sans text-sm font-semibold">{d.panel.title(panelMarker)}</h2>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => setSelected(null)}
                aria-label={d.panel.close}
              >
                <X aria-hidden />
              </Button>
            </div>
            {selectedArticle ? (
              <CitationCard citation={selectedArticle} />
            ) : (
              <p className="text-sm text-muted-foreground">{d.panel.missing}</p>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}

const CONFIDENCE_ORDER: Confidence[] = ["low", "medium", "high"];

function lowestConfidence(levels: Confidence[]): Confidence | undefined {
  return CONFIDENCE_ORDER.find((level) => levels.includes(level));
}

function SaveStatus({ state }: { state: SaveState }) {
  const text =
    state.kind === "saving"
      ? d.save.saving
      : state.kind === "saved"
        ? d.save.saved(formatDateTime(state.at))
        : state.kind === "error"
          ? d.save.error
          : state.kind === "stale"
            ? d.save.stale
            : null;
  if (!text) return null;
  const bad = state.kind === "error" || state.kind === "stale";
  return (
    <span role="status" className={bad ? "text-destructive" : undefined}>
      {text}
    </span>
  );
}

function RegenerateButton({ disabled, onConfirm }: { disabled: boolean; onConfirm: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" disabled={disabled}>
          <RefreshCw aria-hidden className={disabled ? "animate-spin" : undefined} />
          {d.regenerate}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{d.regenerateDialog.title}</DialogTitle>
          <DialogDescription>{d.regenerateDialog.description}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">{d.regenerateDialog.cancel}</Button>
          </DialogClose>
          <Button
            onClick={() => {
              setOpen(false);
              onConfirm();
            }}
          >
            {d.regenerateDialog.confirm}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function EmptyCard({
  icon,
  title,
  text,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  text: string;
  children?: React.ReactNode;
}) {
  return (
    <section className="mx-auto mt-6 w-full max-w-2xl rounded-2xl border bg-background p-8 shadow-sm">
      <div className="flex items-center gap-2">
        {icon}
        <h2 className="font-sans text-base font-semibold">{title}</h2>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
      {children}
    </section>
  );
}

function GeneratingSkeleton() {
  return (
    <div role="status" className="mt-4 flex w-full max-w-xl flex-col gap-2 p-4">
      <p className="text-sm font-medium">{d.generating}</p>
      <p className="text-xs text-muted-foreground">{d.generatingHint}</p>
      <Skeleton className="mt-2 h-4 w-3/4" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-5/6" />
      <Skeleton className="h-4 w-2/3" />
    </div>
  );
}

function ErrorText({ code }: { code: NonNullable<GenerateDraftState["error"]> }) {
  return (
    <p role="alert" className="mt-3 text-sm text-destructive">
      {d.errors[code]}
    </p>
  );
}
