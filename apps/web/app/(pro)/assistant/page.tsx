import { Suspense } from "react";
import { AssistantChat } from "@/components/assistant/assistant-chat";
import { Skeleton } from "@/components/ui/skeleton";
import { t } from "@/lib/i18n";

/** Assistant: cited Q&A over the demo corpus (sourced or silent). */
export default function AssistantPage(props: PageProps<"/assistant">) {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <header className="px-2 pt-4">
        <h1 className="text-3xl font-medium">{t.assistant.title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t.assistant.subtitle}</p>
      </header>
      <Suspense fallback={<Skeleton className="h-32 rounded-xl" />}>
        <Chat searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

async function Chat({ searchParams }: { searchParams: PageProps<"/assistant">["searchParams"] }) {
  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : raw) ?? "";
  return <AssistantChat initialQuestion={q} />;
}
