import { APP_ARIA_LABEL, APP_NAME } from "@/lib/app";
import { cn } from "@/lib/utils";

/** Product wordmark. Text only (our own mark, never Mike's logo). */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span
      role="img"
      aria-label={APP_ARIA_LABEL}
      className={cn("font-heading text-xl font-semibold tracking-tight text-brand", className)}
    >
      {APP_NAME}
    </span>
  );
}
