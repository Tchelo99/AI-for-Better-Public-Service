# Tajmaât API kit: start here

This kit adds the AI API to your Expo app. It has two parts:

- `api/` — the finished API: OpenRouter AI, all demo data in `api/data/mock-data.json`, 42 test questions, automatic tests.
- `.claude/agents/tajmaat-api-integrator.md` — a Claude Code agent that runs the API, then connects every screen of your Expo app to it.

## 1. Put the kit in your Expo project

Unzip and copy `api/` and `.claude/` into the **root** of your Expo project (the folder that has `package.json` and `app.json`). If you already have a `.claude/` folder, just add the `agents/tajmaat-api-integrator.md` file inside it.

```
your-expo-app/
├── api/                 ← new
├── .claude/agents/      ← new
├── app/  (or src/, screens/…)
├── package.json
└── app.json
```

## 2. Add your OpenRouter key

```bash
cd api
copy .env.example .env      (Mac/Linux: cp .env.example .env)
```

Open `api/.env` and paste your key after `OPENROUTER_API_KEY=`. The key stays in `api/`, never in the app.

## 3. Run the agent

In the Expo project root, start Claude Code (`claude`) and type:

```
Use the tajmaat-api-integrator subagent to set up the API and integrate it into my Expo app.
```

You can also type `@agent-tajmaat-api-integrator` followed by your request.

The agent will: run the API tests, start the API, add `services/tajmaat-api.ts` to the app, connect each screen, check that the app still builds, and give you a report.

## 4. Run the app

Two terminals:

```bash
# terminal 1
cd api
npm run dev

# terminal 2 (project root)
npx expo start          # then press a for the Android emulator
```

## Useful checks

```bash
cd api
npm test                # 14 automatic tests, no key needed
npm run test:flow       # the whole demo story against the running API
npm run test:llm        # 42 questions graded; report in api/tests/reports/
```

If the API is off, the app keeps working on the demo data, so the demo can't break on stage.
