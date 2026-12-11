# Progress log: web MVP

One entry per task from [PRD-web-mvp.md](PRD-web-mvp.md) section 11. Newest last.

## Blocked

- **Law references not verified (FR-30, PRD open question 2).** Seed articles (Loi n° 90-11 art. 73, 73-2, 73-3, 73-4; Code civil art. 324 bis 1; Code de la famille art. 126) are marked `verified: false` with placeholder excerpts and a generic joradp.dz link. Needs the Corpus workstream to confirm article numbers, copy exact excerpts, set the precise Journal officiel link and date, then flip `verified`. Does not block the build: the UI shows "à vérifier" (T8).
- **Notary checklists not validated (FR-31, open question 3).** `lib/checklists/*.json` are indicative, marked "à valider par un notaire".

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

### 2026-12-11 · T4 Drizzle + SQLite, migration, seed

- **Changed:** `db/schema.ts` (tables `professionals`, `briefs` with JSON `content`, `consents` one row per brief, `cases` unique per brief, `drafts`), `db/client.ts` (better-sqlite3 factory, WAL, foreign keys, `runMigrations`), `lib/db.ts` (server-only singleton), `drizzle.config.ts`, migration `db/migrations/0000_init.sql`, `db/migrate.ts`, `db/seed-data.ts` + `db/seed.ts`, `db/seed.test.ts` (7 tests). `lib/checklists/{apartment_sale,inheritance}.json` + `index.ts` (Zod-validated, `getChecklist`). Scripts `db:generate`, `db:migrate`, `db:seed` (app and root). Deps: drizzle-orm 0.45, better-sqlite3 13, drizzle-kit, tsx, server-only; `pnpm-workspace.yaml` allows builds for better-sqlite3 and esbuild.
- **Decisions:** Consent lives in its own `consents` table so list queries can inner-join it (FR-10 in the query). `briefs.kind` is denormalised from `content.kind` for filtering. DB file `DATABASE_PATH`, default `./data/tajma3t.db` (git-ignored). `db:seed` migrates first, validates every record with Zod and checks notary document ids against the deed-type checklist, then replaces all rows (idempotent). Notary briefs reference checklist item ids (`documentsInHand[].type`, `documentsMissing[]`). Seed: Yasmine (new) and Karim (new) for Maître Ferhat, Nadia apartment (new, 2 missing) and Rachid inheritance (accepted, case `case-rachid-succession`) for Maître Bouzid. Karim's brief has no cited article on purpose, to show the sourced-or-silent refusal (AC-5). All people and companies fictional; professionals `verified: false`.
- **Verified:** `pnpm db:seed` twice (2 pros, 4 briefs, 1 case; lawyer has 2 new briefs), test (34 passed), typecheck, lint, build.
- **Leftovers:** See Blocked (articles, checklists). `lib/db.ts` gets its first page use in T5/T6.

### 2026-12-11 · T5 Demo account switcher + home page

- **Changed:** `lib/session.ts` (`getCurrentAccount()` reads cookie `tajma3t_demo_account`, defaults to the lawyer), `app/(pro)/actions.ts` (`switchDemoAccount` server action: sets the httpOnly cookie, redirects home), `lib/queries.ts` (`countNewBriefs`, `listRecentCases`, `briefTypeLabel`; every query inner-joins `consents`), `components/shell/user-menu.tsx` (user card opens a dropdown with both fictional accounts), `components/shell/pro-sidebar.tsx` (sidebar fed from the DB + skeleton), `app/(pro)/layout.tsx` (sidebar streamed in `<Suspense>`), `app/(pro)/page.tsx` (FR-3: serif greeting "Bonjour, Maître {nom}", "{n} nouvelles demandes · voir" card, disabled composer with "bientôt" tooltip, disclaimer, chips with only "Voir les demandes" active). `TooltipProvider` in the root layout. shadcn `dropdown-menu`, `tooltip`, `skeleton`. Dictionary: switcher, deed types, home strings.
- **Decisions:** Next 16 Cache Components is on: anything reading the cookie renders inside `<Suspense>` (static shell + streamed content, route `/` is Partial Prerender). Queries stay synchronous (better-sqlite3) and always run after `await cookies()`. Greeting uses the last name. Switching account redirects to `/` so a lawyer never stays on a notary case. `turbopackIgnore` hints in `db/client.ts` stop Turbopack from tracing the whole project because of the dynamic DB path.
- **Verified:** typecheck, lint, test (34), build pass, no build warnings. Browser: lawyer home shows "Bonjour, Maître Ferhat" and "2 nouvelles demandes" (AC-1 shape), sidebar badge 2; switching to the notary shows "1 nouvelle demande" and recent case "Rachid · Succession"; switching back works; no console errors.
- **Leftovers:** `/inbox` and `/cases` pages still 404 (T6, T8).
