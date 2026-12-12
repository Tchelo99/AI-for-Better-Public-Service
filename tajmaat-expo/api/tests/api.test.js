// Automated tests of every route, with no key and no cost: npm test
// Part 1 uses mock mode. Part 2 fakes OpenRouter locally to test the real-model path
// (JSON parsing, invented sources removed, "sourced or silent", fallback when the model fails).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

process.env.NODE_ENV = 'test';
process.env.LLM_MODE = 'mock';
delete process.env.OPENROUTER_API_KEY;

const { createApp } = await import('../src/server.js');
const cases = await import('../src/cases.js');
const ai = await import('../src/ai.js');

let server, base;
before(async () => {
  server = createApp().listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}/api`;
});
after(() => server.close());

const get = async (p) => { const r = await fetch(base + p); return { status: r.status, body: await r.json() }; };
const post = async (p, b) => { const r = await fetch(base + p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }); return { status: r.status, body: await r.json() }; };

// ── Part 1: routes (mock mode) ───────────────────────────────────────────────
test('health reports mock mode', async () => {
  const { status, body } = await get('/health');
  assert.equal(status, 200);
  assert.equal(body.ok, true);
  assert.equal(body.mode, 'mock');
});

test('user has name and wilaya in both languages', async () => {
  const { body } = await get('/me');
  for (const l of ['ar', 'fr']) { assert.ok(body.name[l]); assert.ok(body.wilaya[l]); }
});

test('professionals: lawyers, notaries, by id, errors', async () => {
  const lawyers = (await get('/professionals?kind=lawyer')).body;
  const notaries = (await get('/professionals?kind=notary')).body;
  assert.ok(lawyers.length >= 3 && notaries.length >= 2);
  for (const p of [...lawyers, ...notaries]) {
    assert.ok(['f', 'm'].includes(p.gender), 'gender for ' + p.id);
    for (const k of ['name', 'initials', 'verified', 'years', 'place', 'reply', 'why']) for (const l of ['ar', 'fr']) assert.ok(p[k][l], `${p.id}.${k}.${l}`);
  }
  assert.equal((await get('/professionals/' + lawyers[0].id)).body.id, lawyers[0].id);
  assert.equal((await get('/professionals/nobody')).status, 404);
  assert.equal((await get('/professionals?kind=plumber')).status, 400);
});

test('questions: 4 per language, unknown topic rejected', async () => {
  for (const l of ['ar', 'fr']) {
    const { body } = await get('/questions?topic=labor&lang=' + l);
    assert.equal(body.length, 4);
    for (const q of body) assert.ok(q.text && q.options.length >= 2);
  }
  assert.equal((await get('/questions?topic=cooking')).status, 400);
});

test('corpus lists sources with title and ref', async () => {
  const { body } = await get('/corpus?lang=ar');
  assert.ok(body.length >= 1);
  for (const s of body) assert.ok(s.id && s.title && s.ref);
});

test('ask: S12, dismissal, refusal, no source, in both languages', async () => {
  const cases_ = [
    ['ar', 'كيف أستخرج شهادة الميلاد S12؟', 'procedure', 'fill_form'],
    ['fr', 'Comment obtenir un S12 ?', 'procedure', 'fill_form'],
    ['ar', 'تم تسريحي دون إشعار مسبق', 'law', 'questions'],
    ['fr', "J'ai été licenciée sans préavis", 'law', 'questions'],
    ['ar', 'كيف أؤسس شركة في المغرب؟', 'refusal', undefined],
    ['fr', 'Quel est le prix du pain ?', 'no_source', undefined]
  ];
  for (const [lang, message, type, next] of cases_) {
    const { status, body } = await post('/ask', { message, lang });
    assert.equal(status, 200);
    assert.equal(body.type, type, message);
    if (next) assert.equal(body.next, next, message);
    assert.ok(body.summary || body.text, 'answer text for ' + message);
  }
});

test('ask: keyword traps do not fool the demo matcher', async () => {
  assert.equal((await post('/ask', { message: 'Je n’ai pas connaissance de mes droits', lang: 'fr' })).body.type, 'no_source');
  assert.equal((await post('/ask', { message: 'استلمت مذكرة التسريح', lang: 'ar' })).body.type, 'law');
});

test('ask: bad input', async () => {
  assert.equal((await post('/ask', {})).status, 400);
  assert.equal((await post('/ask', { message: '   ', lang: 'fr' })).body.type, 'no_source');
  assert.equal((await post('/ask', { message: 'Comment obtenir un S12 ?', lang: 'xx' })).status, 200); // unknown language → Arabic
});

test('brief: facts filled from answers, no placeholders left', async () => {
  for (const lang of ['ar', 'fr']) {
    const { body } = await post('/brief', { topic: 'labor', answers: { 0: 1, 1: 0, 2: 2, 3: 0 }, lang });
    assert.ok(body.title && body.facts.length && body.parties && body.articles && body.open_questions.length);
    assert.ok(!JSON.stringify(body).includes('{a'), 'placeholder left');
  }
  assert.equal((await post('/brief', { topic: 'cooking' })).status, 400);
});

test('extract-id returns the S12 form fields', async () => {
  const { body } = await post('/extract-id', {});
  assert.ok(body.fields.length >= 5);
  for (const f of body.fields) assert.ok(f.key && ['id', 'user'].includes(f.source) && f.label.ar && f.value.fr);
});

test('cases: share, progress to accepted with message, withdraw', async () => {
  const lawyer = (await get('/professionals?kind=lawyer')).body[0];
  const created = (await post('/cases', { proId: lawyer.id, topic: 'labor', answers: { 0: 1 } })).body;
  assert.equal(created.status, 'shared');
  // Move the case 20 seconds into the past instead of waiting.
  const raw = cases.listCases().find((c) => c.id === created.id);
  raw.sharedAt -= 20000;
  const later = (await get('/cases/' + created.id)).body;
  assert.equal(later.status, 'accepted');
  assert.equal(later.messages.length, 1);
  assert.ok(later.messages[0].text.ar && later.messages[0].text.fr);
  const w = (await post(`/cases/${created.id}/withdraw`, {})).body;
  assert.equal(w.status, 'withdrawn');
  assert.equal((await get('/cases/' + created.id)).body.status, 'withdrawn', 'stays withdrawn');
  assert.equal((await post('/cases', { proId: 'nobody' })).status, 400);
  assert.equal((await get('/cases/nope')).status, 404);
});

test('unknown route gives a JSON 404', async () => {
  const { status, body } = await get('/nothing');
  assert.equal(status, 404);
  assert.match(body.error, /Unknown route/);
});

// ── Part 2: the real-model path, against a local fake OpenRouter ─────────────
test('real model path: parsing, source checks, sourced-or-silent, fallback', async () => {
  let reply = '';
  let lastBody = null;
  const fake = http.createServer((req, res) => {
    let b = '';
    req.on('data', (d) => (b += d));
    req.on('end', () => {
      lastBody = JSON.parse(b);
      if (reply === 'HTTP500') { res.writeHead(500); return res.end('boom'); }
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ model: lastBody.model, choices: [{ message: { content: reply } }], usage: { cost: 0.0004 } }));
    });
  }).listen(0);
  await new Promise((r) => fake.once('listening', r));
  process.env.OPENROUTER_BASE_URL = `http://127.0.0.1:${fake.address().port}`;
  process.env.OPENROUTER_API_KEY = 'test';
  process.env.LLM_MODE = 'openrouter';
  try {
    // JSON wrapped in a code fence, with one real and one invented source.
    reply = '```json\n' + JSON.stringify({ type: 'procedure', tag: 'État civil', summary: 'Faites la demande en ligne.', steps: ['a', 'b', 'c', 'd', 'e', 'f', 'g'], confidence: 'high', source_ids: ['s12-portal', 'made-up-law'], next: 'fill_form', followups: ['x', 'y', 'z', 'w'] }) + '\n```';
    let a = (await post('/ask', { message: 'Comment obtenir un S12 ?', lang: 'fr' })).body;
    assert.equal(a._from, 'ai');
    assert.equal(a.type, 'procedure');
    assert.deepEqual(a.sources.map((s) => s.id), ['s12-portal'], 'invented source removed');
    assert.equal(a.steps.length, 5, 'steps capped at 5');
    assert.equal(a.followups.length, 3, 'follow-ups capped at 3');
    assert.ok(lastBody.response_format && lastBody.models.length === 2, 'JSON mode and fallback model sent');

    // A legal answer with no valid source must not be shown as one.
    reply = JSON.stringify({ type: 'law', summary: 'Article 999 says…', source_ids: ['fake'] });
    a = (await post('/ask', { message: 'article 999 ?', lang: 'fr' })).body;
    assert.equal(a.type, 'no_source');

    // Refusal with no text gets the default text.
    reply = JSON.stringify({ type: 'refusal' });
    a = (await post('/ask', { message: 'Maroc ?', lang: 'ar' })).body;
    assert.equal(a.type, 'refusal');
    assert.ok(a.text.length > 10);

    // Broken model output → retried, then the demo answer is used.
    reply = 'sorry, not JSON';
    a = (await post('/ask', { message: 'Comment obtenir un S12 ?', lang: 'fr' })).body;
    assert.equal(a._from, 'demo');
    assert.ok(a.fallbackReason);
    assert.equal(a.type, 'procedure');

    // Provider error → demo answer too.
    reply = 'HTTP500';
    a = (await post('/ask', { message: 'Comment obtenir un S12 ?', lang: 'fr' })).body;
    assert.equal(a._from, 'demo');

    // Brief from the model: parties and articles come from the server, not the model.
    reply = JSON.stringify({ facts: ['Embauche en 2020.', 'Licenciement oral.'], wants: 'Contester.', open_questions: ['Témoins ?'], parties: 'INVENTED', articles: 'INVENTED' });
    const b = (await post('/brief', { topic: 'labor', answers: { 0: 1 }, lang: 'fr' })).body;
    assert.equal(b._from, 'ai');
    assert.deepEqual(b.facts, ['Embauche en 2020.', 'Licenciement oral.']);
    assert.ok(!b.parties.includes('INVENTED') && !b.articles.includes('INVENTED'));
    assert.match(b.articles, /90-11/);
  } finally {
    process.env.LLM_MODE = 'mock';
    delete process.env.OPENROUTER_API_KEY;
    fake.close();
  }
});

test('normalize: general answers only when ALLOW_GENERAL=true', () => {
  const raw = { type: 'general', summary: 'Allez à la mairie.' };
  assert.equal(ai.normalize(raw, 'fr').type, 'no_source');
  process.env.ALLOW_GENERAL = 'true';
  try {
    const g = ai.normalize(raw, 'fr');
    assert.equal(g.type, 'general');
    assert.equal(g.confidence, 'low');
  } finally {
    delete process.env.ALLOW_GENERAL;
  }
});
