# Tajmaât · mobile app (تاجماعت)

The citizen mobile app of Tajmaât, in Arabic (default) and French. It runs entirely on fake data stored in JSON files, so it works with no server and no AI.

## Run

```bash
npm install
npm run dev        # open the address it prints, e.g. http://localhost:5173
```

On a laptop the app shows in a phone-sized frame (good for the projector). On a real phone it fills the screen: open the dev address printed with `--host` (`npm run dev -- --host`) from a phone on the same Wi-Fi.

`npm run build` makes a static `dist/` folder you can host anywhere.

## How the data flows

```
screens (src/Screens.jsx)  →  src/api.js  →  today: public/mock/*.json
                                          →  later: your real API (/api/...)
```

Screens never read JSON or call the network themselves. They only call functions in `src/api.js`.

| Function in `src/api.js` | Mock file today | Real endpoint later |
| --- | --- | --- |
| `getUser()` | `user.json` | `GET /api/me` |
| `ask(message, lang)` | `assistant.json` (keyword match) | `POST /api/ask` |
| `getQuestions(topic, lang)` | `questions.json` | `GET /api/questions` |
| `getProfessionals(kind)` | `professionals.json` | `GET /api/professionals` |
| `extractIdFields()` | `form-s12.json` | `POST /api/extract-id` |
| `makeBrief(topic, answers, lang)` | `brief.json` (template) | `POST /api/brief` |
| `shareCase({...})` | built in the browser | `POST /api/cases` |
| `getCase(case)` | `case.json` (status moves with time) | `GET /api/cases/:id` |
| `withdrawCase(case)` | built in the browser | `POST /api/cases/:id/withdraw` |

## Plugging in the real API

1. Build each endpoint so it returns the **same JSON shape** as its mock file (open the file to see the shape).
2. In `src/api.js`, set `USE_MOCK = false` and `API_BASE` to your server.
3. During development, add a proxy in `vite.config.js`: `server: { proxy: { '/api': 'http://localhost:3001' } }`.

You can also switch one function at a time: each function has its real call written next to the mock one.

`answerFor(intent, lang)` only works with the mock: it lets answers already on screen change language when the user switches. Real AI answers stay in the language they were written in.

The professionals' `gender` field (`f` or `m`) picks the correct Arabic and French wording ("اطّلع / اطّلعت", "Vérifié / Vérifiée"). Keep it in the real API.

## Where to change things

| To change | Edit |
| --- | --- |
| Assistant answers, sources, keywords | `public/mock/assistant.json` |
| Lawyers and notaries | `public/mock/professionals.json` |
| Dismissal questions | `public/mock/questions.json` |
| S12 form fields | `public/mock/form-s12.json` |
| Brief text | `public/mock/brief.json` |
| How fast the case is read and accepted | `public/mock/case.json` |
| Buttons, titles, labels (FR and AR) | `src/i18n.js` |
| Colors and layout | `src/styles.css` |

## Before the demo

- All people, the ID card and the lawyer profiles are fictional. Keep them that way.
- Sources with `"verified": false` in `assistant.json` are summaries: replace them with the exact Journal officiel text and link.
- The PDF download is simulated.
