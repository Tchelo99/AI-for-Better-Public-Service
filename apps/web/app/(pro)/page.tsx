import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, ArrowUp, BookOpen, Inbox, Paperclip } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { t } from "@/lib/i18n";
import { countNewBriefs } from "@/lib/queries";
import { getCurrentAccount } from "@/lib/session";

/** Home (FR-3): greeting, new-briefs card, composer (bientôt), disclaimer, chips. */
export default function Home() {
  return (
    <div className="mx-auto flex min-h-full max-w-2xl flex-col justify-center gap-8 px-6 py-12">
      <Suspense fallback={<GreetingSkeleton />}>
        <Greeting />
      </Suspense>
      <Composer />
      <Chips />
    </div>
  );
}

async function Greeting() {
  const account = await getCurrentAccount();
  const n = countNewBriefs(account.id);
  return (
    <div className="flex flex-col items-center gap-5 text-center">
      <h1 className="text-4xl font-medium tracking-tight">
        {t.home.greeting(account.lastName)}
      </h1>
      <Link
        href="/inbox"
        className="flex items-center gap-3 rounded-xl border bg-background px-4 py-2.5 text-sm shadow-xs transition-colors hover:border-brand/40"
      >
        <Inbox aria-hidden className="size-4 text-brand" />
        <span className="font-medium">{t.home.newBriefs(n)}</span>
        <span className="text-muted-foreground">·</span>
        <span className="flex items-center gap-1 text-brand">
          {t.home.see} <ArrowRight aria-hidden className="size-3.5" />
        </span>
      </Link>
    </div>
  );
}

function GreetingSkeleton() {
  return (
    <div className="flex flex-col items-center gap-5">
      <Skeleton className="h-10 w-80" />
      <Skeleton className="h-10 w-64 rounded-xl" />
    </div>
  );
}

/** Composer: sends the question to the Assistant page. */
function Composer() {
  return (
    <div className="flex flex-col gap-2">
      <form action="/assistant" className="rounded-2xl border bg-background p-3 shadow-sm focus-within:border-brand/40">
        <textarea
          name="q"
          rows={2}
          required
          minLength={3}
          placeholder={t.home.composerPlaceholder}
          aria-label={t.home.composerPlaceholder}
          className="w-full resize-none bg-transparent px-1 text-base outline-none placeholder:text-muted-foreground"
        />
        <div className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
          <Link href="/pieces" className="flex items-center gap-1.5 rounded-lg border px-2.5 py-1 whitespace-nowrap hover:border-brand/40">
            <Paperclip aria-hidden className="size-3.5" /> + {t.home.addDocuments}
          </Link>
          <Link href="/playbooks" className="flex items-center gap-1.5 rounded-lg border px-2.5 py-1 whitespace-nowrap hover:border-brand/40">
            <BookOpen aria-hidden className="size-3.5" /> {t.home.playbooks}
          </Link>
          <button
            type="submit"
            aria-label={t.home.send}
            className="ml-auto flex size-8 items-center justify-center rounded-full bg-brand text-white hover:bg-brand/90"
          >
            <ArrowUp aria-hidden className="size-4" />
          </button>
        </div>
      </form>
      <p className="text-center text-xs text-muted-foreground">{t.app.disclaimer}</p>
    </div>
  );
}

function Chips() {
  const chips = [
    { label: t.home.chips.draftNotice, href: "/cases" },
    { label: t.home.chips.summarizeCase, href: "/cases" },
    { label: t.home.chips.checkPieces, href: "/pieces" },
    { label: t.home.chips.findArticle, href: "/texts" },
  ];
  return (
    <div className="flex flex-wrap justify-center gap-2">
      <Link
        href="/inbox"
        className="rounded-full border border-brand/30 bg-brand-soft px-3.5 py-1.5 text-sm font-medium text-brand hover:bg-brand/10"
      >
        {t.home.chips.seeInbox}
      </Link>
      {chips.map((c) => (
        <Link
          key={c.label}
          href={c.href}
          className="rounded-full border bg-background px-3.5 py-1.5 text-sm hover:border-brand/40"
        >
          {c.label}
        </Link>
      ))}
    </div>
  );
}
