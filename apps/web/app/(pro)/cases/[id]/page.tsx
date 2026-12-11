import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ChevronLeft, ShieldCheck } from "lucide-react";
import {
  ArticlesTab,
  BriefTab,
  DocumentsTab,
  DraftTab,
  PiecesTab,
  tabsFor,
  type CaseTab,
} from "@/components/case/case-tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { checklistStatus } from "@/lib/checklists";
import { formatDate, formatDateTime } from "@/lib/format";
import { t } from "@/lib/i18n";
import { briefTypeLabel, getCase, getDraftForCase } from "@/lib/queries";
import { getCurrentAccount } from "@/lib/session";
import { cn } from "@/lib/utils";

/** Dossier (FR-11 to FR-16). Active tab lives in the URL: ?tab=… */
export default function CasePage({ params, searchParams }: PageProps<"/cases/[id]">) {
  return (
    <Suspense fallback={<CaseSkeleton />}>
      <Case params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Case({
  params,
  searchParams,
}: Pick<PageProps<"/cases/[id]">, "params" | "searchParams">) {
  const [{ id }, sp, account] = await Promise.all([params, searchParams, getCurrentAccount()]);
  const found = getCase(account.id, id);
  if (!found) notFound();

  const { brief } = found;
  const content = brief.content;
  const tabs = tabsFor(content.kind);
  const tab: CaseTab = tabs.find((x) => x === sp.tab) ?? "brief";
  const typeLabel = briefTypeLabel(content);
  const documents = content.kind === "lawyer" ? content.documents : content.documentsInHand;
  const pieces = content.kind === "notary" ? checklistStatus(content) : undefined;

  return (
    <div className="flex flex-col gap-4 pb-6">
      {/* FR-11 */}
      <header className="px-2 pt-4">
        <Link
          href="/cases"
          className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft aria-hidden className="size-3.5" />
          {t.cases.back}
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-medium">
            {brief.clientFirstName} · {typeLabel}
          </h1>
          <span className="rounded-full border border-brand/20 bg-brand-soft px-2.5 py-0.5 text-xs font-medium text-brand">
            {t.cases.status[found.status]}
          </span>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          {t.professions[content.kind]} · {brief.wilaya} ·{" "}
          {t.cases.acceptedAt(formatDate(found.acceptedAt))}
        </p>
      </header>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,18rem)_minmax(0,1fr)]">
        <aside
          aria-label={t.cases.summary.label}
          className="h-fit rounded-2xl border bg-background p-5 text-sm shadow-sm"
        >
          <p className="leading-relaxed">{brief.summary}</p>
          <dl className="mt-4 space-y-2 text-xs">
            <Row label={t.cases.summary.type} value={typeLabel} />
            <Row label={t.cases.summary.wilaya} value={brief.wilaya} />
            <Row label={t.cases.summary.received} value={formatDateTime(brief.receivedAt)} />
          </dl>
          <p className="mt-4 flex items-center gap-1.5 text-xs text-brand">
            <ShieldCheck aria-hidden className="size-3.5" />
            {t.inbox.consentGivenAt(formatDateTime(brief.consent.givenAt))}
          </p>
        </aside>

        <section className="flex min-w-0 flex-col gap-3">
          {/* FR-12 */}
          <nav
            aria-label={t.cases.tabsLabel}
            className="flex flex-wrap gap-1 rounded-xl bg-background p-1 shadow-xs"
          >
            {tabs.map((x) => (
              <Link
                key={x}
                href={`/cases/${found.id}?tab=${x}`}
                scroll={false}
                aria-current={x === tab ? "page" : undefined}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-sm whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground",
                  x === tab && "bg-brand-soft font-medium text-brand",
                )}
              >
                {t.cases.tabs[x]}
                {x === "articles" ? (
                  <span className="ml-1.5 text-xs opacity-70">{content.citedArticles.length}</span>
                ) : x === "documents" ? (
                  <span className="ml-1.5 text-xs opacity-70">{documents.length}</span>
                ) : x === "pieces" && pieces ? (
                  <span className="ml-1.5 text-xs opacity-70">
                    {pieces.received}/{pieces.total}
                  </span>
                ) : null}
              </Link>
            ))}
          </nav>

          {tab === "brief" ? <BriefTab brief={content} /> : null}
          {tab === "documents" ? <DocumentsTab brief={content} /> : null}
          {tab === "articles" ? <ArticlesTab articles={content.citedArticles} /> : null}
          {tab === "pieces" && content.kind === "notary" ? <PiecesTab brief={content} /> : null}
          {tab === "draft" && content.kind === "lawyer" ? (
            <DraftTab
              caseId={found.id}
              hasSources={content.citedArticles.length > 0}
              draftUpdatedAt={getDraftForCase(account.id, found.id)?.updatedAt}
            />
          ) : null}
        </section>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}

function CaseSkeleton() {
  return (
    <div className="flex flex-col gap-4 px-2 pt-4">
      <Skeleton className="h-4 w-20" />
      <Skeleton className="h-9 w-80" />
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[18rem_1fr]">
        <Skeleton className="h-48 rounded-2xl" />
        <div className="flex flex-col gap-3">
          <Skeleton className="h-10 rounded-xl" />
          <Skeleton className="h-64 rounded-xl" />
        </div>
      </div>
    </div>
  );
}
