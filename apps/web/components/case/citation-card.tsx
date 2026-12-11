import { ExternalLink, ShieldAlert, ShieldCheck } from "lucide-react";
import type { Citation, Confidence } from "@/lib/brief";
import { formatDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const confidenceStyles: Record<Confidence, string> = {
  high: "bg-brand-soft text-brand border-brand/20",
  medium: "bg-amber-50 text-amber-800 border-amber-200",
  low: "bg-red-50 text-red-800 border-red-200",
};

export function ConfidenceBadge({ level }: { level: Confidence }) {
  return (
    <span
      className={cn(
        "rounded-full border px-2 py-0.5 text-[11px] font-medium",
        confidenceStyles[level],
      )}
    >
      {t.cases.articles.confidence[level]}
    </span>
  );
}

/**
 * One cited article (FR-16): text, article number, excerpt, date, official link,
 * confidence. Unverified articles carry an "À vérifier" badge (sourced or silent).
 * Reused by the draft side panel (T11).
 */
export function CitationCard({ citation: c }: { citation: Citation }) {
  return (
    <article className="rounded-xl border bg-background p-4">
      <header>
        <div>
          <h3 className="font-sans text-sm font-semibold">
            {c.textRef} · {t.cases.articles.article(c.article)}
          </h3>
          <p className="text-xs text-muted-foreground">
            {c.textName} · {t.cases.articles.textDate(formatDate(c.textDate))}
          </p>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <ConfidenceBadge level={c.confidence} />
          {c.verified ? (
            <span className="flex items-center gap-1 rounded-full border border-brand/20 bg-brand-soft px-2 py-0.5 text-[11px] font-medium text-brand">
              <ShieldCheck aria-hidden className="size-3" />
              {t.cases.articles.verified}
            </span>
          ) : (
            <span className="flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-900">
              <ShieldAlert aria-hidden className="size-3" />
              {t.cases.articles.unverified}
            </span>
          )}
        </div>
      </header>

      <blockquote className="mt-3 border-l-2 border-brand/30 pl-3 text-sm leading-relaxed">
        {c.excerpt}
      </blockquote>
      {!c.verified ? (
        <p className="mt-2 text-xs text-amber-900">{t.cases.articles.unverifiedHint}</p>
      ) : null}

      <a
        href={c.url}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-brand underline-offset-2 hover:underline"
      >
        {t.cases.articles.source}
        <ExternalLink aria-hidden className="size-3" />
        <span className="sr-only">{t.cases.articles.opensInNewTab}</span>
      </a>
    </article>
  );
}
