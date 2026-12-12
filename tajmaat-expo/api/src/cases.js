// Cases shared with professionals. Kept in memory (replace with a database later).
// For the demo, a case moves forward with time, following caseProgress in mock-data.json.
import { db } from './data.js';

const cases = new Map();

function advance(c) {
  if (c.status === 'withdrawn') return c;
  const { progress, lawyerMessage } = db().caseProgress;
  const secs = (Date.now() - c.sharedAt) / 1000;
  for (const p of progress) {
    if (secs >= p.afterSeconds) {
      c.status = p.status;
      c.times[p.status] ??= c.sharedAt + p.afterSeconds * 1000;
    }
  }
  if (secs >= lawyerMessage.afterSeconds && c.messages.length === 0) {
    c.messages.push({ from: 'pro', text: lawyerMessage.text, at: c.sharedAt + lawyerMessage.afterSeconds * 1000 });
  }
  return c;
}

export function createCase({ proId, topic = 'labor', answers = {}, share = {}, brief = null }) {
  const pros = [...db().professionals.lawyer, ...db().professionals.notary];
  if (!pros.some((p) => p.id === proId)) throw Object.assign(new Error('Unknown professional: ' + proId), { status: 400 });
  const now = Date.now();
  const c = { id: 'c' + now + Math.floor(Math.random() * 1000), proId, topic, answers, share, brief, status: 'shared', sharedAt: now, times: { shared: now }, messages: [] };
  cases.set(c.id, c);
  return c;
}

export const getCase = (id) => (cases.has(id) ? advance(cases.get(id)) : null);
export const listCases = () => [...cases.values()].map(advance);

export function withdrawCase(id) {
  const c = cases.get(id);
  if (!c) return null;
  c.status = 'withdrawn';
  c.times.withdrawn = Date.now();
  return c;
}

export const resetCases = () => cases.clear();
