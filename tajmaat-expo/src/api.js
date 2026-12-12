// ─────────────────────────────────────────────────────────────────────────────
// API LAYER
//
// Every screen gets its data ONLY through the functions in this file.
// Each function calls the API in ../api (Node server, OpenRouter AI). If the API
// is off or fails, it falls back to the demo data in ../api/data/mock-data.json,
// so the app always works on stage.
//
// JavaScript port of api/client/tajmaat-api.ts (same functions, same shapes).
//
// The OpenRouter key lives ONLY in api/.env. Never put it in the app: every
// EXPO_PUBLIC_* variable is bundled into the app and readable by anyone.
//
// Settings (optional, in a .env at the app root, NOT in api/):
//   EXPO_PUBLIC_API_URL=http://192.168.1.20:3001   phone on Wi-Fi: your computer's address
//   EXPO_PUBLIC_USE_MOCK=true                      demo data only, never call the API
//   EXPO_PUBLIC_FALLBACK_TO_MOCK=false             show errors instead of falling back
// ─────────────────────────────────────────────────────────────────────────────
import { Platform } from 'react-native';

const db = require('../api/data/mock-data.json');

const USE_MOCK = process.env.EXPO_PUBLIC_USE_MOCK === 'true';
const FALLBACK_TO_MOCK = process.env.EXPO_PUBLIC_FALLBACK_TO_MOCK !== 'false';
const PORT = 3001;

/** Where the API is: EXPO_PUBLIC_API_URL if set, else 10.0.2.2 on the Android emulator, localhost elsewhere. */
export function apiBaseUrl() {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv) return fromEnv.replace(/\/$/, '');
  return Platform.OS === 'android' ? `http://10.0.2.2:${PORT}` : `http://localhost:${PORT}`;
}

// ── Plumbing ─────────────────────────────────────────────────────────────────
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function http(path, { method = 'GET', body, timeout = 15000 } = {}) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeout);
  try {
    const r = await fetch(apiBaseUrl() + '/api' + path, {
      method,
      signal: ctl.signal,
      headers: { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    if (!r.ok) throw new Error(`API ${method} ${path} → ${r.status}`);
    return await r.json();
  } finally {
    clearTimeout(timer);
  }
}

// Calls the API; on failure, uses the demo data (unless FALLBACK_TO_MOCK is false).
async function real(callApi, useMock) {
  if (USE_MOCK) return useMock();
  try {
    return await callApi();
  } catch (e) {
    if (!FALLBACK_TO_MOCK) throw e;
    console.warn('[API] unavailable, demo data used:', e.message);
    return useMock();
  }
}

function sourceFor(id, lang) {
  const c = db.corpus.find((x) => x.id === id);
  return c ? { id, title: c.title[lang], ref: c.ref[lang], date: c.date, dateKind: c.dateKind, url: c.url, verified: c.verified } : null;
}

// Latin keywords must start a word ("naissance" does not match "connaissance").
// Arabic keywords are matched as written, since Arabic attaches prefixes such as ال or ب to words.
function matches(text, kw) {
  if (/[؀-ۿ]/.test(kw)) return text.includes(kw);
  const esc = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp('(^|[^\\p{L}\\p{N}])' + esc, 'u').test(text);
}

function demoFor(intent, lang) {
  const { source_ids = [], ...a } = db.demoAnswers.answers[lang][intent];
  return { intent, ...a, sources: source_ids.map((id) => sourceFor(id, lang)).filter(Boolean), _from: 'demo' };
}

function demoAnswer(message, lang) {
  const text = message.toLowerCase();
  const hit = db.demoAnswers.intents.find((i) => i.keywords.some((k) => matches(text, k)));
  return demoFor(hit ? hit.id : 'no_source', lang);
}

/** The same demo answer in another language, when the user switches language. AI answers stay as written. */
export function demoAnswerIn(answer, lang) {
  if (!answer || answer._from !== 'demo' || !answer.intent) return answer;
  return demoFor(answer.intent, lang);
}

// ── API ──────────────────────────────────────────────────────────────────────
/** Is the API up, and is the real AI on? Returns { ok, ai, mode, model }.
 *  GET /api/health */
export async function health() {
  if (USE_MOCK) return { ok: false, ai: false };
  try { return await http('/health', { timeout: 3000 }); } catch { return { ok: false, ai: false }; }
}

/** The signed-in user ({ name, fullName, wilaya } as { ar, fr }, messagesLeft, messagesTotal).
 *  GET /api/me */
export const getUser = () => real(() => http('/me'), () => db.user);

/** Ask the assistant. history = last exchanges [{ role: 'me' | 'bot', text }] so follow-ups keep context.
 *  Returns { type, tag, summary, steps, documents, tips, warning, confidence, sources, next, followups, _from }
 *  or { type: 'refusal' | 'no_source', text }.
 *  POST /api/ask { message, lang, history } */
export const ask = (message, lang, history = []) =>
  real(
    () => http('/ask', { method: 'POST', body: { message, lang, history: history.slice(-6) }, timeout: 35000 }),
    async () => { await wait(700); return demoAnswer(message, lang); }
  );

/** Qualifying questions for a case type. Returns [{ text, options[] }].
 *  GET /api/questions?topic=&lang= */
export const getQuestions = (topic, lang) =>
  real(() => http(`/questions?topic=${topic}&lang=${lang}`), () => db.questions[topic][lang]);

/** Verified professionals. kind = 'lawyer' | 'notary'.
 *  GET /api/professionals?kind= */
export const getProfessionals = (kind) =>
  real(() => http(`/professionals?kind=${kind}`), () => db.professionals[kind]);

/** Fields read from the user's ID card for the S12 form. Returns { fields, prechecked }.
 *  POST /api/extract-id { image } (placeholder on the server for now: returns the demo form) */
export const extractIdFields = (imageBase64) =>
  real(
    () => http('/extract-id', { method: 'POST', body: { image: imageBase64 }, timeout: 35000 }),
    async () => { await wait(500); return db.forms.s12; }
  );

/** Build the case brief from the answers ({ questionIndex: optionIndex }) and the chat.
 *  POST /api/brief { topic, answers, lang, history } */
export const makeBrief = (topic, answers, lang, history = []) =>
  real(
    () => http('/brief', { method: 'POST', body: { topic, answers, lang, history: history.slice(-6) }, timeout: 35000 }),
    () => {
      const tpl = db.briefTemplates[topic][lang];
      const qs = db.questions[topic][lang];
      const fill = (s) => s.replace(/\{a(\d)\}/g, (_, i) => qs[Number(i)]?.options[answers[Number(i)]] ?? '…');
      return { ...tpl, facts: tpl.facts.map(fill), _from: 'demo' };
    }
  );

/** Share the brief with the chosen professional (after consent). Returns the new case.
 *  POST /api/cases { proId, topic, answers, share, brief } */
export const shareCase = (input) =>
  real(
    () => http('/cases', { method: 'POST', body: input }),
    () => { const now = Date.now(); return { id: 'demo-' + now, ...input, status: 'shared', sharedAt: now, times: { shared: now }, messages: [] }; }
  );

/** Current state of a case: status ('shared' | 'read' | 'accepted' | 'withdrawn'), times, messages.
 *  GET /api/cases/:id. A demo case (offline) moves forward with time, using caseProgress. */
export async function getCase(c) {
  if (!c.id.startsWith('demo-')) return real(() => http('/cases/' + c.id), () => c);
  if (c.status === 'withdrawn') return c;
  const { progress, lawyerMessage } = db.caseProgress;
  const secs = (Date.now() - c.sharedAt) / 1000;
  const times = { ...c.times };
  let status = 'shared';
  for (const p of progress) {
    if (secs >= p.afterSeconds) {
      status = p.status;
      if (!times[p.status]) times[p.status] = c.sharedAt + p.afterSeconds * 1000;
    }
  }
  const messages = secs >= lawyerMessage.afterSeconds
    ? [{ from: 'pro', text: lawyerMessage.text, at: c.sharedAt + lawyerMessage.afterSeconds * 1000 }]
    : [];
  return { ...c, status, times, messages };
}

/** Withdraw consent: the professional no longer sees the brief.
 *  POST /api/cases/:id/withdraw */
export async function withdrawCase(c) {
  if (c.id.startsWith('demo-')) return { ...c, status: 'withdrawn' };
  return real(() => http(`/cases/${c.id}/withdraw`, { method: 'POST', body: {} }), () => ({ ...c, status: 'withdrawn' }));
}
