import { ChevronsUpDown } from "lucide-react";
import type { DemoAccount } from "@/lib/demo-accounts";
import { t } from "@/lib/i18n";

/** Current professional. The demo switcher (lawyer / notary) attaches here in T5. */
export function UserCard({ account }: { account: DemoAccount }) {
  const initials = `${account.firstName[0]}${account.lastName[0]}`;
  return (
    <div className="flex items-center gap-3 rounded-xl border bg-background px-3 py-2.5">
      <span
        aria-hidden
        className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-sm font-semibold text-brand"
      >
        {initials}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">
          {t.user.title} {account.firstName} {account.lastName}
        </p>
        <p className="truncate text-xs text-muted-foreground">
          {t.user.roles[account.profession]} · {t.user.plan}
        </p>
      </div>
      <ChevronsUpDown aria-hidden className="size-4 text-muted-foreground" />
    </div>
  );
}
