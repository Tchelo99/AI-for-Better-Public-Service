"use client";

import { ArrowUp, Loader2, ShieldAlert } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";
import { askAssistantAction } from "@/app/(pro)/assistant/actions";
import { CitationCard, ConfidenceBadge } from "@/components/case/citation-card";
import { Button } from "@/components/ui/button";
import type { AssistantAnswer } from "@/lib/assistant";
import { t } from "@/lib/i18n";

type Turn = { question: string; answer?: AssistantAnswer };

export function AssistantChat({ initialQuestion = "" }: { initialQuestion?: string }) {
  const [input, setInput] = useState(initialQuestion);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [pending, startTransition] = useTransition();
  const endRef = useRef<HTMLDivElement>(null);

  // Keep the newest question or answer in view, above the composer.
  useEffect(() => {
    if (turns.length) endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [turns]);

  function ask(question: string) {
    const q = question.trim();
    if (q.length < 3 || pending) return;
    setInput("");
    setTurns((prev) => [...prev, { question: q }]);
    startTransition(async () => {
      const answer = await askAssistantAction(q);
      setTurns((prev) => prev.map((turn, i) => (i === prev.length - 1 ? { ...turn, answer } : turn)));
    });
  }

  return (
    <div className="flex flex-col gap-4">
      {turns.length === 0 && (
        <div className="flex flex-wrap gap-2" aria-label={t.assistant.examplesLabel}>
          {t.assistant.examples.map((e) => (
            <button
              key={e}
              type="button"
              onClick={() => ask(e)}
              className="rounded-lg border bg-background px-3 py-1.5 text-sm hover:border-brand/40"
            >
              {e}
            </button>
          ))}
        </div>
      )}

      <ol className="flex flex-col gap-4" aria-live="polite">
        {turns.map((turn, i) => (
          <li key={i} className="flex flex-col gap-2">
            <p className="self-end rounded-xl bg-brand-soft px-4 py-2 text-sm">
              <span className="sr-only">{t.assistant.you} : </span>
              {turn.question}
            </p>
            {!turn.answer ? (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" aria-hidden /> {t.assistant.thinking}
              </p>
            ) : turn.answer.ok ? (
              <div className="rounded-xl border bg-background p-4">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <ConfidenceBadge level={turn.answer.confidence} />
                  <span className="text-[11px] text-muted-foreground">{t.app.disclaimer}</span>
                </div>
                <p className="text-sm whitespace-pre-line">{turn.answer.answer}</p>
                <h3 className="mt-4 mb-2 font-sans text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  {t.assistant.sources}
                </h3>
                <div className="flex flex-col gap-2">
                  {turn.answer.citations.map((c) => <CitationCard key={c.id} citation={c} />)}
                </div>
              </div>
            ) : (
              <p className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                {turn.answer.code === "error" ? t.assistant.error : t.assistant.refused}
              </p>
            )}
          </li>
        ))}
      </ol>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(input);
        }}
        className="flex items-end gap-2 rounded-2xl border bg-background p-3 shadow-sm focus-within:border-brand/40"
      >
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              ask(input);
            }
          }}
          rows={2}
          placeholder={t.assistant.placeholder}
          aria-label={t.assistant.placeholder}
          className="w-full resize-none bg-transparent px-1 text-base outline-none placeholder:text-muted-foreground"
        />
        <Button type="submit" size="icon" disabled={pending || input.trim().length < 3} aria-label={t.assistant.ask}>
          {pending ? <Loader2 className="animate-spin" /> : <ArrowUp />}
        </Button>
      </form>
      <p className="text-center text-xs text-muted-foreground">{t.app.disclaimer}</p>
      <div ref={endRef} aria-hidden />
    </div>
  );
}
