import { t } from "@/lib/i18n";

/** Home placeholder. Greeting, composer and chips arrive in T5 (FR-3). */
export default function Home() {
  return (
    <div className="mx-auto flex h-full max-w-2xl flex-col items-center justify-center gap-3 p-8 text-center">
      <p className="text-sm text-muted-foreground">{t.app.disclaimer}</p>
    </div>
  );
}
