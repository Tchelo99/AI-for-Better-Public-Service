import Link from "next/link";
import { Suspense } from "react";
import { BriefCard } from "@/components/inbox/brief-card";
import { BriefPreview } from "@/components/inbox/brief-preview";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { BriefStatusSchema, type BriefStatus } from "@/lib/brief";
import { t } from "@/lib/i18n";
import { briefTypeLabel, getCaseIdForBrief, listBriefs } from "@/lib/queries";
import { getCurrentAccount } from "@/lib/session";
import { cn } from "@/lib/utils";

const TABS: BriefStatus[] = ["new", "accepted", "declined"];

function inboxHref(status: BriefStatus, briefId?: string) {
  const params = new URLSearchParams({ status });
  if (briefId) params.set("brief", briefId);
  return `/inbox?${params}`;
}

/** Demandes (FR-5 to FR-7). State lives in the URL: ?status=…&brief=… */
export default function InboxPage({ searchParams }: PageProps<"/inbox">) {
  return (
    <div className="flex h-full flex-col gap-4">
      <header className="px-2 pt-4">
        <h1 className="text-3xl font-medium">{t.inbox.title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t.inbox.subtitle}</p>
      </header>
      <Suspense fallback={<InboxSkeleton />}>
        <Inbox searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Inbox({
  searchParams,
}: {
  searchParams: PageProps<"/inbox">["searchParams"];
}) {
  const sp = await searchParams;
  const parsed = BriefStatusSchema.safeParse(sp.status);
  const status: BriefStatus = parsed.success ? parsed.data : "new";
  const account = await getCurrentAccount();
  const briefs = listBriefs(account.id, status);
  const selectedId = typeof sp.brief === "string" ? sp.brief : briefs[0]?.id;
  const selected = briefs.find((b) => b.id === selectedId) ?? briefs[0];
  const caseId = selected?.status === "accepted" ? getCaseIdForBrief(selected.id) : undefined;

  return (
    <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <section className="flex min-h-0 flex-col gap-3">
        <nav aria-label={t.inbox.tabsLabel} className="flex gap-1 rounded-xl bg-background p-1 shadow-xs">
          {TABS.map((s) => (
            <Link
              key={s}
              href={inboxHref(s)}
              aria-current={s === status ? "page" : undefined}
              className={cn(
                "flex-1 rounded-lg px-3 py-1.5 text-center text-sm text-muted-foreground transition-colors hover:text-foreground",
                s === status && "bg-brand-soft font-medium text-brand",
              )}
            >
              {t.inbox.tabs[s]}
            </Link>
          ))}
        </nav>

        {briefs.length === 0 ? (
          <p className="rounded-xl border border-dashed bg-background/60 p-8 text-center text-sm text-muted-foreground">
            {t.inbox.empty[status]}
          </p>
        ) : (
          <ul aria-label={t.inbox.listLabel} className="flex flex-col gap-2 overflow-y-auto pb-2">
            {briefs.map((b) => (
              <li key={b.id}>
                <BriefCard
                  brief={b}
                  typeLabel={briefTypeLabel(b.content)}
                  href={inboxHref(status, b.id)}
                  selected={b.id === selected?.id}
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="min-h-0 overflow-hidden rounded-2xl border bg-background shadow-sm">
        {selected ? (
          <BriefPreview
            brief={selected}
            typeLabel={briefTypeLabel(selected.content)}
            caseHref={caseId ? `/cases/${caseId}` : undefined}
            actions={
              selected.status === "new" ? (
                <>
                  <Button variant="outline">{t.inbox.decline}</Button>
                  <Button>{t.inbox.accept}</Button>
                </>
              ) : undefined
            }
          />
        ) : (
          <p className="flex h-full items-center justify-center p-8 text-sm text-muted-foreground">
            {t.inbox.selectHint}
          </p>
        )}
      </section>
    </div>
  );
}

function InboxSkeleton() {
  return (
    <div className="grid flex-1 grid-cols-1 gap-3 lg:grid-cols-2">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-10 w-full rounded-xl" />
        <Skeleton className="h-28 w-full rounded-xl" />
        <Skeleton className="h-28 w-full rounded-xl" />
      </div>
      <Skeleton className="h-96 w-full rounded-2xl" />
    </div>
  );
}
