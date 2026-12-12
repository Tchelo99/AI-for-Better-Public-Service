// ─────────────────────────────────────────────────────────────────────────────
// API LAYER (placeholder)
//
// Every screen gets its data ONLY through the functions in this file.
// Today each function reads a JSON file in public/mock/.
// Later, replace the body of each function with the real call shown in its
// "REAL API" comment. The screens do not need to change, as long as the real
// endpoint returns the same shape as the JSON file.
// ─────────────────────────────────────────────────────────────────────────────

const USE_MOCK = true; // set to false once the real API is ready
const API_BASE = '/api'; // real API base URL (used when USE_MOCK is false)
const MOCK_BASE = './mock/'; // folder of the fake JSON data
const MOCK_DELAY = 500; // ms, to feel like a network call

const cache = {};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Reads one mock JSON file (cached after the first read).
async function mock(name) {
  if (!cache[name]) {
    const r = await fetch(MOCK_BASE + name + '.json');
    if (!r.ok) throw new Error(`Mock file ${name}.json not found`);
    cache[name] = await r.json();
  }
  return cache[name];
}

// Calls the real API (not used while USE_MOCK is true).
async function http(path, { method = 'GET', body } = {}) {
  const r = await fetch(API_BASE + path, {
    method,
    headers: { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  if (!r.ok) throw new Error(`API ${method} ${path} failed: ${r.status}`);
  return r.json();
}

// Loads every mock file once at start, so answers can be re-shown in another language instantly.
export async function preload() {
  if (!USE_MOCK) return;
  await Promise.all(['user', 'assistant', 'questions', 'professionals', 'form-s12', 'brief', 'case'].map(mock));
}

/** The signed-in user. Returns user.json.
 *  REAL API: GET /api/me */
export async function getUser() {
  if (!USE_MOCK) return http('/me');
  return mock('user');
}

/** Ask the assistant. Returns { type, tag, summary, steps, documents, confidence, sources, next } or { type: 'refusal' | 'no_source', text }.
 *  REAL API: POST /api/ask { message, lang } */
export async function ask(message, lang) {
  if (!USE_MOCK) return http('/ask', { method: 'POST', body: { message, lang } });
  const db = await mock('assistant');
  await wait(MOCK_DELAY + 300);
  const text = message.toLowerCase();
  const hit = db.intents.find((i) => i.keywords.some((k) => matches(text, k)));
  const intent = hit ? hit.id : 'no_source';
  return { intent, ...db.answers[lang][intent] };
}

// Latin keywords must start a word ("naissance" does not match "connaissance").
// Arabic keywords are matched as written, since Arabic attaches prefixes such as ال or ب to words.
function matches(text, kw) {
  if (/[\u0600-\u06FF]/.test(kw)) return text.includes(kw);
  const esc = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp('(^|[^\\p{L}\\p{N}])' + esc, 'u').test(text);
}

/** Same answer in another language (mock only; with the real API the answer stays as received). */
export function answerFor(intent, lang) {
  return cache.assistant?.answers[lang]?.[intent] || null;
}

/** Qualifying questions for a case type. Returns [{ text, options[] }].
 *  REAL API: GET /api/questions?topic=labor&lang= */
export async function getQuestions(topic, lang) {
  if (!USE_MOCK) return http(`/questions?topic=${topic}&lang=${lang}`);
  return (await mock('questions'))[topic][lang];
}

/** Verified professionals. kind = 'lawyer' | 'notary'. Returns professionals.json[kind].
 *  REAL API: GET /api/professionals?kind=&wilaya=&specialty= */
export async function getProfessionals(kind) {
  if (!USE_MOCK) return http(`/professionals?kind=${kind}`);
  return (await mock('professionals'))[kind];
}

/** Fields read from the user's ID card for the S12 form. Returns { fields, prechecked }.
 *  REAL API: POST /api/extract-id { image } (vision model) */
export async function extractIdFields() {
  if (!USE_MOCK) return http('/extract-id', { method: 'POST', body: {} });
  await wait(MOCK_DELAY);
  return mock('form-s12');
}

/** Build the case brief from the answers ({0: index, 1: index, …}).
 *  REAL API: POST /api/brief { topic, answers, lang } */
export async function makeBrief(topic, answers, lang) {
  if (!USE_MOCK) return http('/brief', { method: 'POST', body: { topic, answers, lang } });
  const [tpl, qs] = await Promise.all([mock('brief'), getQuestions(topic, lang)]);
  await wait(MOCK_DELAY);
  const t = tpl[topic][lang];
  const fill = (s) => s.replace(/\{a(\d)\}/g, (_, i) => qs[i]?.options[answers[i]] ?? '…');
  return { ...t, facts: t.facts.map(fill) };
}

/** Share the brief with the chosen professional (after consent). Returns the new case.
 *  REAL API: POST /api/cases { proId, topic, answers, share } */
export async function shareCase({ proId, topic, answers, share }) {
  if (!USE_MOCK) return http('/cases', { method: 'POST', body: { proId, topic, answers, share } });
  await wait(MOCK_DELAY);
  return { id: 'demo-' + Date.now(), proId, topic, answers, share, status: 'shared', sharedAt: Date.now(), messages: [] };
}

/** Current state of a case. Returns the case with status ('shared' | 'read' | 'accepted' | 'withdrawn'), times and messages.
 *  REAL API: GET /api/cases/:id
 *  The mock moves the status forward with time, using case.json. */
export async function getCase(c) {
  if (!USE_MOCK) return http('/cases/' + c.id);
  if (c.status === 'withdrawn') return c;
  const db = await mock('case');
  const secs = (Date.now() - c.sharedAt) / 1000;
  const times = { ...c.times };
  let status = 'shared';
  for (const p of db.progress) {
    if (secs >= p.afterSeconds) {
      status = p.status;
      if (!times[p.status]) times[p.status] = c.sharedAt + p.afterSeconds * 1000;
    }
  }
  const msg = secs >= db.lawyerMessage.afterSeconds
    ? [{ text: db.lawyerMessage.text, at: c.sharedAt + db.lawyerMessage.afterSeconds * 1000 }]
    : [];
  return { ...c, status, times, messages: msg };
}

/** Withdraw consent: the professional no longer sees the brief.
 *  REAL API: POST /api/cases/:id/withdraw */
export async function withdrawCase(c) {
  if (!USE_MOCK) return http(`/cases/${c.id}/withdraw`, { method: 'POST' });
  return { ...c, status: 'withdrawn' };
}
