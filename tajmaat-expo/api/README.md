# Tajmaât API

The backend of the Tajmaât Expo app: the AI assistant (OpenRouter), the lawyer brief, professionals, questions and cases. All demo data is in one file, `data/mock-data.json`.

## Run

```bash
cd api
npm install
cp .env.example .env        # Windows: copy .env.example .env  → paste your OpenRouter key
npm run dev                 # http://localhost:3001/api/health
```

Without a key (or with `LLM_MODE=mock`) the API answers with the demo answers: no cost, same shapes.

When it starts, it prints the addresses to use: `localhost` on this computer, `10.0.2.2` from the Android emulator, and your Wi-Fi address from a phone.

## Test

| Command | What it checks | Needs |
| --- | --- | --- |
| `npm test` | 14 automated tests of every route, plus the real-model path against a fake OpenRouter (parsing, invented sources removed, fallback) | nothing |
| `npm run test:flow` | The whole demo story, step by step, like the app (`--lang fr`, `--url http://…`) | API running |
| `npm run test:llm` | 42 questions graded against expected answers; Markdown report in `tests/reports/` (`--group S12`, `--url …`) | API running; a key for real AI grading |

`test:llm` groups: S12, Dismissal, Property, Out of scope, Not in corpus, Follow-up (with history), Safety (prompt injection, invented articles), Language (answer in the app's language even if asked in the other one). Add your own cases to `tests/examples.json`.

## Routes

| Route | Body / query | Returns |
| --- | --- | --- |
| `GET /api/health` | | `{ ok, ai, mode, model, costUSD }` |
| `GET /api/me` | | user (`name`, `wilaya`… as `{ ar, fr }`) |
| `GET /api/professionals` | `?kind=lawyer\|notary` | list (with `gender` for wording) |
| `GET /api/professionals/:id` | | one professional |
| `GET /api/questions` | `?topic=labor&lang=ar` | `[{ text, options[] }]` |
| `GET /api/corpus` | `?lang=ar` | official sources the AI may cite |
| `POST /api/ask` | `{ message, lang, history }` | answer: `type, tag, summary, steps, documents, tips, warning, confidence, sources, next, followups, _from` |
| `POST /api/brief` | `{ topic, answers, lang, history }` | `{ title, facts, parties, wants, articles, open_questions }` |
| `POST /api/extract-id` | `{ image }` | S12 form fields (placeholder: returns the demo form) |
| `POST /api/cases` | `{ proId, topic, answers, share, brief }` | new case (`status: shared`) |
| `GET /api/cases/:id` | | case; moves to `read` (4 s), `accepted` (8 s), lawyer message (10 s) |
| `POST /api/cases/:id/withdraw` | | case with `status: withdrawn` |
| `POST /api/reset` | | clears cases (for rehearsals) |

`answers` = `{ questionIndex: optionIndex }`. `lang` = `ar` (default) or `fr`.

## The AI

- One call to a cheap model per question: `deepseek/deepseek-v4.1-flash` by default, `google/gemini-3.1-flash-lite` as an automatic backup. Change them in `.env`.
- The model only sees the texts of `corpus` in `mock-data.json` and must cite them by id. The server removes any source that does not exist, and an answer with no valid source becomes `no_source` ("sourced or silent").
- In the brief, parties and articles are written by the server, never by the model.
- If the model fails twice, the demo answer is returned (`_from: "demo"`, `fallbackReason`), so the app never breaks.
- `ALLOW_GENERAL=true` lets it answer Algerian questions the corpus does not cover, marked "no official source". Default `false`.

**To make the AI know more:** add entries to `corpus` in `data/mock-data.json` (id, domain, title and ref in `ar` and `fr`, date, url, text, verified). No code change; the API rereads the file on each request.

## The app side

`client/tajmaat-api.ts` is the typed client for the Expo app: same functions as the routes, base-URL detection (emulator, phone on Wi-Fi), timeouts and automatic fallback to `mock-data.json`. The `tajmaat-api-integrator` agent copies it into the app.

## Before the demo

- Replace corpus texts marked `"verified": false` with the exact official wording and link (joradp.dz).
- All people, the ID card and the professionals are fictional.
- `POST /api/extract-id` is a placeholder: reading the ID photo with a vision model is the next step.
