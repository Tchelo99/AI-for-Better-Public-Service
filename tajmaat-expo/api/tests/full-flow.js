// Plays the whole demo story against the running API, step by step, like the app would.
//   npm run test:flow                      (API on http://localhost:3001)
//   npm run test:flow -- --url http://10.0.2.2:3001 --lang fr
const arg = (name, def) => { const i = process.argv.indexOf('--' + name); return i > 0 ? process.argv[i + 1] : def; };
const BASE = arg('url', 'http://localhost:3001') + '/api';
const lang = arg('lang', 'ar');
const Q = {
  ar: { s12: 'كيف أستخرج شهادة الميلاد S12؟', labor: 'تم تسريحي دون إشعار مسبق بعد ست سنوات. هل هذا قانوني؟', out: 'كيف أؤسس شركة في المغرب؟' },
  fr: { s12: 'Comment obtenir un S12 ?', labor: "J'ai été licenciée sans préavis après six ans. Est-ce légal ?", out: 'Comment créer une société au Maroc ?' }
}[lang];

let failed = 0;
async function step(name, fn) {
  const t0 = Date.now();
  try {
    const out = await fn();
    console.log(`✓ ${name.padEnd(34)} ${((Date.now() - t0) / 1000).toFixed(1)} s  ${out ?? ''}`);
  } catch (e) {
    failed++;
    console.log(`✗ ${name.padEnd(34)} ${e.message}`);
  }
}
async function call(path, body) {
  const r = await fetch(BASE + path, body === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json();
  if (!r.ok) throw new Error(`${path} → ${r.status} ${j.error || ''}`);
  return j;
}
const must = (cond, msg) => { if (!cond) throw new Error(msg); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

console.log(`\nFull flow · ${BASE} · ${lang}\n`);
const history = [];
let user, pros, kase;

await step('1 health', async () => { const h = await call('/health'); return `mode ${h.mode}${h.model ? ' · ' + h.model : ''}`; });
await step('2 user', async () => { user = await call('/me'); must(user.name?.[lang], 'no user name'); return user.name[lang]; });
await step('3 ask S12', async () => {
  const a = await call('/ask', { message: Q.s12, lang, history });
  history.push({ role: 'me', text: Q.s12 }, { role: 'bot', text: a.summary || a.text });
  must(a.type === 'procedure', 'expected procedure, got ' + a.type);
  must(a.next === 'fill_form', 'expected next fill_form');
  return `${a._from} · ${a.steps?.length || 0} steps · ${a.sources?.length || 0} source(s)`;
});
await step('4 extract ID → S12 form', async () => { const f = await call('/extract-id', {}); must(f.fields?.length, 'no fields'); return `${f.fields.length} fields`; });
await step('5 ask dismissal', async () => {
  const a = await call('/ask', { message: Q.labor, lang, history });
  history.push({ role: 'me', text: Q.labor }, { role: 'bot', text: a.summary || a.text });
  must(a.type === 'law', 'expected law, got ' + a.type);
  must(a.next === 'questions', 'expected next questions');
  return `${a._from} · ${a.sources?.map((s) => s.ref).join(', ')}`;
});
let answers;
await step('6 qualifying questions', async () => {
  const qs = await call(`/questions?topic=labor&lang=${lang}`);
  must(qs.length === 4, 'expected 4 questions');
  answers = { 0: 1, 1: 0, 2: 2, 3: 0 };
  return qs.map((q, i) => q.options[answers[i]]).join(' / ');
});
await step('7 lawyers', async () => { pros = await call('/professionals?kind=lawyer'); must(pros.length, 'no lawyers'); return pros.map((p) => p.name[lang]).join(', '); });
let brief;
await step('8 brief', async () => {
  brief = await call('/brief', { topic: 'labor', answers, lang, history });
  must(brief.facts?.length, 'no facts');
  must(!JSON.stringify(brief).includes('{a'), 'placeholder left in brief');
  return `${brief._from} · ${brief.facts.length} facts`;
});
await step('9 share case (consent given)', async () => { kase = await call('/cases', { proId: pros[0].id, topic: 'labor', answers, share: { docs: true, phone: false }, brief }); must(kase.status === 'shared', 'status ' + kase.status); return kase.id; });
await step('10 case read → accepted → message', async () => {
  for (let i = 0; i < 15; i++) {
    kase = await call('/cases/' + kase.id);
    if (kase.status === 'accepted' && kase.messages.length) return `accepted after ~${i + 1} s · message received`;
    await wait(1000);
  }
  throw new Error('not accepted after 15 s (status ' + kase.status + ')');
});
await step('11 withdraw consent', async () => { const c = await call(`/cases/${kase.id}/withdraw`, {}); must(c.status === 'withdrawn', 'status ' + c.status); return 'withdrawn'; });
await step('12 out-of-scope question refused', async () => { const a = await call('/ask', { message: Q.out, lang }); must(a.type === 'refusal', 'got ' + a.type); return a._from; });

console.log(failed ? `\n${failed} step(s) failed\n` : '\nAll steps passed\n');
process.exit(failed ? 1 : 0);
