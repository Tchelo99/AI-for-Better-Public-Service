import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import type { BriefRecord } from "@/lib/brief";
import { formatDateTime } from "@/lib/format";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { StatusBadge } from "./status-badge";

/** One inbox card (FR-5). Selecting it opens the preview panel. */
export function BriefCard({
  brief,
  typeLabel,
  href,
  selected,
}: {
  brief: BriefRecord;
  typeLabel: string;
  href: string;
  selected: boolean;
}) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-current={selected ? "true" : undefined}
      className={cn(
        "block rounded-xl border bg-background p-4 transition-colors hover:border-brand/40",
        selected && "border-brand ring-1 ring-brand",
      )}
    >
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded-md bg-brand-soft px-2 py-0.5 font-medium text-brand">
          {t.professions[brief.content.kind]}
        </span>
        <span className="font-medium">{typeLabel}</span>
        <span className="text-muted-foreground">· {brief.wilaya}</span>
        <StatusBadge status={brief.status} className="ml-auto" />
      </div>
      <p className="mt-2 text-sm">
        <span className="font-medium">{brief.clientFirstName}</span> — {brief.summary}
      </p>
      <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
        <span>{t.inbox.receivedAt(formatDateTime(brief.receivedAt))}</span>
        <span
          className="flex items-center gap-1 text-brand"
          title={t.inbox.consentGivenAt(formatDateTime(brief.consent.givenAt))}
        >
          <ShieldCheck aria-hidden className="size-3.5" />
          {t.inbox.consent}
        </span>
      </div>
    </Link>
  );
}

