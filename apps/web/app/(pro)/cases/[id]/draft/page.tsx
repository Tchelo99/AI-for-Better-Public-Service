import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ChevronLeft } from "lucide-react";
import { DraftWorkspace } from "@/components/draft/draft-workspace";
import { Skeleton } from "@/components/ui/skeleton";
import { t } from "@/lib/i18n";
import { getCase, getDraftForCase } from "@/lib/queries";
import { getCurrentAccount } from "@/lib/session";

/** Rédaction (FR-18 to FR-21, FR-23): lawyer cases only. */
export default function DraftPage({ params }: PageProps<"/cases/[id]/draft">) {
  return (
    <Suspense fallback={<DraftSkeleton />}>
      <Draft params={params} />
    </Suspense>
  );
}

async function Draft({ params }: Pick<PageProps<"/cases/[id]/draft">, "params">) {
  const [{ id }, account] = await Promise.all([params, getCurrentAccount()]);
  const found = getCase(account.id, id);
  if (!found || found.brief.content.kind !== "lawyer") notFound();

  const content = found.brief.content;
  const draft = getDraftForCase(account.id, id) ?? null;

  return (
    <div className="flex flex-col gap-4 pb-6">
      <header className="px-2 pt-4 print:hidden">
        <Link
          href={`/cases/${found.id}?tab=draft`}
          className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft aria-hidden className="size-3.5" />
          {t.cases.draft.back}
        </Link>
        <h1 className="mt-2 text-3xl font-medium">{t.cases.draft.heading}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {found.brief.clientFirstName} · {content.caseType} · {found.brief.wilaya}
        </p>
      </header>

      <DraftWorkspace
        key={draft?.id ?? "none"}
        caseId={found.id}
        articles={content.citedArticles}
        draft={
          draft && {
            id: draft.id,
            title: draft.title,
            bodyMarkdown: draft.bodyMarkdown,
            citations: draft.citations,
            createdAt: draft.createdAt,
            updatedAt: draft.updatedAt,
          }
        }
      />
    </div>
  );
}

function DraftSkeleton() {
  return (
    <div className="flex flex-col gap-4 px-2 pt-4">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-9 w-72" />
      <Skeleton className="h-12 rounded-xl" />
      <Skeleton className="h-96 rounded-2xl" />
    </div>
  );
}
