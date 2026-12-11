import Link from "next/link";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { briefTypeLabel, listCases } from "@/lib/queries";
import { getCurrentAccount } from "@/lib/session";

/** Dossiers: cases opened from accepted briefs, newest first. */
export default function CasesPage() {
  return (
    <div className="flex flex-col gap-4">
      <header className="px-2 pt-4">
        <h1 className="text-3xl font-medium">{t.cases.title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t.cases.subtitle}</p>
      </header>
      <Suspense
        fallback={
          <div className="flex flex-col gap-2">
            <Skeleton className="h-20 rounded-xl" />
            <Skeleton className="h-20 rounded-xl" />
          </div>
        }
      >
        <CaseList />
      </Suspense>
    </div>
  );
}

async function CaseList() {
  const account = await getCurrentAccount();
  const cases = listCases(account.id);

  if (cases.length === 0) {
    return (
      <div className="rounded-xl border border-dashed bg-background/60 p-8 text-center text-sm text-muted-foreground">
        <p>{t.cases.empty}</p>
        <Button asChild variant="outline" className="mt-4">
          <Link href="/inbox">{t.cases.seeInbox}</Link>
        </Button>
      </div>
    );
  }

  return (
    <ul aria-label={t.cases.listLabel} className="flex flex-col gap-2">
      {cases.map((c) => (
        <li key={c.id}>
          <Link
            href={`/cases/${c.id}`}
            className="block rounded-xl border bg-background p-4 transition-colors hover:border-brand/40"
          >
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-md bg-brand-soft px-2 py-0.5 font-medium text-brand">
                {t.professions[c.brief.content.kind]}
              </span>
              <span className="font-medium">{briefTypeLabel(c.brief.content)}</span>
              <span className="text-muted-foreground">· {c.brief.wilaya}</span>
              <span className="ml-auto text-muted-foreground">
                {t.cases.acceptedAt(formatDate(c.acceptedAt))}
              </span>
            </div>
            <p className="mt-2 text-sm">
              <span className="font-medium">{c.brief.clientFirstName}</span> — {c.brief.summary}
            </p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
