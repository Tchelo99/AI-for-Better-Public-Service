"use client";

import { Check } from "lucide-react";
import { switchDemoAccount } from "@/app/(pro)/actions";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DEMO_ACCOUNTS, type DemoAccount, type Profession } from "@/lib/demo-accounts";
import { t } from "@/lib/i18n";
import { UserCard } from "./user-card";

/** User card that opens the demo account switcher (FR-2). */
export function UserMenu({ account }: { account: DemoAccount }) {
  const switchTo = (profession: Profession) => {
    const fd = new FormData();
    fd.set("profession", profession);
    void switchDemoAccount(fd);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t.user.switcherLabel}
        className="w-full rounded-xl text-left"
      >
        <UserCard account={account} />
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className="w-60">
        <DropdownMenuLabel>{t.user.switcherTitle}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {(Object.keys(DEMO_ACCOUNTS) as Profession[]).map((p) => {
          const a = DEMO_ACCOUNTS[p];
          const current = a.id === account.id;
          return (
            <DropdownMenuItem key={p} onSelect={() => !current && switchTo(p)}>
              <span className="flex-1">
                {t.user.title} {a.firstName} {a.lastName}
                <span className="block text-xs text-muted-foreground">
                  {t.user.roles[p]} · {a.wilaya}
                </span>
              </span>
              {current ? <Check aria-hidden className="size-4 text-brand" /> : null}
            </DropdownMenuItem>
          );
        })}
        <DropdownMenuSeparator />
        <p className="px-2 py-1.5 text-xs text-muted-foreground">{t.user.demoNote}</p>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
