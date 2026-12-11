import { Suspense } from "react";
import { ProSidebar, ProSidebarSkeleton } from "@/components/shell/pro-sidebar";

/**
 * Professional app shell: floating white sidebar card on a light grey background.
 * The sidebar reads the demo-account cookie, so it streams inside <Suspense>.
 */
export default function ProLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-dvh gap-3 bg-shell p-3">
      <Suspense fallback={<ProSidebarSkeleton />}>
        <ProSidebar />
      </Suspense>
      <main className="min-w-0 flex-1 overflow-y-auto rounded-2xl">{children}</main>
    </div>
  );
}
