import { Skeleton } from "@/components/ui/skeleton";
import { countNewBriefs, listRecentCases } from "@/lib/queries";
import { getCurrentAccount } from "@/lib/session";
import { Sidebar } from "./sidebar";
import { UserMenu } from "./user-menu";

/** Sidebar with the current demo account's data. Render inside <Suspense>. */
export async function ProSidebar() {
  const account = await getCurrentAccount();
  return (
    <Sidebar
      newBriefCount={countNewBriefs(account.id)}
      recentCases={listRecentCases(account.id)}
      footer={<UserMenu account={account} />}
    />
  );
}

export function ProSidebarSkeleton() {
  return (
    <aside className="flex h-full w-64 shrink-0 flex-col gap-3 rounded-2xl border bg-sidebar p-3 shadow-sm">
      <Skeleton className="h-7 w-28" />
      <Skeleton className="mt-2 h-8 w-full" />
      <Skeleton className="h-8 w-full" />
      <Skeleton className="mt-auto h-14 w-full rounded-xl" />
    </aside>
  );
}
