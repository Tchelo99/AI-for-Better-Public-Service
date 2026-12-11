# Progress log: web MVP

One entry per task from [PRD-web-mvp.md](PRD-web-mvp.md) section 11. Newest last.

## Blocked

(none)

## Log

### 2026-12-11 · T1 Scaffold `apps/web`

- **Changed:** pnpm workspace at repo root (`pnpm-workspace.yaml`, root `package.json` with `dev/build/start/lint/typecheck` delegating to `@tajma3t/web`), root `.gitignore` (node_modules, `.next`, `.env`, `.env*.local`, `deploy/.env.deploy`, `*.db*`). `apps/web` from `create-next-app` (Next.js 16.5.1, React 19.3, App Router, TS, Tailwind 4, ESLint 10), shadcn/ui init (Radix base, preset Nova, RTL enabled) + `button`, lucide-react. `lib/app.ts` holds `APP_NAME` (U+1D7EF via escape), `APP_NAME_AR`, `APP_SLUG`, `APP_ARIA_LABEL`. Layout `lang="fr"`, title from `APP_NAME`. Placeholder home page. `.claude/launch.json` for the dev server preview.
- **Decisions:** pnpm 12.29 installed globally via npm (corepack could not write to Program Files). `typecheck` runs `next typegen && tsc --noEmit` (Next 16 generates `LayoutProps`). Kept Next's generated `apps/web/AGENTS.md` (Next re-creates it on `next dev`; it says to read `node_modules/next/dist/docs/` since APIs changed). shadcn now ships `cn` from the `cn` package. Next 16 scaffold enables `cacheComponents` and `partialPrefetching` in `next.config.ts`: kept for now, revisit if they fight cookie-based pages (T5).
- **Verified:** `pnpm typecheck`, `pnpm lint`, `pnpm build` pass; dev page shows the wordmark.
- **Leftovers:** `𝟯` renders via a fallback font with Geist: pick fonts that cover it in T2. ESLint 10 peer warning from `eslint-config-next` (harmless for now). No `pnpm test` yet (Vitest arrives in T3).
