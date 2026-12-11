import Link from "next/link";
import { FileText, HelpCircle, Scale, ShieldCheck, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { BriefRecord } from "@/lib/brief";
import { formatDateTime } from "@/lib/format";
import { t } from "@/lib/i18n";
import { StatusBadge } from "./status-badge";

/**
 * Brief preview in the inbox right panel (FR-7). Accept / decline are wired in T7;
 * `actions` is the slot for them.
 */
export function BriefPreview({
  brief,
  typeLabel,
  caseHref,
  actions,
}: {
  brief: BriefRecord;
  typeLabel: string;
  caseHref?: string;
  actions?: React.ReactNode;
}) {
  const c = brief.content;
  return (
    <article aria-label={t.inbox.preview.label} className="flex h-full flex-col">
      <header className="border-b p-6">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-md bg-brand-soft px-2 py-0.5 font-medium text-brand">
            {t.professions[c.kind]}
          </span>
          <span className="text-muted-foreground">{brief.wilaya}</span>
          <StatusBadge status={brief.status} className="ml-auto" />
        </div>
        <h2 className="mt-3 text-2xl font-medium">
          {brief.clientFirstName} · {typeLabel}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{brief.summary}</p>
        <p className="mt-3 flex items-center gap-1.5 text-xs text-brand">
          <ShieldCheck aria-hidden className="size-3.5" />
          {t.inbox.consentGivenAt(formatDateTime(brief.consent.givenAt))}
        </p>
        {brief.status === "declined" && brief.declineReason ? (
          <p className="mt-2 text-xs text-muted-foreground">
            {t.inbox.declinedBecause} {t.inbox.declineReasons[brief.declineReason.code]}
            {brief.declineReason.note ? ` — ${brief.declineReason.note}` : ""}
          </p>
        ) : null}
      </header>

      <div className="flex-1 space-y-5 overflow-y-auto p-6 text-sm">
        {c.kind === "lawyer" ? (
          <>
            <Section title={t.inbox.preview.facts}>
              <p className="line-clamp-6 leading-relaxed">{c.facts}</p>
            </Section>
            <Section title={t.inbox.preview.clientRequest}>
              <p className="leading-relaxed">{c.clientRequest}</p>
            </Section>
            <ul className="flex flex-wrap gap-2 text-xs text-muted-foreground">
              <Fact icon={FileText}>{t.inbox.preview.documents(c.documents.length)}</Fact>
              <Fact icon={Scale}>{t.inbox.preview.citedArticles(c.citedArticles.length)}</Fact>
              <Fact icon={HelpCircle}>
                {t.inbox.preview.openQuestions(c.openQuestions.length)}
              </Fact>
            </ul>
          </>
        ) : (
          <>
            <Section title={t.inbox.preview.asset}>
              <p className="leading-relaxed">{c.asset}</p>
            </Section>
            <Section title={t.inbox.preview.operation}>
              <p className="leading-relaxed">{c.operation}</p>
            </Section>
            <ul className="flex flex-wrap gap-2 text-xs text-muted-foreground">
              <Fact icon={FileText}>{t.inbox.preview.documents(c.documentsInHand.length)}</Fact>
              <Fact icon={TriangleAlert}>
                {t.inbox.preview.missingDocuments(c.documentsMissing.length)}
              </Fact>
              <Fact icon={Scale}>{t.inbox.preview.citedArticles(c.citedArticles.length)}</Fact>
            </ul>
          </>
        )}
      </div>

      <footer className="flex items-center justify-end gap-2 border-t p-4">
        {caseHref ? (
          <Button asChild>
            <Link href={caseHref}>{t.inbox.preview.openCase}</Link>
          </Button>
        ) : (
          actions
        )}
      </footer>
    </article>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-1.5 font-sans text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {title}
      </h3>
      {children}
    </section>
  );
}

function Fact({
  icon: Icon,
  children,
}: {
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  children: React.ReactNode;
}) {
  return (
    <li className="flex items-center gap-1.5 rounded-lg border px-2.5 py-1">
      <Icon aria-hidden className="size-3.5" />
      {children}
    </li>
  );
}
