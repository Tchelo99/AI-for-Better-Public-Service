import Link from "next/link";
import {
  CalendarDays,
  CircleAlert,
  CircleCheck,
  FileText,
  HelpCircle,
  Info,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Brief, DocumentRef, LawyerBrief, NotaryBrief } from "@/lib/brief";
import { checklistStatus, getChecklist } from "@/lib/checklists";
import { formatDate, formatDateTime } from "@/lib/format";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { CitationCard } from "./citation-card";

export const CASE_TABS = ["brief", "documents", "articles", "pieces", "draft"] as const;
export type CaseTab = (typeof CASE_TABS)[number];

/** Tabs shown for a brief kind (FR-12): Pièces is notary only, Rédaction lawyer only. */
export function tabsFor(kind: Brief["kind"]): CaseTab[] {
  return kind === "lawyer"
    ? ["brief", "documents", "articles", "draft"]
    : ["brief", "documents", "articles", "pieces"];
}

function Section({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon?: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border bg-background p-5">
      <h2 className="mb-3 flex items-center gap-2 font-sans text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {Icon ? <Icon aria-hidden className="size-3.5" /> : null}
        {title}
      </h2>
      {children}
    </section>
  );
}

function Parties({ parties }: { parties: Brief["parties"] }) {
  return (
    <Section title={t.cases.brief.parties} icon={Users}>
      <ul className="divide-y text-sm">
        {parties.map((p) => (
          <li key={`${p.role}-${p.name}`} className="flex justify-between gap-4 py-2">
            <span className="font-medium">{p.name}</span>
            <span className="text-muted-foreground">{p.role}</span>
          </li>
        ))}
      </ul>
    </Section>
  );
}

/** Brief tab, lawyer (FR-13). */
function LawyerBriefTab({ brief }: { brief: LawyerBrief }) {
  const timeline = [...brief.timeline].sort((a, b) => a.date.localeCompare(b.date));
  return (
    <div className="flex flex-col gap-3">
      <Section title={t.cases.brief.facts}>
        <p className="text-sm leading-relaxed whitespace-pre-line">{brief.facts}</p>
      </Section>
      <Section title={t.cases.brief.timeline} icon={CalendarDays}>
        {timeline.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t.cases.brief.noTimeline}</p>
        ) : (
          <ol className="relative ml-1 border-l pl-5 text-sm">
            {timeline.map((e) => (
              <li key={`${e.date}-${e.event}`} className="relative pb-4 last:pb-0">
                <span
                  aria-hidden
                  className="absolute top-1.5 -left-[25px] size-2 rounded-full bg-brand"
                />
                <time dateTime={e.date} className="text-xs font-medium text-muted-foreground">
                  {formatDate(e.date)}
                </time>
                <p className="mt-0.5 leading-relaxed">{e.event}</p>
              </li>
            ))}
          </ol>
        )}
      </Section>
      <Parties parties={brief.parties} />
      <Section title={t.cases.brief.clientRequest}>
        <p className="text-sm leading-relaxed">{brief.clientRequest}</p>
      </Section>
      <Section title={t.cases.brief.openQuestions} icon={HelpCircle}>
        {brief.openQuestions.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t.cases.brief.noOpenQuestions}</p>
        ) : (
          <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed">
            {brief.openQuestions.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}

/** Brief tab, notary (FR-14). */
function NotaryBriefTab({ brief }: { brief: NotaryBrief }) {
  return (
    <div className="flex flex-col gap-3">
      <Parties parties={brief.parties} />
      <Section title={t.cases.brief.asset}>
        <p className="text-sm leading-relaxed">{brief.asset}</p>
      </Section>
      <Section title={t.cases.brief.operation}>
        <p className="text-sm leading-relaxed">{brief.operation}</p>
      </Section>
    </div>
  );
}

export function BriefTab({ brief }: { brief: Brief }) {
  return brief.kind === "lawyer" ? (
    <LawyerBriefTab brief={brief} />
  ) : (
    <NotaryBriefTab brief={brief} />
  );
}

function documentTypeLabel(type: string, brief: Brief): string {
  if (brief.kind === "notary") {
    const item = getChecklist(brief.deedType).items.find((i) => i.id === type);
    if (item) return item.label;
  }
  return t.documentTypes[type] ?? type;
}

/** Documents tab (FR-15): metadata only in the MVP. */
export function DocumentsTab({ brief }: { brief: Brief }) {
  const documents: DocumentRef[] = brief.kind === "lawyer" ? brief.documents : brief.documentsInHand;
  return (
    <Section title={t.cases.documents.title} icon={FileText}>
      {documents.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t.cases.documents.empty}</p>
      ) : (
        <table className="w-full text-left text-sm">
          <thead className="text-xs text-muted-foreground">
            <tr>
              <th scope="col" className="pb-2 font-medium">{t.cases.documents.name}</th>
              <th scope="col" className="pb-2 font-medium">{t.cases.documents.type}</th>
              <th scope="col" className="pb-2 text-right font-medium">
                {t.cases.documents.receivedAt}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {documents.map((d) => (
              <tr key={d.id}>
                <td className="py-2 pr-3 font-medium">{d.name}</td>
                <td className="py-2 pr-3 text-muted-foreground">{documentTypeLabel(d.type, brief)}</td>
                <td className="py-2 text-right whitespace-nowrap text-muted-foreground">
                  <time dateTime={d.receivedAt}>{formatDate(d.receivedAt)}</time>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="mt-4 text-xs text-muted-foreground">{t.cases.documents.previewSoon}</p>
    </Section>
  );
}

/** Articles cités tab (FR-16). */
export function ArticlesTab({ articles }: { articles: Brief["citedArticles"] }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="px-1">
        <h2 className="font-sans text-sm font-semibold">{t.cases.articles.title}</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">{t.cases.articles.intro}</p>
      </div>
      {articles.length === 0 ? (
        <p className="rounded-xl border border-dashed border-amber-300 bg-amber-50 p-5 text-sm text-amber-900">
          {t.cases.articles.empty}
        </p>
      ) : (
        articles.map((a) => <CitationCard key={a.id} citation={a} />)
      )}
    </div>
  );
}

/** Rédaction tab (lawyer): entry point to the draft page (T11). */
export function DraftTab({
  caseId,
  hasSources,
  draftUpdatedAt,
}: {
  caseId: string;
  hasSources: boolean;
  draftUpdatedAt?: string;
}) {
  const d = t.cases.draft;
  // Sourced or silent (FR-27): no cited article, no drafting button.
  if (!hasSources) {
    return (
      <Section title={d.title}>
        <p className="flex items-start gap-2 text-sm leading-relaxed text-amber-900">
          <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          {d.errors.no_sources}
        </p>
      </Section>
    );
  }
  return (
    <Section title={d.title}>
      <p className="text-sm leading-relaxed text-muted-foreground">
        {draftUpdatedAt ? d.existing(formatDateTime(draftUpdatedAt)) : d.description}
      </p>
      <Button asChild className="mt-4">
        <Link href={`/cases/${caseId}/draft`}>{draftUpdatedAt ? d.open : d.cta}</Link>
      </Button>
    </Section>
  );
}

/** Pièces tab, notary (FR-17): checklist for the deed type, received vs missing. */
export function PiecesTab({ brief }: { brief: NotaryBrief }) {
  const { checklist, items, received, total } = checklistStatus(brief);
  const missing = total - received;
  return (
    <section className="rounded-xl border bg-background p-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-sans text-sm font-semibold">
            {t.cases.pieces.title(t.deedTypes[brief.deedType])}
          </h2>
          <p
            className={cn(
              "mt-0.5 text-xs",
              missing > 0 ? "text-amber-900" : "text-brand",
            )}
          >
            {t.cases.pieces.missingSummary(missing)}
          </p>
        </div>
        <p className="text-2xl font-medium tabular-nums">
          {t.cases.pieces.count(received, total)}
        </p>
      </header>

      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={received}
        aria-label={t.cases.pieces.count(received, total)}
        className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted"
      >
        <div
          className="h-full rounded-full bg-brand"
          style={{ width: `${total ? (received / total) * 100 : 0}%` }}
        />
      </div>

      <ul aria-label={t.cases.pieces.listLabel} className="mt-5 flex flex-col gap-2">
        {items.map((item) =>
          item.status === "received" ? (
            <li key={item.id} className="flex items-start gap-3 rounded-lg border px-3 py-2.5">
              <CircleCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-brand" />
              <div className="min-w-0 flex-1 text-sm">
                <p className="font-medium">{item.label}</p>
                {item.document ? (
                  <p className="text-xs text-muted-foreground">
                    {t.cases.pieces.receivedOn(
                      item.document.name,
                      formatDate(item.document.receivedAt),
                    )}
                  </p>
                ) : null}
              </div>
              <span className="rounded-full border border-brand/20 bg-brand-soft px-2 py-0.5 text-[11px] font-medium text-brand">
                {t.cases.pieces.received}
              </span>
            </li>
          ) : (
            <li
              key={item.id}
              className="flex items-start gap-3 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5"
            >
              <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-amber-700" />
              <div className="min-w-0 flex-1 text-sm">
                <p className="font-medium text-amber-950">{item.label}</p>
                <p className="text-xs text-amber-900">{t.cases.pieces.missingHint}</p>
              </div>
              <span className="rounded-full border border-amber-300 bg-white px-2 py-0.5 text-[11px] font-medium text-amber-900">
                {t.cases.pieces.missing}
              </span>
            </li>
          ),
        )}
      </ul>

      {!checklist.validatedByNotary ? (
        <p className="mt-4 flex items-center gap-1.5 text-xs text-muted-foreground">
          <Info aria-hidden className="size-3.5" />
          {checklist.validationNote}
        </p>
      ) : null}
    </section>
  );
}
