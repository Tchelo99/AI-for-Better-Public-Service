import { APP_ARIA_LABEL, APP_NAME } from "@/lib/app";

export default function Home() {
  return (
    <main className="flex flex-1 items-center justify-center p-8">
      <h1 className="text-3xl font-semibold" aria-label={APP_ARIA_LABEL}>
        {APP_NAME}
      </h1>
    </main>
  );
}
