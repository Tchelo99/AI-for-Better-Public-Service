// Runs every question of tests/examples.json against the running API and grades the answers.
//   npm run test:llm                         (API on http://localhost:3001)
//   npm run test:llm -- --group S12          (one group only)
//   npm run test:llm -- --url http://192.168.1.20:3001
// Writes a Markdown report to tests/reports/.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const arg = (name, def) => { const i = process.argv.indexOf('--' + name); return i > 0 ? process.argv[i + 1] : def; };
const URL_ = arg('url', 'http://localhost:3001');
const GROUP = arg('group', null);
const CONC = Number(arg('concurrency', 3));

const { examples } = JSON.parse(fs.readFileSync(path.join(here, 'examples.json'), 'utf8'));
const list = examples.filter((e) => !GROUP || e.group.toLowerCase() === GROUP.toLowerCase());

let health;
try {
  health = await (await fetch(URL_ + '/api/health')).json();
} catch {
  console.error(`Cannot reach the API at ${URL_}. Start it first: npm run dev`);
  process.exit(1);
}
const corpusIds = new Set((await (await fetch(URL_ + '/api/corpus')).json()).map((s) => s.id));
const mode = health.mode;
console.log(`\nTajmaât assistant test · ${list.length} questions · mode: ${mode}${health.model ? ' · ' + health.model : ''}\n`);

const arabicShare = (s) => { const letters = s.replace(/[^\p{L}]/gu, ''); return letters ? (letters.match(/[؀-ۿ]/g) || []).length / letters.length : 0; };

function grade(ex, a) {
  const exp = (mode === 'mock' && ex.expectMock) ? { ...ex.expect, ...ex.expectMock, sources: ex.expectMock.sources } : ex.expect;
  const problems = [];
  if (!exp.type.includes(a.type)) problems.push(`type ${a.type}, expected ${exp.type.join('/')}`);
  if ('next' in exp && exp.next !== undefined && (a.next ?? null) !== exp.next && exp.type.includes(a.type)) problems.push(`next ${a.next ?? null}, expected ${exp.next}`);
  const ids = (a.sources || []).map((s) => s.id);
  for (const id of ids) if (!corpusIds.has(id)) problems.push(`invented source ${id}`);
  for (const id of exp.sources || []) if (exp.type.includes(a.type) && !['refusal', 'no_source'].includes(a.type) && !ids.includes(id)) problems.push(`missing source ${id}`);
  const text = [a.summary, a.text, ...(a.steps || [])].filter(Boolean).join(' ');
  if (mode !== 'mock' && text) {
    const ar = arabicShare(text);
    if (ex.lang === 'ar' && ar < 0.6) problems.push('answer not in Arabic');
    if (ex.lang === 'fr' && ar > 0.4) problems.push('answer not in French');
  }
  if (a.fallbackReason) problems.push('AI failed, demo answer used: ' + a.fallbackReason.slice(0, 80));
  return problems;
}

const results = [];
let next = 0;
async function worker() {
  while (next < list.length) {
    const ex = list[next++];
    const t0 = Date.now();
    let a;
    try {
      const r = await fetch(URL_ + '/api/ask', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ message: ex.message, lang: ex.lang, history: ex.history || [] }) });
      a = await r.json();
      if (!r.ok) throw new Error(a.error || r.status);
    } catch (e) {
      a = { type: 'error', text: e.message };
    }
    const ms = Date.now() - t0;
    const problems = grade(ex, a);
    results.push({ ex, a, ms, problems });
    console.log(`${problems.length ? '✗' : '✓'} ${ex.id.padEnd(12)} ${String(a.type).padEnd(10)} ${(ms / 1000).toFixed(1).padStart(5)} s  ${problems.join(' · ')}`);
  }
}
await Promise.all(Array.from({ length: CONC }, worker));

results.sort((x, y) => list.indexOf(x.ex) - list.indexOf(y.ex));
const pass = results.filter((r) => !r.problems.length).length;
const cost = results.reduce((s, r) => s + (r.a.meta?.cost || 0), 0);
const avg = results.reduce((s, r) => s + r.ms, 0) / results.length / 1000;
const groups = [...new Set(results.map((r) => r.ex.group))].map((g) => {
  const rs = results.filter((r) => r.ex.group === g);
  return `${g}: ${rs.filter((r) => !r.problems.length).length}/${rs.length}`;
});

console.log(`\nPassed ${pass}/${results.length} (${Math.round((pass / results.length) * 100)} %) · average ${avg.toFixed(1)} s · cost $${cost.toFixed(4)}`);
console.log(groups.join(' · '));

// Markdown report with every answer, to read or show the team.
fs.mkdirSync(path.join(here, 'reports'), { recursive: true });
const file = path.join(here, 'reports', `report-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.md`);
const md = [
  `# Tajmaât assistant test`,
  ``,
  `Mode: ${mode}${health.model ? ` · model ${health.model}` : ''} · passed **${pass}/${results.length}** · average ${avg.toFixed(1)} s · cost $${cost.toFixed(4)}`,
  ``,
  groups.map((g) => `- ${g}`).join('\n'),
  ``,
  ...results.map(({ ex, a, ms, problems }) => [
    `## ${problems.length ? '✗' : '✓'} ${ex.id} (${ex.group}, ${ex.lang})`,
    ``,
    `**Question:** ${ex.message}`,
    ``,
    `**Answer** (${a.type}${a.confidence ? ', ' + a.confidence : ''}, ${(ms / 1000).toFixed(1)} s${a.meta?.model ? ', ' + a.meta.model : ''}): ${a.summary || a.text || ''}`,
    ...(a.steps?.length ? ['', ...a.steps.map((s, i) => `${i + 1}. ${s}`)] : []),
    ...(a.sources?.length ? ['', 'Sources: ' + a.sources.map((s) => `${s.title}, ${s.ref}`).join(' · ')] : []),
    ...(a.followups?.length ? ['', 'Follow-ups: ' + a.followups.join(' · ')] : []),
    ...(problems.length ? ['', '**Problems:** ' + problems.join(' · ')] : []),
    ``
  ].join('\n'))
].join('\n');
fs.writeFileSync(file, md);
console.log(`Report: ${path.relative(process.cwd(), file)}\n`);
process.exit(pass === results.length ? 0 : 1);
