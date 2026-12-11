import Link from "next/link";
import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";

export default function CaseNotFound() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 p-8 text-center">
      <p className="text-sm text-muted-foreground">{t.cases.notFound}</p>
      <Button asChild variant="outline">
        <Link href="/cases">{t.cases.back}</Link>
      </Button>
    </div>
  );
}
