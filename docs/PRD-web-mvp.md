# PRD: Web app MVP for lawyers and notaries

Status: draft · Owner: Web app workstream · Last updated: 2026-12-11
Read with: [CLAUDE.md](../CLAUDE.md) (product rules, stack, design). Product name: **Tajma𝟯t** (display, from one `APP_NAME` constant) / `tajma3t` (ASCII slug for code, Docker, URLs). See CLAUDE.md "Product name".

## 1. Summary

A web app where lawyers and notaries receive **structured client briefs**, accept them as cases, and generate a **first draft with one click**. It is the professional half of our ecosystem: the mobile app (built later) turns a citizen's question into a brief; this app turns that brief into the professional's first action.

MVP rule: **simple yet effective. 3 screens, 1 AI action, 1 data object.**

## 2. Problem

- Professionals lose time: first meetings are spent collecting basic facts, files arrive incomplete.
- Notaries discover missing documents at the appointment, not before.
- Routine first drafts (mise en demeure, letters) are written from scratch every time.

## 3. Goals and non-goals

### Goals (MVP)

1. A professional can triage incoming briefs and accept or decline one in under a minute.
2. An accepted brief becomes a case page showing everything needed to act: facts, timeline, parties, request, documents, cited articles, open questions; for notaries, the document checklist.
3. One click produces an editable, cited first draft of a mise en demeure in under 30 seconds.
4. The demo story (CLAUDE.md, demo steps 5 and 6 plus the notary bonus screen) runs end to end without the mobile app.

### Non-goals (MVP)

Real authentication, mobile app, live retrieval over the corpus, research chat, document review, tabular review, agenda, client messaging, billing, firm/team accounts, real professional verification, editable playbooks, Arabic UI / RTL, Word export.

## 4. Users

All demo profiles are **fictional**. Never use real people's names or details.

| Persona | Role | Needs |
|---|---|---|
| Maître Lina Ferhat *(fictional)* | Labor lawyer, Blida bar | Triage disputes fast, start the case with a draft |
| Maître Samir Bouzid *(fictional)* | Notary, Algiers chamber | Know what documents are missing before the appointment |
| Yasmine *(fictional client)* | Employee, 29, Blida | Appears only inside a brief |

## 5. User stories

| ID | As a… | I want to… | So that… |
|---|---|---|---|
| US-1 | professional | see new briefs in an inbox with type, case type, wilaya, summary, date and consent status | I can pick what fits my practice |
| US-2 | professional | open a brief and accept or decline it (with a reason) | the client gets an answer quickly |
| US-3 | lawyer | see facts, timeline, parties, the client's request, documents, cited articles and open questions in one page | I don't need a fact-collection meeting |
| US-4 | lawyer | click "Rédiger une mise en demeure" and get a cited draft I can edit | I save the first hour of drafting |
| US-5 | lawyer | click a citation in the draft and see the exact article, its date and its Journal officiel link | I can trust and verify every reference |
| US-6 | lawyer | export the draft as PDF | I can send or file it |
| US-7 | notary | see the document checklist for the deed type, received vs missing | I can request missing items before the appointment |
| US-8 | demo presenter | switch between the lawyer and notary demo accounts | I can show both sides on stage |

## 6. Functional requirements

### 6.1 App shell (Mike-inspired, see CLAUDE.md "Design")

- FR-1 Floating white sidebar on light grey background. Items: **Demandes** (badge with count of `new` briefs), **Dossiers**, then disabled/"bientôt" items Assistant, Playbooks, Pièces, Textes officiels. Collapsible "Dossiers récents" (last 5 accepted cases).
- FR-2 User card at the bottom: name, role, plan ("Pro"); opens the demo switcher (lawyer / notary). Choice stored in a cookie.
- FR-3 Home (`/`): serif greeting "Bonjour, Maître {nom}", card "{n} nouvelles demandes · voir", composer placeholder (disabled in MVP, tooltip "bientôt"), disclaimer "Information juridique sourcée, pas un conseil juridique.", quick-action chips (only "Voir les demandes" active).
- FR-4 French UI. All strings in one dictionary file so Arabic can be added later.

### 6.2 Demandes (inbox) `/inbox`

- FR-5 List briefs addressed to the current professional, newest first. Card: profession badge (Avocat / Notaire), case type, wilaya, one-line summary, received date, "Consentement ✓" badge, status (`new`, `accepted`, `declined`).
- FR-6 Filter tabs: Nouvelles / Acceptées / Refusées.
- FR-7 Selecting a card shows the brief preview in a right panel with **Accepter** and **Refuser** buttons.
- FR-8 Refuser asks for a reason (select: hors spécialité, indisponible, autre + free text) and sets status `declined`.
- FR-9 Accepter sets status `accepted`, creates a case linked to the brief, and navigates to the case page.
- FR-10 A brief without a consent record is never listed (enforced in the data query, not just the UI).

### 6.3 Dossier (case) `/cases/[id]`

- FR-11 Header: client first name, case type, wilaya, accepted date, status.
- FR-12 Tabs: **Brief**, **Documents**, **Articles cités**, **Pièces** (notary only), **Rédaction** (lawyer only in MVP).
- FR-13 Brief tab, lawyer: facts, timeline (dated list), parties (name, role), what the client wants, open questions.
- FR-14 Brief tab, notary: parties, the asset, the operation.
- FR-15 Documents tab: list of documents the client uploaded (name, type, date). MVP: metadata only, file preview optional.
- FR-16 Articles cités tab: each article shows text name, article number, short excerpt, date of the text, link to joradp.dz, confidence badge (haute / moyenne / faible).
- FR-17 Pièces tab (notary): checklist for the deed type, each item marked received or missing; missing items highlighted; count "x / y pièces reçues".

### 6.4 Rédaction (draft) `/cases/[id]/draft`

- FR-18 Button "Rédiger une mise en demeure" calls the draft action (6.5). Loading state with skeleton; target < 30 s.
- FR-19 Result opens in a TipTap editor. Citations render as numbered chips `[1]`.
- FR-20 Clicking a chip opens a side panel with the article (text, number, excerpt, date, link).
- FR-21 "Régénérer" replaces the draft after confirmation. Draft saved to the database on edit (debounced).
- FR-22 "Exporter PDF" uses `window.print()` with a print stylesheet (letter layout, no app chrome).
- FR-23 Banner above the draft: "Projet généré par IA à partir du brief. À relire et valider par l'avocat."

### 6.5 Draft generation (the one AI action)

- FR-24 Input: the lawyer brief (facts, parties, request, timeline) and its `citedArticles` only. No other legal source.
- FR-25 Model: Claude Sonnet 5.5 (`claude-sonnet-5-5`) via `@anthropic-ai/sdk`, server-side only. API key from env (`ANTHROPIC_API_KEY`), never committed.
- FR-26 Output: structured JSON `{ title, body_markdown, citations: [{ marker, articleId }] }`. Body in formal French. Every legal claim carries a marker that maps to an `articleId` present in the brief.
- FR-27 Guardrails (server-side validation after the call):
  - reject and retry once if a marker references an article not in the brief;
  - if the brief has no cited articles, do not call the model: show "Aucun article source dans ce brief : rédaction impossible." (sourced or silent);
  - never invent names, dates or amounts not present in the brief; missing values appear as `[à compléter]`.
- FR-28 Log each call (case id, duration, token counts, validation result) to the server console. Langfuse later.

### 6.6 Seed and simulator

- FR-29 `pnpm db:seed` loads 2 fictional professionals and 4 briefs:
  1. Yasmine, unfair dismissal without notice after 6 years, Blida → lawyer (status `new`).
  2. Unpaid wages, Blida → lawyer (`new`).
  3. Apartment purchase, Algiers → notary (`new`), with 2 documents missing.
  4. Inheritance of a house, Algiers → notary (`accepted`).
- FR-30 Article references in seed data must be copied from the official text on joradp.dz. Any reference not yet verified is marked `verified: false` and shown with a "à vérifier" badge. Never present an unverified article as verified.
- FR-31 Notary checklists live in a data file per deed type (`apartment_sale`, `inheritance`), marked "à valider par un notaire".

## 7. Data model

Defined once in Zod (`apps/web/lib/brief.ts`); Drizzle tables mirror it. Store nested brief content as JSON in SQLite.

```ts
Citation      { id, textName, textRef /* e.g. "Loi n° 90-11" */, article, excerpt, textDate, url, confidence: "high"|"medium"|"low", verified: boolean }
Party         { name, role /* employeur, salarié, vendeur, acquéreur, héritier… */ }
TimelineEvent { date, event }
DocumentRef   { id, name, type, receivedAt }

LawyerBrief   { kind: "lawyer", caseType, facts, timeline: TimelineEvent[], parties: Party[], clientRequest, documents: DocumentRef[], citedArticles: Citation[], openQuestions: string[] }
NotaryBrief   { kind: "notary", deedType, parties: Party[], asset, operation, documentsInHand: DocumentRef[], documentsMissing: string[], citedArticles: Citation[] }
Brief         = LawyerBrief | NotaryBrief

Professional  { id, name, profession: "lawyer"|"notary", specialties: string[], wilaya, verified: boolean, fictional: true }
BriefRecord   { id, professionalId, clientFirstName, wilaya, summary, receivedAt, status: "new"|"accepted"|"declined", declineReason?, consent: { givenAt, scope }, content: Brief }
Case          { id, briefId, professionalId, acceptedAt, status: "open" }
Draft         { id, caseId, kind: "mise_en_demeure", title, bodyMarkdown, citations, model, createdAt, updatedAt }
```

## 8. Non-functional requirements

- **Performance:** pages render < 1 s locally; draft < 30 s.
- **Trust:** every AI output shows citations; unverified sources are visibly marked; disclaimer on every AI screen.
- **Privacy:** consent required to list a brief (FR-10); no real personal data anywhere in the repo; secrets only in `.env.local` (git-ignored).
- **Accessibility:** keyboard navigable inbox and tabs, visible focus, contrast AA.
- **Quality gates:** `pnpm typecheck`, `pnpm lint`, `pnpm build` pass; unit tests for Zod schemas and draft validation (Vitest).
- **Deploy:** runs on the team VM (see section 9b); no server address, hostname or key in the repo.

## 9. Design

Follow CLAUDE.md "Design: inspired by Mike, our own modules". Accent `#0F5C45`, serif headings, sans body, shadcn/ui components, lucide icons. Copy Mike's look, never its code, name or logo.

## 9b. Deployment (team VM)

The app is deployed on the team's existing VM. Connection details live only in local, untracked config (never in the repo).

VM facts (checked 2026-12-11):
- Ubuntu 24.04, x86_64, 8 CPU, 23 GB RAM, ~55 GB free disk (82% used: keep images small, prune old ones).
- Docker 29 + Docker Compose v5 installed. **Shared VM:** many other containers run there. Never stop, modify or remove containers, volumes or networks that are not ours.
- A Caddy container already owns ports 80/443 and handles HTTPS. **Do not run a second reverse proxy** and do not publish the app on a public port.

How we deploy:
- Image: multi-stage Dockerfile, Next.js `output: "standalone"`, `node:*-alpine` runtime, non-root user.
- Compose project name `tajma3t`, service `tajma3t-web`, container port 3000, **no public port** (optionally `127.0.0.1:<port>` for debugging). Joins the existing Caddy Docker network as an `external` network so Caddy can reach `tajma3t-web:3000`.
- SQLite file on a named volume `tajma3t_data`; seed runs once on first start if the DB is empty.
- Secrets (`ANTHROPIC_API_KEY`) from an env file on the VM, never baked into the image.
- HTTPS: add one site block for the app's hostname to the existing Caddyfile (`reverse_proxy tajma3t-web:3000`) and reload Caddy. Hostname is a `PUBLIC_HOST` value kept outside the repo (a subdomain of a team domain, or an `sslip.io` name for the hackathon).
- Repo contains: `Dockerfile`, `docker-compose.yml` (network name and host via env), `deploy/Caddyfile.snippet` with a `{$PUBLIC_HOST}` placeholder, and `deploy/README.md` with steps. The deploy target is read from an untracked `deploy/.env.deploy` (git-ignored).
- Editing the shared Caddyfile and reloading Caddy affects other sites: always ask the team before doing it, and validate with `caddy validate` before `caddy reload`.

## 10. Acceptance criteria (demo-ready)

- [ ] AC-1 Fresh clone: `pnpm install && pnpm db:seed && pnpm dev` shows the home page with "2 nouvelles demandes" for the lawyer account.
- [ ] AC-2 Yasmine's brief can be accepted and opens a case page with all brief sections filled.
- [ ] AC-3 Articles cités shows Law 90-11 articles with links; unverified ones carry "à vérifier".
- [ ] AC-4 "Rédiger une mise en demeure" returns an editable draft in < 30 s whose every citation maps to a brief article.
- [ ] AC-5 A brief with no cited articles refuses to draft with the sourced-or-silent message.
- [ ] AC-6 Export PDF prints a clean letter.
- [ ] AC-7 Switching to the notary account shows the apartment brief; its Pièces tab shows "x / y pièces reçues" and the missing items.
- [ ] AC-8 typecheck, lint, tests and build pass.
- [ ] AC-9 The app runs on the VM behind the existing Caddy over HTTPS, data survives a container restart, and no other service on the VM was changed.

## 11. Implementation plan (ordered tasks)

Each task is small and ends verified. Tick the box when done and note anything important in `docs/PROGRESS.md`.

- [x] T1 Scaffold `apps/web`: Next.js (App Router, TS), Tailwind, shadcn/ui init, lucide-react, pnpm workspace at repo root, `.gitignore` incl. `.env*.local` and `*.db`.
- [x] T2 Design tokens + fonts (accent `#0F5C45`, serif headings, sans body), app shell with floating sidebar (FR-1), user card (FR-2), French string dictionary (FR-4).
- [x] T3 Zod schemas (section 7) + Vitest unit tests.
- [x] T4 Drizzle + SQLite setup, tables, migration, `pnpm db:seed` with fictional data (FR-29 to FR-31).
- [x] T5 Demo account switcher (cookie) + home page (FR-3).
- [x] T6 Inbox list, filters, preview panel (FR-5 to FR-7, FR-10).
- [x] T7 Accept / decline actions, case creation, redirect (FR-8, FR-9).
- [x] T8 Case page header + tabs: Brief, Documents, Articles cités (FR-11 to FR-16).
- [x] T9 Notary Pièces tab (FR-17).
- [x] T10 Draft generation server action with Claude, structured output, guardrails, logging, tests for validation (FR-24 to FR-28).
- [ ] T11 Draft page: TipTap editor, citation chips, side panel, autosave, regenerate, banner (FR-18 to FR-21, FR-23).
- [ ] T12 Print stylesheet + Export PDF (FR-22).
- [ ] T13 Polish: empty states, loading skeletons, keyboard focus, "bientôt" items.
- [ ] T14 Container: multi-stage Dockerfile (standalone, non-root), `docker-compose.yml` per section 9b (external Caddy network, named volume, env file, no public port), seed-on-empty entrypoint, `deploy/Caddyfile.snippet`, `deploy/README.md`, `deploy/.env.deploy.example`; `deploy/.env.deploy` git-ignored. Verify locally with `docker compose up`.
- [ ] T15 Walk through AC-1 to AC-8 locally and fix gaps.
- [ ] T16 Deploy to the VM (ask the team first): copy/build, `docker compose up -d`, add the Caddy site block, `caddy validate` then reload, smoke-test the HTTPS URL, check AC-9.

## 12. Open questions

1. ~~Product name~~: decided, Tajma𝟯t.
2. Exact Law 90-11 articles for the dismissal brief: to be copied and verified from joradp.dz by the Corpus workstream.
3. Notary checklist for apartment sale and inheritance: to validate with a notary.
4. Should declined briefs be re-routed to another professional (mobile-side, later)?
