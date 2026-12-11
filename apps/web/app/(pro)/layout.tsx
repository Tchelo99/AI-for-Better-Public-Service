import { Sidebar } from "@/components/shell/sidebar";
import { UserCard } from "@/components/shell/user-card";
import { DEFAULT_PROFESSION, DEMO_ACCOUNTS } from "@/lib/demo-accounts";

/**
 * Professional app shell: floating white sidebar card on a light grey background.
 * Account, new-brief count and recent cases are static until the DB (T4) and the
 * demo switcher (T5) land.
 */
export default function ProLayout({ children }: LayoutProps<"/">) {
  const account = DEMO_ACCOUNTS[DEFAULT_PROFESSION];
  return (
    <div className="flex h-dvh gap-3 bg-shell p-3">
      <Sidebar
        newBriefCount={0}
        recentCases={[]}
        footer={<UserCard account={account} />}
      />
      <main className="min-w-0 flex-1 overflow-y-auto rounded-2xl">{children}</main>
    </div>
  );
}
