"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import {
  ChevronDown,
  FolderOpen,
  Inbox,
  Landmark,
  ListChecks,
  Files,
  Sparkles,
} from "lucide-react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Wordmark } from "./wordmark";

export interface RecentCase {
  id: string;
  label: string;
}

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
  soon?: boolean;
}

export function Sidebar({
  newBriefCount,
  recentCases,
  footer,
}: {
  newBriefCount: number;
  recentCases: RecentCase[];
  footer: React.ReactNode;
}) {
  const pathname = usePathname();

  const items: NavItem[] = [
    { href: "/inbox", label: t.nav.inbox, icon: Inbox, badge: newBriefCount },
    { href: "/cases", label: t.nav.cases, icon: FolderOpen },
    { href: "#", label: t.nav.assistant, icon: Sparkles, soon: true },
    { href: "#", label: t.nav.playbooks, icon: ListChecks, soon: true },
    { href: "#", label: t.nav.pieces, icon: Files, soon: true },
    { href: "#", label: t.nav.officialTexts, icon: Landmark, soon: true },
  ];

  return (
    <aside className="flex h-full w-64 shrink-0 flex-col rounded-2xl border bg-sidebar p-3 shadow-sm">
      <Link
        href="/"
        className="mb-4 rounded-md px-2 pt-1 pb-2"
      >
        <Wordmark />
      </Link>

      <nav aria-label={t.nav.label} className="flex flex-col gap-0.5">
        {items.map((item) => {
          const Icon = item.icon;
          if (item.soon) {
            return (
              <span
                key={item.label}
                aria-disabled="true"
                className="flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm text-muted-foreground/70"
              >
                <Icon aria-hidden className="size-4" />
                <span className="flex-1">{item.label}</span>
                <span className="text-[10px] uppercase tracking-wide">{t.nav.soon}</span>
              </span>
            );
          }
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.label}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm transition-colors hover:bg-sidebar-accent",
                active && "bg-sidebar-accent font-medium text-foreground",
              )}
            >
              <Icon aria-hidden className={cn("size-4", active && "text-brand")} />
              <span className="flex-1">{item.label}</span>
              {item.badge ? (
                <span
                  className="rounded-full bg-brand px-2 py-0.5 text-xs font-medium text-brand-foreground"
                  aria-label={t.nav.inboxNewCount(item.badge)}
                >
                  {item.badge}
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>

      <Collapsible defaultOpen className="mt-6">
        <CollapsibleTrigger
          aria-label={t.nav.toggleRecentCases}
          className="group flex w-full items-center justify-between rounded-md px-2.5 py-1 text-xs font-medium uppercase tracking-wide text-muted-foreground hover:text-foreground"
        >
          {t.nav.recentCases}
          <ChevronDown
            aria-hidden
            className="size-3.5 transition-transform group-data-[state=closed]:-rotate-90"
          />
        </CollapsibleTrigger>
        <CollapsibleContent>
          <ul className="mt-1 flex flex-col gap-0.5">
            {recentCases.length === 0 ? (
              <li className="px-2.5 py-1.5 text-xs text-muted-foreground">
                {t.nav.noRecentCases}
              </li>
            ) : (
              recentCases.slice(0, 5).map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/cases/${c.id}`}
                    className="block truncate rounded-md px-2.5 py-1.5 text-sm hover:bg-sidebar-accent"
                  >
                    {c.label}
                  </Link>
                </li>
              ))
            )}
          </ul>
        </CollapsibleContent>
      </Collapsible>

      <div className="mt-auto pt-4">{footer}</div>
    </aside>
  );
}
