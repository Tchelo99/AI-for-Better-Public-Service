import { Suspense } from "react";
import { ProSidebar, ProSidebarSkeleton } from "@/components/shell/pro-sidebar";

/**
 * Professional app shell: floating white sidebar card on a light grey background.
 * The sidebar reads the demo-account cookie, so it streams inside <Suspense>.
 */
export default function ProLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-dvh gap-3 bg-shell p-3 print:block print:h-auto print:bg-white print:p-0">
      {/* Printing (FR-22) shows the page content only, no app chrome. */}
      <div className="contents print:hidden">
        <Suspense fallback={<ProSidebarSkeleton />}>
          <ProSidebar />
        </Suspense>
      </div>
      <main className="min-w-0 flex-1 overflow-y-auto rounded-2xl print:overflow-visible print:rounded-none">
        {children}
      </main>
    </div>
  );
}
