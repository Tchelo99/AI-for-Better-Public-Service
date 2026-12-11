"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";

/** Error boundary for the professional app: French message, retry, no stack trace. */
export default function ProError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div role="alert" className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
      <AlertTriangle aria-hidden className="size-6 text-amber-700" />
      <h1 className="text-2xl font-medium">{t.app.error.title}</h1>
      <p className="max-w-md text-sm text-muted-foreground">{t.app.error.text}</p>
      <div className="mt-2 flex gap-2">
        <Button onClick={() => retry()}>{t.app.error.retry}</Button>
        <Button asChild variant="outline">
          <Link href="/">{t.app.error.home}</Link>
        </Button>
      </div>
    </div>
  );
}
