# Tajmaât · mobile app, Expo / React Native (تاجماعت)

Native version (iOS, Android, and web) of the citizen app in `../tajmaat-mobile`. It has the same screens, flow, texts and fake data. It runs entirely on fake data bundled with the app, so it needs no server and no AI.

## Run

```bash
npm install
npx expo start          # scan the QR code with Expo Go (Android) or the Camera app (iOS)
npx expo start --web    # in a browser: shows the app in a phone frame, good for the projector
```

The app runs in **Expo Go** (no development build needed): it only uses `react-native-svg`, `react-native-safe-area-context` and `expo-font`.

## Demo flow (same as the web app)

1. **Home**: AR by default, `FR` / `ع` button switches language and direction live.
2. **Assistant**: "How do I get an S12?" → steps, documents, official source, confidence level.
3. **S12 form**: each field shows where it came from (ID card or typed by you); every field must be checked before download.
4. **Dismissal**: answer cited from Law 90-11, then 4 qualifying questions, then "your situation is serious".
5. **Professionals**: 3 fictional labor lawyers in Blida (notaries tab too).
6. **Brief + consent**: nothing is shared until the consent box is ticked.
7. **Case**: status moves shared → read → accepted, then the lawyer's message arrives. Consent can be withdrawn.
8. **Out of scope**: "How do I create a company in Morocco?" → clean refusal.

## Files

| Path | What |
| --- | --- |
| `App.js` | App state and flow (port of `tajmaat-mobile/src/App.jsx`) |
| `src/screens/*.js` | Home, Assistant, Form, Pros, Consent, Dossier, plus `common.js` (header, tabs, source card) |
| `src/api.js` | API layer: same functions and same mock/real switch as the web app |
| `src/mock/*.json` | Fake data (copied from `tajmaat-mobile/public/mock/`) |
| `src/i18n.js` | Interface text, FR and AR (copied unchanged from the web app) |
| `src/ui.js` | Design tokens, fonts, RTL helpers, buttons, chips, checkboxes |
| `src/icons.js` | The design's line icons (react-native-svg) |

Keep `src/i18n.js` and `src/mock/` in step with the web app when either changes.

## Arabic / RTL

The language switches without restarting the app, so the layout is mirrored by the app itself (`useDir()` in `src/ui.js`), not by `I18nManager.forceRTL` (which needs a reload). `index.js` turns off the phone's own RTL mirroring for the same reason.

## Plugging in the real API

Same as the web app: each endpoint must return the same JSON shape as its mock file. In `src/api.js` set `USE_MOCK = false`, and set `EXPO_PUBLIC_API_BASE` to your server (e.g. `http://192.168.1.20:3001/api`). On a phone, `localhost` is the phone itself.

## Before the demo

- All people, the ID card and the lawyer profiles are fictional. Keep them that way.
- Sources with `"verified": false` in `src/mock/assistant.json` must be replaced with the exact Journal officiel text and link.
- The PDF download is simulated.
