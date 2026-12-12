// ─────────────────────────────────────────────────────────────────────────────
// Tajmaât API client for the Expo app.
//
// Copy this file into the app (e.g. services/tajmaat-api.ts). Screens call ONLY
// these functions. Each one calls the Tajmaât API (the api/ folder) and, if the
// API is off or fails, falls back to the bundled demo data, so the app always
// works on stage.
//
// The OpenRouter key lives ONLY in api/.env. Never put it in the app: every
// EXPO_PUBLIC_* variable is readable by anyone who has the app.
// ─────────────────────────────────────────────────────────────────────────────
import Constants from 'expo-constants';
import { Platform } from 'react-native';
// Adjust this path to where api/ sits relative to this file.
import mockData from '../api/data/mock-data.json';

// ── Types (same shapes as the API) ───────────────────────────────────────────
export type Lang = 'ar' | 'fr';
export type L10n<T = string> = Record<Lang, T>;
export type Kind = 'lawyer' | 'notary';
export type Confidence = 'high' | 'medium' | 'low';
export type AnswerType = 'procedure' | 'law' | 'refusal' | 'no_source' | 'general';
export type NextStep = 'fill_form' | 'questions' | null;

export interface User { id: string; name: L10n; fullName: L10n; wilaya: L10n; messagesLeft: number; messagesTotal: number; plan: string }
export interface Professional {
  id: string; gender: 'f' | 'm'; initials: L10n; name: L10n; verified: L10n; tags: L10n<string[]>;
  years: L10n; place: L10n; reply: L10n; why: L10n;
}
export interface Question { text: string; options: string[] }
export interface Source { id: string; title: string; ref: string; date: string; dateKind?: 'seen'; url: string; verified: boolean }
export interface Answer {
  type: AnswerType;
  intent?: string;
  tag?: string;
  summary?: string;
  text?: string; // refusal / no_source message
  steps?: string[];
  documents?: string[];
  tips?: string[];
  warning?: string | null;
  confidence?: Confidence;
  sources?: Source[];
  next?: NextStep;
  followups?: string[];
  _from: 'ai' | 'demo'; // where the answer came from (show a small "AI" badge when 'ai')
  fallbackReason?: string;
  meta?: { model: string; cost: number };
}
export interface HistoryItem { role: 'me' | 'bot'; text: string }
export interface FormField { key: string; source: 'id' | 'user'; mono: boolean; label: L10n; value: L10n }
export interface IdForm { fields: FormField[]; prechecked: string[] }
export interface Brief { title: string; facts: string[]; parties: string; wants: string; articles: string; open_questions: string[]; _from?: 'ai' | 'demo' }
export type Answers = Record<number, number>; // question index → option index
export type CaseStatus = 'shared' | 'read' | 'accepted' | 'withdrawn';
export interface Case {
  id: string; proId: string; topic: string; answers: Answers; share: { docs?: boolean; phone?: boolean };
  status: CaseStatus; sharedAt: number; times: Partial<Record<CaseStatus, number>>;
  messages: { from?: 'pro'; text: L10n; at: number }[];
}
export interface Health { ok: boolean; ai: boolean; mode?: 'openrouter' | 'mock'; model?: string | null }

// ── Settings ─────────────────────────────────────────────────────────────────
const USE_MOCK = process.env.EXPO_PUBLIC_USE_MOCK === 'true'; // true = demo data only, never call the API
const FALLBACK_TO_MOCK = process.env.EXPO_PUBLIC_FALLBACK_TO_MOCK !== 'false'; // false = show errors instead
const PORT = 3001;

/** Where the API is:
 *  1. EXPO_PUBLIC_API_URL if set (e.g. http://192.168.1.20:3001),
 *  2. else the computer running `npx expo start` (works for Expo Go on a phone and on most emulators),
 *  3. else 10.0.2.2 on the Android emulator, localhost elsewhere. */
export function apiBaseUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv) return fromEnv.replace(/\/$/, '');
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  if (host && host !== 'localhost' && host !== '127.0.0.1') return `http://${host}:${PORT}`;
  return Platform.OS === 'android' ? `http://10.0.2.2:${PORT}` : `http://localhost:${PORT}`;
}

// ── Plumbing ─────────────────────────────────────────────────────────────────
const db = mockData as unknown as {
  user: User; professionals: Record<Kind, Professional[]>; questions: Record<string, L10n<Question[]>>;
  forms: { s12: IdForm }; briefTemplates: Record<string, L10n<Omit<Brief, '_from'>>>;
  caseProgress: { progress: { status: CaseStatus; afterSeconds: number }[]; lawyerMessage: { afterSeconds: number; text: L10n } };
  corpus: { id: string; verified: boolean; url: string; date: string; dateKind?: 'seen'; title: L10n; ref: L10n }[];
  demoAnswers: { intents: { id: string; keywords: string[] }[]; answers: L10n<Record<string, Omit<Answer, '_from' | 'sources'> & { source_ids?: string[] }>> };
};
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function http<T>(path: string, init: { method?: 'GET' | 'POST'; body?: unknown; timeout?: number } = {}): Promise<T> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), init.timeout ?? 15000);
  try {
    const r = await fetch(apiBaseUrl() + '/api' + path, {
      method: init.method ?? 'GET',
      signal: ctl.signal,
      headers: { 'content-type': 'application/json' },
      body: init.body === undefined ? undefined : JSON.stringify(init.body)
    });
    if (!r.ok) throw new Error(`API ${init.method ?? 'GET'} ${path} → ${r.status}`);
    return (await r.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

async function real<T>(callApi: () => Promise<T>, useMock: () => T | Promise<T>): Promise<T> {
  if (USE_MOCK) return useMock();
  try {
    return await callApi();
  } catch (e) {
    if (!FALLBACK_TO_MOCK) throw e;
    console.warn('[Tajmaât] API unavailable, demo data used:', (e as Error).message);
    return useMock();
  }
}

function sourceFor(id: string, lang: Lang): Source | null {
  const c = db.corpus.find((x) => x.id === id);
  return c ? { id, title: c.title[lang], ref: c.ref[lang], date: c.date, dateKind: c.dateKind, url: c.url, verified: c.verified } : null;
}

// Latin keywords must start a word ("naissance" ≠ "connaissance"); Arabic keywords match as written.
function matches(text: string, kw: string): boolean {
  if (/[؀-ۿ]/.test(kw)) return text.includes(kw);
  const esc = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp('(^|[^\\p{L}\\p{N}])' + esc, 'u').test(text);
}

function demoAnswer(message: string, lang: Lang): Answer {
  const t = message.toLowerCase();
  const hit = db.demoAnswers.intents.find((i) => i.keywords.some((k) => matches(t, k)));
  const intent = hit ? hit.id : 'no_source';
  const { source_ids = [], ...answer } = db.demoAnswers.answers[lang][intent];
  return { intent, ...answer, sources: source_ids.map((id) => sourceFor(id, lang)).filter((s): s is Source => !!s), _from: 'demo' };
}

/** The same demo answer in another language, when the user switches language (AI answers stay as written). */
export function demoAnswerIn(answer: Answer, lang: Lang): Answer {
  if (answer._from !== 'demo' || !answer.intent) return answer;
  const { source_ids = [], ...a } = db.demoAnswers.answers[lang][answer.intent];
  return { intent: answer.intent, ...a, sources: source_ids.map((id) => sourceFor(id, lang)).filter((s): s is Source => !!s), _from: 'demo' };
}

// ── API ──────────────────────────────────────────────────────────────────────
/** Is the API up, and is the real AI on? GET /api/health */
export async function health(): Promise<Health> {
  if (USE_MOCK) return { ok: false, ai: false };
  try { return await http<Health>('/health', { timeout: 3000 }); } catch { return { ok: false, ai: false }; }
}

/** GET /api/me */
export const getUser = () => real(() => http<User>('/me'), () => db.user);

/** Ask the assistant. POST /api/ask. Send the last exchanges as history so follow-ups keep context. */
export const ask = (message: string, lang: Lang, history: HistoryItem[] = []) =>
  real(
    () => http<Answer>('/ask', { method: 'POST', body: { message, lang, history: history.slice(-6) }, timeout: 35000 }),
    async () => { await wait(700); return demoAnswer(message, lang); }
  );

/** Qualifying questions for a case type. GET /api/questions */
export const getQuestions = (topic: string, lang: Lang) =>
  real(() => http<Question[]>(`/questions?topic=${topic}&lang=${lang}`), () => db.questions[topic][lang]);

/** Verified professionals. GET /api/professionals?kind= */
export const getProfessionals = (kind: Kind) =>
  real(() => http<Professional[]>(`/professionals?kind=${kind}`), () => db.professionals[kind]);

/** Fields read from the ID card. POST /api/extract-id { image } (image = base64, optional for now) */
export const extractIdFields = (imageBase64?: string) =>
  real(() => http<IdForm>('/extract-id', { method: 'POST', body: { image: imageBase64 }, timeout: 35000 }), async () => { await wait(500); return db.forms.s12; });

/** The case brief from the answers and the chat. POST /api/brief */
export const makeBrief = (topic: string, answers: Answers, lang: Lang, history: HistoryItem[] = []) =>
  real(
    () => http<Brief>('/brief', { method: 'POST', body: { topic, answers, lang, history: history.slice(-6) }, timeout: 35000 }),
    () => {
      const tpl = db.briefTemplates[topic][lang];
      const qs = db.questions[topic][lang];
      const fill = (s: string) => s.replace(/\{a(\d)\}/g, (_, i) => qs[Number(i)]?.options[answers[Number(i)]] ?? '…');
      return { ...tpl, facts: tpl.facts.map(fill), _from: 'demo' as const };
    }
  );

/** Share the brief with a professional, after consent. POST /api/cases */
export const shareCase = (input: { proId: string; topic: string; answers: Answers; share: Case['share']; brief?: Brief | null }) =>
  real(
    () => http<Case>('/cases', { method: 'POST', body: input }),
    (): Case => { const now = Date.now(); return { id: 'demo-' + now, ...input, status: 'shared', sharedAt: now, times: { shared: now }, messages: [] }; }
  );

/** Current state of a case. GET /api/cases/:id. Poll every ~1 s until accepted with a message, or withdrawn. */
export async function getCase(c: Case): Promise<Case> {
  if (!c.id.startsWith('demo-')) return real(() => http<Case>('/cases/' + c.id), () => c);
  if (c.status === 'withdrawn') return c;
  const { progress, lawyerMessage } = db.caseProgress;
  const secs = (Date.now() - c.sharedAt) / 1000;
  const times = { ...c.times };
  let status: CaseStatus = 'shared';
  for (const p of progress) if (secs >= p.afterSeconds) { status = p.status; times[p.status] ??= c.sharedAt + p.afterSeconds * 1000; }
  const messages = secs >= lawyerMessage.afterSeconds ? [{ from: 'pro' as const, text: lawyerMessage.text, at: c.sharedAt + lawyerMessage.afterSeconds * 1000 }] : [];
  return { ...c, status, times, messages };
}

/** Withdraw consent. POST /api/cases/:id/withdraw. Ignore any poll result that arrives after this. */
export async function withdrawCase(c: Case): Promise<Case> {
  if (c.id.startsWith('demo-')) return { ...c, status: 'withdrawn' };
  return real(() => http<Case>(`/cases/${c.id}/withdraw`, { method: 'POST', body: {} }), () => ({ ...c, status: 'withdrawn' }));
}
