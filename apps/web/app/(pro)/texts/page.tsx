import { Search } from "lucide-react";
import { Suspense } from "react";
import { CitationCard } from "@/components/case/citation-card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { groupByText, searchCorpus } from "@/lib/corpus";
import { t } from "@/lib/i18n";

/** Textes officiels: browse and search the demo corpus. */
export default function TextsPage(props: PageProps<"/texts">) {
  return (
    <div className="flex flex-col gap-4">
      <header className="px-2 pt-4">
        <h1 className="text-3xl font-medium">{t.texts.title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t.texts.subtitle}</p>
      </header>
      <Suspense fallback={<Skeleton className="h-40 rounded-xl" />}>
        <Results searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

async function Results({ searchParams }: { searchParams: PageProps<"/texts">["searchParams"] }) {
  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : raw) ?? "";
  const results = searchCorpus(q);
  const groups = groupByText(results);

  return (
    <>
      <form role="search" className="flex gap-2" action="/texts">
        <label className="sr-only" htmlFor="q">{t.texts.searchLabel}</label>
        <div className="relative flex-1">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            id="q"
            name="q"
            defaultValue={q}
            placeholder={t.texts.searchPlaceholder}
            className="h-10 w-full rounded-lg border bg-background pr-3 pl-9 text-sm outline-none focus-visible:ring-2 focus-visible:ring-brand/30"
          />
        </div>
        <Button type="submit">{t.texts.search}</Button>
      </form>
      <p className="px-1 text-xs text-muted-foreground">
        {t.texts.count(results.length)} · {t.texts.demoNote}
      </p>
      {groups.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-background/60 p-8 text-center text-sm text-muted-foreground">
          {t.texts.empty}
        </div>
      ) : (
        groups.map((g) => (
          <section key={g.textRef} className="flex flex-col gap-2">
            <h2 className="px-1 text-lg font-medium">
              {g.textRef} <span className="text-sm font-normal text-muted-foreground">· {g.textName}</span>
            </h2>
            {g.items.map((c) => (
              <CitationCard key={c.id} citation={c} />
            ))}
          </section>
        ))
      )}
    </>
  );
}
