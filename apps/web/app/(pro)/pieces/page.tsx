import { CircleCheck, CircleDashed, FileText } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import type { BriefRecord } from "@/lib/brief";
import { checklistStatus } from "@/lib/checklists";
import { t } from "@/lib/i18n";
import { briefTypeLabel, getCaseIdForBrief, listBriefs } from "@/lib/queries";
import { getCurrentAccount } from "@/lib/session";

/** Pièces: received vs missing documents for every non-declined brief. */
export default function PiecesPage() {
  return (
    <div className="flex flex-col gap-4">
      <header className="px-2 pt-4">
        <h1 className="text-3xl font-medium">{t.pieces.title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t.pieces.subtitle}</p>
      </header>
      <Suspense fallback={<Skeleton className="h-40 rounded-xl" />}>
        <List />
      </Suspense>
    </div>
  );
}

async function List() {
  const account = await getCurrentAccount();
  const briefs = listBriefs(account.id).filter((b) => b.status !== "declined");
  if (briefs.length === 0) {
    return (
      <div className="rounded-xl border border-dashed bg-background/60 p-8 text-center text-sm text-muted-foreground">
        {t.pieces.empty}
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-3">
      {briefs.map((b) => (
        <BriefPieces key={b.id} brief={b} />
      ))}
    </div>
  );
}

function BriefPieces({ brief: b }: { brief: BriefRecord }) {
  const caseId = getCaseIdForBrief(b.id);
  const href = caseId ? `/cases/${caseId}` : `/inbox?brief=${b.id}`;
  const c = b.content;
  return (
    <article className="rounded-xl border bg-background p-4">
      <header className="flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded-md bg-brand-soft px-2 py-0.5 font-medium text-brand">{t.professions[c.kind]}</span>
        <span className="font-medium">{briefTypeLabel(c)}</span>
        <span className="text-muted-foreground">· {b.wilaya}</span>
        <Link href={href} className="ml-auto font-medium text-brand hover:underline">
          {caseId ? t.pieces.openCase : t.pieces.openBrief}
        </Link>
      </header>
      <p className="mt-2 text-sm">
        <span className="font-medium">{b.clientFirstName}</span> — {b.summary}
      </p>
      {c.kind === "notary" ? (
        (() => {
          const s = checklistStatus(c);
          return (
            <div className="mt-3">
              <p className="text-xs text-muted-foreground">{t.pieces.progress(s.received, s.total)}</p>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                <div className="h-full bg-brand" style={{ width: `${(s.received / s.total) * 100}%` }} />
              </div>
              <ul className="mt-3 grid gap-1 text-sm sm:grid-cols-2">
                {s.items.map((i) => (
                  <li key={i.id} className="flex items-center gap-2">
                    {i.status === "received" ? (
                      <CircleCheck className="size-4 shrink-0 text-brand" aria-label={t.pieces.received} />
                    ) : (
                      <CircleDashed className="size-4 shrink-0 text-amber-700" aria-label={t.pieces.missing} />
                    )}
                    <span className={i.status === "missing" ? "text-amber-900" : undefined}>{i.label}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })()
      ) : c.documents.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">{t.pieces.noDocuments}</p>
      ) : (
        <div className="mt-3">
          <p className="text-xs text-muted-foreground">{t.pieces.documents(c.documents.length)}</p>
          <ul className="mt-2 grid gap-1 text-sm sm:grid-cols-2">
            {c.documents.map((d) => (
              <li key={d.id} className="flex items-center gap-2">
                <FileText className="size-4 shrink-0 text-brand" aria-hidden /> {d.name}
              </li>
            ))}
          </ul>
        </div>
      )}
    </article>
  );
}
