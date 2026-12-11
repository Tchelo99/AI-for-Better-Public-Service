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

### 2026-12-11 · T2 Design tokens, fonts, app shell, dictionary

- **Changed:** `app/globals.css`: brand tokens (`--brand #0f5c45`, `--brand-soft`, `--shell` light grey), shadcn `primary`/`ring`/`sidebar-primary` mapped to the brand green, serif `--font-heading`, visible `:focus-visible` outline. `app/layout.tsx`: Geist (body), Source Serif 4 (headings), IBM Plex Sans Arabic (Arabic fallback, not preloaded), Noto Sans Math (covers `𝟯` U+1D7EF), `lang="fr" dir="ltr"`. `lib/i18n/fr.ts` + `lib/i18n/index.ts` (`t`): all UI strings so far. `lib/demo-accounts.ts`: fictional Maître Lina Ferhat (avocat, Blida) and Maître Samir Bouzid (notaire, Alger). `components/shell/`: `wordmark.tsx` (text wordmark, `aria-label` Tajma3t), `sidebar.tsx` (FR-1: Demandes with new-count badge, Dossiers, 4 "bientôt" items, collapsible "Dossiers récents"), `user-card.tsx` (FR-2 card). `app/(pro)/layout.tsx` shell; home moved to `app/(pro)/page.tsx` (placeholder). shadcn `collapsible`, `badge` added.
- **Decisions:** Wordmark is text only (our own; nothing from Mike). Math font sits last in every font stack so it only serves `𝟯`. Shell values (count 0, no recent cases, lawyer account) are static until T4/T5.
- **Verified:** typecheck, lint, build pass; browser preview shows the floating sidebar, "bientôt" items, user card, no console errors; `document.fonts` confirms Noto Sans Math loaded for the `𝟯`.
- **Leftovers:** Demo switcher behaviour on the user card is T5. `/inbox` and `/cases` links 404 until T6/T8 (a `/cases` list page is not in the PRD layout: decide in T8 or T13).

### 2026-12-11 · T3 Zod schemas + Vitest

- **Changed:** `apps/web/lib/brief.ts`: Zod 4 schemas for section 7 (`Citation`, `Party`, `TimelineEvent`, `DocumentRef`, `LawyerBrief`, `NotaryBrief`, `Brief` discriminated union on `kind`, `Professional`, `BriefRecord`, `Case`, `Draft`) plus `DraftOutput` (model output, FR-26) and `DraftCitation`. `lib/brief.test.ts` (27 tests). `vitest.config.mts` with the `@` alias. `test` script in the app and at the root. `lib/demo-accounts.ts` now reuses `Profession` from `brief.ts`.
- **Decisions:** Rules enforced in the schema, not only the UI: citation `url` must be on an official host (`joradp.dz`, `*.gov.dz`, `mjustice.dz`; list in `OFFICIAL_SOURCE_HOSTS`); every citation needs `textDate` (ISO date), `confidence` (high/medium/low) and `verified`; `BriefRecord.consent` is required; `Professional.fictional` must be `true`; a `declined` record needs a `declineReason` (`out_of_scope` / `unavailable` / `other` + note, matching FR-8); cited article ids are unique per brief; draft markers look like `[n]`. `deedType` is an enum (`apartment_sale`, `inheritance`) so every notary brief has a checklist (FR-31). Dates are ISO strings (date or datetime with offset) so they survive JSON in SQLite.
- **Verified:** `pnpm test` (27 passed), typecheck, lint, build pass.
- **Leftovers:** "Every draft citation maps to a brief article" is checked in T10 (needs the brief). Test fixtures use placeholder articles (`Loi n° 00-00`, `verified: false`), not real law.
