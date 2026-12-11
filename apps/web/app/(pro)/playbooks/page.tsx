import { FileText } from "lucide-react";
import { Suspense } from "react";
import { CitationCard } from "@/components/case/citation-card";
import { Skeleton } from "@/components/ui/skeleton";
import { getChecklist } from "@/lib/checklists";
import { getArticle } from "@/lib/corpus";
import { t } from "@/lib/i18n";
import { PLAYBOOKS, type Playbook } from "@/lib/playbooks";
import { getCurrentAccount } from "@/lib/session";

/** Playbooks: per case type, for the current demo profession. */
export default function PlaybooksPage() {
  return (
    <div className="flex flex-col gap-4">
      <header className="px-2 pt-4">
        <h1 className="text-3xl font-medium">{t.playbooks.title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t.playbooks.subtitle}</p>
        <p className="mt-1 text-xs text-amber-800">{t.playbooks.note}</p>
      </header>
      <Suspense fallback={<Skeleton className="h-60 rounded-xl" />}>
        <List />
      </Suspense>
    </div>
  );
}

async function List() {
  const account = await getCurrentAccount();
  const items = PLAYBOOKS.filter((p) => p.profession === account.profession);
  return (
    <div className="flex flex-col gap-3">
      {items.map((p) => (
        <PlaybookCard key={p.id} playbook={p} />
      ))}
    </div>
  );
}

function PlaybookCard({ playbook: p }: { playbook: Playbook }) {
  const articles = p.articleIds.map(getArticle).filter((a) => !!a);
  const checklist = p.checklist ? getChecklist(p.checklist) : undefined;
  return (
    <details className="group rounded-xl border bg-background p-4 open:border-brand/30">
      <summary className="cursor-pointer list-none">
        <h2 className="text-xl font-medium">{p.title}</h2>
        <p className="text-sm text-muted-foreground">{p.summary}</p>
      </summary>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Section title={t.playbooks.questions}>
          <ol className="list-decimal space-y-1 pl-5 text-sm">
            {p.questions.map((q) => <li key={q}>{q}</li>)}
          </ol>
        </Section>
        <Section title={t.playbooks.briefFields}>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {p.briefFields.map((f) => <li key={f}>{f}</li>)}
          </ul>
        </Section>
        {checklist && (
          <Section title={`${t.playbooks.checklist} · ${t.playbooks.items(checklist.items.length)}`}>
            <ul className="list-disc space-y-1 pl-5 text-sm">
              {checklist.items.map((i) => <li key={i.id}>{i.label}</li>)}
            </ul>
          </Section>
        )}
        <Section title={t.playbooks.templates}>
          <ul className="space-y-1 text-sm">
            {p.templates.map((m) => (
              <li key={m} className="flex items-center gap-2">
                <FileText className="size-4 text-brand" aria-hidden /> {m}
              </li>
            ))}
          </ul>
        </Section>
        <div className="md:col-span-2">
          <Section title={t.playbooks.articles}>
            {articles.length === 0 ? (
              <p className="text-sm text-amber-800">{t.playbooks.noArticles}</p>
            ) : (
              <div className="flex flex-col gap-2">
                {articles.map((a) => <CitationCard key={a.id} citation={a} />)}
              </div>
            )}
          </Section>
        </div>
      </div>
    </details>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 font-sans text-xs font-semibold tracking-wide text-muted-foreground uppercase">{title}</h3>
      {children}
    </section>
  );
}
