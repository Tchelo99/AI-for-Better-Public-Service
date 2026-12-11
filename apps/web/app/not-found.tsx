import Link from "next/link";
import { Wordmark } from "@/components/shell/wordmark";
import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";

/** Unknown URL (outside the case pages, which have their own message). */
export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-shell p-8 text-center">
      <Wordmark />
      <h1 className="text-2xl font-medium">{t.app.notFound.title}</h1>
      <p className="text-sm text-muted-foreground">{t.app.notFound.text}</p>
      <Button asChild variant="outline">
        <Link href="/">{t.app.notFound.home}</Link>
      </Button>
    </main>
  );
}
