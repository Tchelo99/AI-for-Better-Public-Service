import type { BriefStatus } from "@/lib/brief";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const styles: Record<BriefStatus, string> = {
  new: "bg-amber-50 text-amber-800 border-amber-200",
  accepted: "bg-brand-soft text-brand border-brand/20",
  declined: "bg-muted text-muted-foreground border-border",
};

export function StatusBadge({
  status,
  className,
}: {
  status: BriefStatus;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "rounded-full border px-2 py-0.5 text-[11px] font-medium",
        styles[status],
        className,
      )}
    >
      {t.inbox.status[status]}
    </span>
  );
}
