import { Suspense } from "react";
import { ProSidebar, ProSidebarSkeleton } from "@/components/shell/pro-sidebar";
import { t } from "@/lib/i18n";

/**
 * Professional app shell: floating white sidebar card on a light grey background.
 * The sidebar reads the demo-account cookie, so it streams inside <Suspense>.
 */
export default function ProLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-dvh gap-3 bg-shell p-3 print:block print:h-auto print:bg-white print:p-0">
      <a
        href="#main"
        className="fixed top-4 left-4 z-50 -translate-y-24 rounded-lg border bg-background px-3 py-2 text-sm font-medium text-brand opacity-0 shadow-md focus:translate-y-0 focus:opacity-100 print:hidden"
      >
        {t.app.skipToContent}
      </a>
      {/* Printing (FR-22) shows the page content only, no app chrome. */}
      <div className="contents print:hidden">
        <Suspense fallback={<ProSidebarSkeleton />}>
          <ProSidebar />
        </Suspense>
      </div>
      <main
        id="main"
        tabIndex={-1}
        className="min-w-0 flex-1 overflow-y-auto rounded-2xl outline-none print:overflow-visible print:rounded-none"
      >
        {children}
      </main>
    </div>
  );
}
