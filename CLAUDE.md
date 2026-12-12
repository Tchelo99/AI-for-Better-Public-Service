# CLAUDE.md

Guidance for Claude Code working in this repository. Source: *Legal AI Platform Concept Brief* (team concept brief, hackathon 12 December 2026).

## Product name: Tajma𝟯t

- **Display name (UI, titles, docs):** `Tajma𝟯t`, exactly as written. The `𝟯` is the Unicode character U+1D7EF (mathematical sans-serif bold digit three), not an ASCII `3`. Keep it in one constant (`APP_NAME` in the web app) and never retype it elsewhere.
- **Arabic name (Arabic UI):** `تجماعت`.
- **ASCII slug (code, packages, Docker, URLs, env vars, file names):** `tajma3t`. Never put `𝟯` in identifiers, paths, package names, image names or hostnames.
- **Fallbacks:** make sure the chosen fonts render `𝟯` (test it); for screen readers give the logo/wordmark an `aria-label` of `Tajma3t`.

## Project in one paragraph

An AI guide to law and administration for every Algerian. One ecosystem, two apps, one shared AI layer. People seeking help (mobile) get clear answers built on official Algerian texts, with citations. When a case needs a professional, the assistant routes to the right lawyer or notary nearby and, with the user's consent, hands over a structured **brief** the professional can act on right away. Lawyers and notaries (web) receive briefs and use AI assistants for their own work.

**Our edge:** linking a citizen's first question to a professional's first action in one flow. Cited Q&A alone is not new (Qyst already does it well). Prioritize procedures, form filling and the handoff.

## Non-negotiable rules ("sourced or silent")

These apply to every assistant, prompt, retrieval path and UI that shows AI output. Treat a violation as a bug.

1. **Official sources only:** Journal officiel (JORADP, https://www.joradp.dz), codes and laws, official procedure pages. Each source is dated.
2. **Every answer cites** its text, article, date and link. No source, no answer.
3. **Every answer carries a confidence level** (high / medium / low).
4. **Weak or missing sources:** say so and point to a professional. Never guess.
5. **Legal information, not legal advice.** Advice comes from the lawyer or notary.
6. **Out-of-scope questions get a clean refusal.** (The demo deliberately shows this on stage.)
7. **Form filling:** show where each value came from. Names are copied exactly as written on the ID, never retyped or "corrected" by the model. The user checks every field before use.
8. **Consent:** no brief reaches a professional without explicit user consent.
9. **ID documents** are processed then deleted, unless the user opts to keep them in the document wallet.
10. **Compliance:** built to comply with Algerian Law 18-07 on personal data protection.
11. **Professionals are verified** (registration with their bar or chamber) before their profile goes live.
12. **Demo data:** all lawyer and notary profiles in the demo are fictional. Never use real people's names or details.

## Users and surfaces

| | People seeking help | Service providers |
|---|---|---|
| Who | Citizens, employees, auto-entrepreneurs, company representatives | Lawyers and notaries in v1; other legal professions later |
| Where | Mobile app only | Web app |
| Want | Understand their situation, act on it, find help when it gets serious | Receive the right clients with clear files, work faster |
| Pays | Free (15 messages), paid upgrade | Monthly subscription |

Languages at launch: **Arabic and French** (RTL support required for Arabic). Darja voice input is v2.

## Mobile app (people seeking help): one assistant, five jobs

- **Administrative procedures:** step by step: documents needed, where to go, costs and delays when the source states them. e.g. "How do I get an S12?"
- **Laws and rights:** plain-language explanations with text and article cited. e.g. "Can my landlord raise the rent mid-lease?"
- **Clarifications:** what a legal term, decision or administration letter means. e.g. "What does this tax notice ask me to do?"
- **Contract review:** upload a contract; key clauses explained, risky ones flagged, relevant articles attached (work contract, lease, sale agreement).
- **Form filling:** upload a form plus ID card / birth certificate; assistant fills it with per-field provenance (bank account opening, S12 or passport file, residence certificate).

**Find the right professional** (escalation flow):
1. Say plainly the case is serious.
2. Route to the right profession: lawyer for a dispute; notary for property sale, inheritance, company statutes.
3. Ask a few qualifying questions, the way a professional would, to build the brief.
4. Match by **wilaya, specialty and case type**; show best fits.
5. Hand over the brief only after the user consents.

## The handoff brief (core data object)

- **Lawyer brief (dispute):** facts and timeline, parties, what the user wants, documents uploaded, relevant articles, open questions.
- **Notary brief (transaction):** parties, the asset, the operation, documents already in hand, documents still missing.

## Web app (lawyers and notaries)

Promise: clients arrive ready, routine work goes faster.

- **Brief inbox:** structured incoming cases; accept or decline in a minute.
- **Case summaries:** long files condensed into key facts, dates, parties.
- **Legal research:** answers from the official corpus, every claim with text and article.
- **Drafting:** first drafts of formal notices (mise en demeure), letters, requests, contracts, built from the brief.
- **Client consultation:** questions to ask and points to clarify before and during the meeting.
- **File completeness (notaries):** document checklist per deed type; missing items flagged before the appointment.
- **Workflow:** cases and status, appointments, deadlines, client messages in one place.

## Suggested architecture

| Layer | Choice |
|---|---|
| Mobile app | React Native (Expo), or a PWA if time is short |
| Web app | Next.js |
| Backend | FastAPI. A LangGraph router sends each request down one of four paths: **procedure**, **legal information**, **document** (contract review or form filling), **escalate to a professional** |
| Retrieval | Qdrant hybrid search (keywords + vectors), multilingual embeddings for Arabic and French (e.g. bge-m3). Each chunk tagged with its **text, article, date and link** |
| Documents | Vision model extracts fields from IDs and forms. Output is a clean filled PDF (safer live than writing on top of a scan) |
| Data | Postgres for users, professionals, briefs and consents |
| Quality | Langfuse to trace answers and test the "sourced or silent" rule |

When building the LLM layer, default to the latest Claude models unless the team decides otherwise.

**Demo corpus: narrow and clean.** Two or three domains (civil status documents, labor law, property and inheritance basics for notary routing), around 30 to 50 documents, indexed in Arabic and French. The corpus is the slowest part of the build: start it first.

## Web app MVP (current focus)

The web app (lawyers and notaries) is built first. Keep it **simple yet effective: 3 screens, 1 AI action, 1 data object.** The mobile app comes later; until then, briefs come from a seed script.

### Scope

| Screen | What the professional does | AI |
|---|---|---|
| **Demandes** (inbox) | Sees incoming briefs (type, case type, wilaya, one-line summary, date, consent badge). Accepts or declines; accepting turns the brief into a case. | None: the brief arrives ready |
| **Dossier** (case) | Reads the full brief: facts, timeline, parties, what the client wants, documents, cited articles, open questions. Notary: document checklist, received vs missing. | None: displays the brief |
| **Rédaction** (draft) | One click "Rédiger une mise en demeure", edits it in the editor, exports PDF. | One Claude call: brief + cited articles in, cited draft out |

- **Data object:** the brief, two variants (`LawyerBrief`, `NotaryBrief`), defined once in Zod. Inbox, case page and draft all read it; the mobile app will reuse it.
- **Inbox source:** seed script with 3 to 5 fictional briefs, including Yasmine's dismissal (Law 90-11) and an apartment purchase (notary bonus).
- **Out of MVP:** real auth (use a lawyer/notary demo account switcher), research chat, document review, tabular review, agenda, client messages, billing, firm accounts, real verification, editable playbooks.
- **Done when:** Yasmine's brief appears and can be accepted; the case page shows the cited Law 90-11 articles with links; the draft arrives in under 30 seconds, cites only articles present in the brief, and is editable; the apartment brief shows missing documents.

### Web MVP stack (lightweight)

One Next.js app, no separate backend for the web MVP. FastAPI, LangGraph, Qdrant, Postgres and Langfuse (see Suggested architecture) come later with the AI layer and corpus; the brief already carries its cited articles, so drafting needs no retrieval yet.

| Need | Choice |
|---|---|
| App + API | Next.js (App Router), TypeScript, server actions / route handlers |
| UI | Tailwind + shadcn/ui (Radix), lucide-react icons |
| Editor | TipTap |
| Data | SQLite + Drizzle ORM (switch dialect to Postgres later) |
| Validation / types | Zod |
| AI | `@anthropic-ai/sdk`, Claude Sonnet 5.5 (`claude-sonnet-5-5`); Opus 5.5 if draft quality falls short |
| PDF export | Browser print + print CSS (`window.print()`) |
| Auth | None: cookie-based demo switcher (lawyer / notary) |
| Language | French UI first; Arabic + RTL (`dir="rtl"`, i18n) later. Brief content may already be Arabic |
| Deploy | Docker container on the team VM, behind the VM's **existing** Caddy (shared VM: never touch other services, never run a second proxy), SQLite on a named volume. Details in `docs/PRD-web-mvp.md` section 9b. Never commit server addresses, hostnames, keys or credentials |
| Package manager | pnpm |

Layout:

```
apps/web/
  app/(pro)/inbox/page.tsx
  app/(pro)/cases/[id]/page.tsx
  app/(pro)/cases/[id]/draft/page.tsx
  lib/brief.ts        # Zod schemas: LawyerBrief, NotaryBrief
  lib/db.ts           # Drizzle + SQLite
  lib/draft.ts        # Claude call: brief -> mise en demeure
  db/seed.ts          # fictional briefs
```

`apps/web` leaves room for `apps/mobile` and `services/api` later.

### Design: inspired by Mike, our own modules

General look and interface follow Mike (open-source legal AI, https://github.com/open-legal-products/mike). Borrow the visual style only: no code copied, never reuse Mike's name or logo.

- **Shell:** floating white sidebar card on a light grey background; calm, minimal, generous spacing; rounded cards, subtle borders.
- **Sidebar (French UI):** Demandes (with new-count badge), Dossiers, Assistant, Playbooks, Pièces, Textes officiels; then collapsible "Dossiers récents"; user card at bottom ("Maître [fictional name] · Avocat · Pro") with the demo switcher. Items not in the MVP can be hidden or shown disabled.
- **Home:** serif greeting ("Bonjour, Maître X"), a card "3 nouvelles demandes · voir", a centered composer ("Posez une question juridique…", "+ Documents", "Playbooks", send button), disclaimer "Information juridique sourcée, pas un conseil juridique.", quick-action chips (Rédiger une mise en demeure, Résumer le dossier, Vérifier les pièces, Trouver un article).
- **Dossier:** brief on the left; tabs on the right: Brief, Documents, Articles cités, Pièces (notary only), Rédaction.
- **Rédaction:** TipTap editor; citations as numbered chips; clicking one opens a side panel with the exact article, date and Journal officiel link.
- **Our touches:** accent color is the concept brief's dark green (about `#0F5C45`) instead of Mike's black; serif for headings, clean sans for body; Arabic-capable font ready (e.g. IBM Plex Sans Arabic); no model picker; every AI output shows citations and a confidence level, never bare text.

| Mike | Ours | MVP |
|---|---|---|
| (none) | Demandes (brief inbox) | Yes |
| Projects | Dossiers (cases from accepted briefs) | Yes |
| Assistant | Assistant (cited research) | Later |
| Workflows | Playbooks (per case type: questions, brief schema, checklist, templates) | Later; seeded behind the scenes |
| Tabular Review | Pièces (notary checklist, multi-document review) | Later; checklist shown in the case page |
| Library | Textes officiels (corpus browser) | Later |

## Hackathon demo script (build toward this)

Persona: Yasmine, 29, employee in Blida.

1. **Mobile:** asks how to get an S12. Assistant lists steps and documents with the official source.
2. **Mobile:** uploads the form and her ID card. Form comes back filled, each field showing where it came from. She checks and downloads it.
3. **Mobile:** dismissed without notice after six years. Assistant cites the labor relations law (Law 90-11), asks four qualifying questions, says this needs a lawyer.
4. **Mobile:** shows three labor lawyers in her wilaya. She picks one and consents to share her brief.
5. **Web:** lawyer opens the brief (facts, timeline, documents, cited articles) and accepts the case.
6. **Web:** one click drafts a first mise en demeure from the brief; lawyer edits and sends it.

- **Bonus screen:** a question about buying an apartment routes to a notary, with the notary brief and its document checklist.
- **Planned failure moment:** an out-of-scope question on stage; the assistant refuses cleanly.

## Workstreams

| Workstream | Owns |
|---|---|
| Corpus and AI | Collect and clean sources, retrieval, router, citations, refusals, brief generation |
| Mobile app | Chat, form filling flow, professional search, consent screen |
| Web app | Brief inbox, case view, drafting screen |
| Pitch and demo | Slides, demo script, fictional profiles, sample form, rehearsal |

## Business model (for feature gating)

| Plan | For | Includes | Price |
|---|---|---|---|
| Free | People seeking help | 15 messages, procedures, laws, find a professional | Free |
| Premium | People seeking help | More messages, more contract reviews and form fills, document wallet | Monthly, TBD |
| Pro | Lawyers and notaries | Brief inbox, all AI assistants, workflow tools | Monthly, TBD |

Option under discussion: a fee per accepted client request. Must check profession rules on advertising and paid referrals first. Keep pricing and limits configurable, not hard-coded.

## Roadmap

- **v1** (hackathon / MVP): mobile assistant, form filling, matching and handoff; lawyers and notaries on web.
- **v2:** bailiffs and other legal professions, Darja voice input, ratings and reviews.
- **v3:** companies: recurring procedures, alerts when a new Journal officiel issue affects them, team accounts.

## Open decisions (do not assume; ask or keep configurable)

1. ~~Product name~~: decided, **Tajma𝟯t** (see top of file).
2. Free limit: 15 messages per day or per month?
3. Which features stay free (form filling, contract review)?
4. Premium and Pro prices; per-client fee or not?
5. Darja timing (launch is Arabic + French).
6. How professionals are verified.
7. Which two or three domains go in the demo corpus.

## Key risks

- **Wrong guidance:** sourced or silent, confidence levels, clean refusals.
- **Profession rules:** check advertising and referral rules before charging per client.
- **Sensitive data:** consent, deletion by default, Law 18-07.
- **Laws change:** every source dated; track new Journal officiel issues.
- **Overlap with Qyst:** win on procedures, forms and the handoff.

## References

- Journal officiel of Algeria: https://www.joradp.dz
- Qyst (cited Q&A on Algerian law, inspiration for trust UX): https://qyst.org/fr
- Eyas (Saudi lawyer marketplace, inspiration for matching): https://eyasapp.com/
- Moustachari DZ: https://techindex.law.stanford.edu/companies/moustachari-dz
- Legal Doctrine: https://www.legaltechnologyhub.com/vendors/legal-doctrine/
- Ministry of Justice online platform for lawyers (Feb. 2026): https://www.wearetech.africa/en/fils-uk/news/tech/algeria-launches-online-system-for-lawyers-to-access-certified-court-decisions
