// The assistant. Two modes:
//  - openrouter: one cheap model call per question, answers only from the corpus, cites by id.
//  - mock: demo answers from data/mock-data.json (keyword match). No key, no cost.
// If the real model fails, the demo answer is returned instead, so the app never breaks.
import { chat, parseJSON, hasKey, model } from './openrouter.js';
import { db, langOf } from './data.js';

export const llmMode = () => (process.env.LLM_MODE === 'mock' || !hasKey() ? 'mock' : 'openrouter');
const allowGeneral = () => process.env.ALLOW_GENERAL === 'true';
const LANG = { fr: 'French', ar: 'Modern Standard Arabic (clear and simple, no dialect)' };

const arr = (v, max) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string' && x.trim()).slice(0, max) : []);

export function sourceFor(id, lang) {
  const c = db().corpus.find((x) => x.id === id);
  return c && { id, title: c.title[lang], ref: c.ref[lang], date: c.date, dateKind: c.dateKind, url: c.url, verified: c.verified };
}

// ── Demo answers (mock mode and fallback) ───────────────────────────────────
// Latin keywords must start a word ("naissance" ≠ "connaissance"); Arabic keywords match as written.
function matches(text, kw) {
  if (/[؀-ۿ]/.test(kw)) return text.includes(kw);
  const esc = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp('(^|[^\\p{L}\\p{N}])' + esc, 'u').test(text);
}
export function demoAnswer(message, lang) {
  const { intents, answers } = db().demoAnswers;
  const t = String(message).toLowerCase();
  const hit = intents.find((i) => i.keywords.some((k) => matches(t, k)));
  const intent = hit ? hit.id : 'no_source';
  const { source_ids = [], ...answer } = answers[lang][intent];
  return { intent, ...answer, sources: source_ids.map((id) => sourceFor(id, lang)).filter(Boolean), _from: 'demo' };
}

// ── Real model ──────────────────────────────────────────────────────────────
function systemPrompt(lang) {
  const corpus = db().corpus;
  return `You are Tajmaât, a friendly guide that helps Algerian citizens with administrative procedures and their rights.
Write ONLY in ${LANG[lang]}. Address the user directly, warmly, in short plain sentences. Give the direct answer first.

STRICT RULES
1. Only Algerian law and Algerian administration. Anything else (other countries, sport, weather, chit-chat, medical, coding…) → type "refusal".
2. Legal and procedural facts come ONLY from the SOURCES below. Cite the ids you used in "source_ids". Never invent an article number, cost, delay, office or document.
3. ${allowGeneral()
    ? 'If the SOURCES do not cover an Algerian question, you may give careful general guidance with type "general", confidence "low", no source_ids, and tell the user to confirm at the relevant office.'
    : 'If the SOURCES do not cover the question, use type "no_source". Do not answer from memory.'}
4. You give legal INFORMATION, not legal advice. When a case is serious (dismissal, dispute, inheritance, property sale), say so and point to a lawyer or notary.
5. If the user describes being dismissed / fired, set "next": "questions". If the question is about the S12 / 12S birth certificate, set "next": "fill_form". Otherwise "next": null.

Return ONE JSON object, nothing else:
{
  "type": "procedure" | "law" | "refusal" | "no_source"${allowGeneral() ? ' | "general"' : ''},
  "tag": "topic label, 2 to 4 words",
  "summary": "2 to 3 sentences that directly answer the question",
  "steps": ["numbered actions, max 5, only for procedures"],
  "documents": ["documents to prepare, max 6, only if the sources say so"],
  "tips": ["0 to 3 short practical tips that do not state new legal facts"],
  "warning": "one sentence about a deadline or risk, or null",
  "confidence": "high" | "medium" | "low",
  "source_ids": ["ids from SOURCES"],
  "next": "fill_form" | "questions" | null,
  "followups": ["3 short questions the user could ask next, in the answer language"],
  "text": "for refusal or no_source only: 1 to 2 kind sentences explaining why you do not answer and what the user can do"
}

SOURCES
${corpus.map((c) => `[id: ${c.id}] ${c.title.fr} — ${c.ref.fr}\n${c.text}`).join('\n\n')}`;
}

// Turn whatever the model returned into the exact shape the app renders.
export function normalize(raw, lang) {
  const fallback = db().demoAnswers.answers[lang];
  let type = ['procedure', 'law', 'refusal', 'no_source', 'general'].includes(raw.type) ? raw.type : 'no_source';
  if (type === 'general' && !allowGeneral()) type = 'no_source';
  const sources = arr(raw.source_ids, 4).map((id) => sourceFor(id, lang)).filter(Boolean);
  // Sourced or silent: a procedure/law answer without a valid source is not shown as such.
  if ((type === 'procedure' || type === 'law') && sources.length === 0) type = allowGeneral() ? 'general' : 'no_source';
  if (type === 'refusal' || type === 'no_source') {
    return { type, text: typeof raw.text === 'string' && raw.text.trim() ? raw.text : fallback[type].text, followups: arr(raw.followups, 3), _from: 'ai' };
  }
  const next = ['fill_form', 'questions'].includes(raw.next) ? raw.next : null;
  return {
    type,
    intent: next === 'questions' ? 'labor' : next === 'fill_form' ? 's12' : undefined,
    tag: String(raw.tag || '').slice(0, 40),
    summary: String(raw.summary || ''),
    steps: type === 'procedure' ? arr(raw.steps, 5) : [],
    documents: arr(raw.documents, 6),
    tips: arr(raw.tips, 3),
    warning: typeof raw.warning === 'string' && raw.warning.trim() ? raw.warning : null,
    confidence: type === 'general' ? 'low' : ['high', 'medium', 'low'].includes(raw.confidence) ? raw.confidence : 'medium',
    sources,
    next,
    followups: arr(raw.followups, 3),
    _from: 'ai'
  };
}

export async function ask({ message = '', lang, history = [] }) {
  lang = langOf(lang);
  if (!String(message).trim()) return { type: 'no_source', text: db().demoAnswers.answers[lang].no_source.text, _from: 'demo' };
  if (llmMode() === 'mock') return demoAnswer(message, lang);
  const messages = [
    ...history.slice(-6).map((h) => ({ role: h.role === 'me' ? 'user' : 'assistant', content: String(h.text || '').slice(0, 800) })),
    { role: 'user', content: String(message).slice(0, 1500) }
  ];
  let lastError;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const r = await chat({ system: systemPrompt(lang), messages });
      return { ...normalize(parseJSON(r.text), lang), meta: { model: r.model, cost: r.cost } };
    } catch (e) {
      lastError = e; // retry once: bad JSON or a provider hiccup
    }
  }
  console.error('  ✗ AI failed, demo answer used:', lastError.message);
  return { ...demoAnswer(message, lang), fallbackReason: lastError.message };
}

// ── Brief for the lawyer ────────────────────────────────────────────────────
function templateBrief(topic, answers, lang) {
  const d = db();
  const tpl = d.briefTemplates[topic][lang];
  const qs = d.questions[topic][lang];
  const fill = (s) => s.replace(/\{a(\d)\}/g, (_, i) => qs[i]?.options[answers[i]] ?? '…');
  return { ...tpl, facts: tpl.facts.map(fill), _from: 'demo' };
}

export async function brief({ topic = 'labor', answers = {}, lang, history = [] }) {
  lang = langOf(lang);
  const d = db();
  if (!d.briefTemplates[topic]) throw Object.assign(new Error('Unknown topic: ' + topic), { status: 400 });
  const tpl = templateBrief(topic, answers, lang);
  if (llmMode() === 'mock') return tpl;
  const qs = d.questions[topic][lang];
  const qa = qs.map((q, i) => `- ${q.text} → ${q.options[answers[i]] ?? '?'}`).join('\n');
  const system = `You prepare a short case brief for an Algerian labour lawyer, in ${LANG[lang]}.
Use ONLY the facts given (answers and conversation). Never invent names, dates or facts: write "[à préciser]" / "[يُحدَّد]" when unknown.
Return ONE JSON object: {"facts": ["3 to 5 short factual lines, timeline order"], "wants": "one sentence: what the client wants", "open_questions": ["2 to 4 questions the lawyer should ask"]}`;
  const user = `Client: ${d.user.fullName[lang]}, wilaya: ${d.user.wilaya[lang]}.
Answers:
${qa}
Conversation:
${history.slice(-6).map((h) => `${h.role === 'me' ? 'Client' : 'Assistant'}: ${String(h.text || '').slice(0, 500)}`).join('\n')}`;
  try {
    const r = await chat({ system, messages: [{ role: 'user', content: user }], maxTokens: 700 });
    const raw = parseJSON(r.text);
    // Parties and articles come from the server data, never from the model.
    const refs = d.corpus.filter((c) => c.domain === topic);
    const articles = refs.map((c) => `${c.title[lang]}, ${c.ref[lang]}`).join(' · ') + (refs.some((c) => !c.verified) ? (lang === 'ar' ? ' [يُتحقَّق منه]' : ' [à vérifier]') : '');
    return {
      title: tpl.title,
      facts: arr(raw.facts, 5).length ? arr(raw.facts, 5) : tpl.facts,
      parties: tpl.parties,
      wants: typeof raw.wants === 'string' && raw.wants.trim() ? raw.wants : tpl.wants,
      articles,
      open_questions: arr(raw.open_questions, 4).length ? arr(raw.open_questions, 4) : tpl.open_questions,
      meta: { model: r.model, cost: r.cost },
      _from: 'ai'
    };
  } catch (e) {
    console.error('  ✗ AI brief failed, template used:', e.message);
    return { ...tpl, fallbackReason: e.message };
  }
}

export const aiInfo = () => ({ mode: llmMode(), model: llmMode() === 'openrouter' ? model() : null, allowGeneral: allowGeneral() });
