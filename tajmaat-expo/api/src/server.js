// Tajmaât API. Start: npm run dev (from the api/ folder).
import './env.js';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { db, langOf } from './data.js';
import * as ai from './ai.js';
import * as cases from './cases.js';
import { totalCost } from './openrouter.js';

export function createApp() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  // CORS: the native app does not need it, Expo web and browser tests do.
  app.use((req, res, next) => {
    res.set({ 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS' });
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    next();
  });
  if (process.env.NODE_ENV !== 'test') {
    app.use((req, res, next) => { console.log(new Date().toLocaleTimeString(), req.method, req.originalUrl); next(); });
  }

  const route = (fn) => async (req, res) => {
    try {
      res.json(await fn(req));
    } catch (e) {
      res.status(e.status || 500).json({ error: e.message });
    }
  };
  const bad = (msg) => Object.assign(new Error(msg), { status: 400 });

  // ── Health ────────────────────────────────────────────────────────────────
  app.get('/api/health', route(() => ({ ok: true, ...ai.aiInfo(), ai: ai.llmMode() === 'openrouter', costUSD: Number(totalCost().toFixed(5)) })));

  // ── Data ──────────────────────────────────────────────────────────────────
  app.get('/api/me', route(() => db().user));

  app.get('/api/professionals', route((req) => {
    const kind = req.query.kind || 'lawyer';
    const list = db().professionals[kind];
    if (!list) throw bad('kind must be lawyer or notary');
    return list;
  }));
  app.get('/api/professionals/:id', route((req) => {
    const p = [...db().professionals.lawyer, ...db().professionals.notary].find((x) => x.id === req.params.id);
    if (!p) throw Object.assign(new Error('Not found'), { status: 404 });
    return p;
  }));

  app.get('/api/questions', route((req) => {
    const topic = db().questions[req.query.topic || 'labor'];
    if (!topic) throw bad('Unknown topic');
    return topic[langOf(req.query.lang)];
  }));

  app.get('/api/corpus', route((req) => db().corpus.map((c) => ai.sourceFor(c.id, langOf(req.query.lang)))));

  // ── AI ────────────────────────────────────────────────────────────────────
  app.post('/api/ask', route(async (req) => {
    const { message, lang, history } = req.body || {};
    if (typeof message !== 'string') throw bad('message (string) is required');
    const out = await ai.ask({ message, lang, history: Array.isArray(history) ? history : [] });
    if (process.env.NODE_ENV !== 'test') console.log(`  → ${out.type} · ${out._from}${out.meta ? ` · ${out.meta.model} · $${(out.meta.cost || 0).toFixed(5)}` : ''}`);
    return out;
  }));

  app.post('/api/brief', route((req) => ai.brief(req.body || {})));

  // PLACEHOLDER: read the ID card photo (req.body.image, base64) with a vision model,
  // e.g. google/gemini-3.1-flash-lite, and return the same shape as forms.s12.
  app.post('/api/extract-id', route(() => db().forms.s12));

  // ── Cases ─────────────────────────────────────────────────────────────────
  app.get('/api/cases', route(() => cases.listCases()));
  app.post('/api/cases', route((req) => cases.createCase(req.body || {})));
  app.get('/api/cases/:id', route((req) => {
    const c = cases.getCase(req.params.id);
    if (!c) throw Object.assign(new Error('Not found'), { status: 404 });
    return c;
  }));
  app.post('/api/cases/:id/withdraw', route((req) => {
    const c = cases.withdrawCase(req.params.id);
    if (!c) throw Object.assign(new Error('Not found'), { status: 404 });
    return c;
  }));
  app.post('/api/reset', route(() => { cases.resetCases(); return { ok: true }; }));

  app.use('/api', (req, res) => res.status(404).json({ error: 'Unknown route ' + req.method + ' ' + req.originalUrl }));
  return app;
}

// Run directly: listen on every network interface so phones and emulators can reach it.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT) || 3001;
  createApp().listen(port, '0.0.0.0', () => {
    const lan = Object.values(os.networkInterfaces()).flat().filter((i) => i && i.family === 'IPv4' && !i.internal).map((i) => i.address);
    const info = ai.aiInfo();
    console.log(`\nTajmaât API is running`);
    console.log(`  this computer      http://localhost:${port}/api/health`);
    console.log(`  Android emulator   http://10.0.2.2:${port}`);
    for (const ip of lan) console.log(`  phone on Wi-Fi     http://${ip}:${port}`);
    console.log(info.mode === 'openrouter' ? `  AI: OpenRouter · ${info.model}` : '  AI: mock (demo answers). Add OPENROUTER_API_KEY to api/.env for the real model.');
  });
}
