// One function to call a model through OpenRouter (OpenAI-compatible API).
// Settings come from api/.env: OPENROUTER_API_KEY, OPENROUTER_MODEL, OPENROUTER_FALLBACK_MODEL.
// Constants are read when first used, so .env must be loaded before (src/env.js).

const BASE = () => process.env.OPENROUTER_BASE_URL || 'https://openrouter.ai/api/v1';
export const model = () => process.env.OPENROUTER_MODEL || 'deepseek/deepseek-v4.1-flash';
const fallback = () => process.env.OPENROUTER_FALLBACK_MODEL || 'google/gemini-3.1-flash-lite';

export const hasKey = () => Boolean(process.env.OPENROUTER_API_KEY);

let spent = 0; // total cost of this server run, in US dollars (reported by OpenRouter)
export const totalCost = () => spent;

export async function chat({ system, messages, maxTokens = 1100, temperature = 0.2 }) {
  if (!hasKey()) throw new Error('OPENROUTER_API_KEY is missing in .env');
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 30000);
  try {
    const r = await fetch(BASE() + '/chat/completions', {
      method: 'POST',
      signal: ctl.signal,
      headers: {
        'content-type': 'application/json',
        authorization: 'Bearer ' + process.env.OPENROUTER_API_KEY,
        'HTTP-Referer': 'https://tajmaat.dz',
        'X-Title': 'Tajmaat'
      },
      body: JSON.stringify({
        model: model(),
        models: [model(), fallback()], // OpenRouter tries the next one if the first fails
        messages: [{ role: 'system', content: system }, ...messages],
        response_format: { type: 'json_object' },
        temperature,
        max_tokens: maxTokens,
        usage: { include: true }
      })
    });
    if (!r.ok) throw new Error(`OpenRouter ${r.status}: ${(await r.text()).slice(0, 300)}`);
    const j = await r.json();
    if (j.error) throw new Error('OpenRouter: ' + (j.error.message || JSON.stringify(j.error)));
    const cost = j.usage?.cost || 0;
    spent += cost;
    return { text: j.choices?.[0]?.message?.content || '', model: j.model, usage: j.usage, cost };
  } finally {
    clearTimeout(timer);
  }
}

// Models sometimes wrap JSON in text or code fences: keep the first {...} block.
export function parseJSON(text) {
  const s = text.indexOf('{');
  const e = text.lastIndexOf('}');
  if (s < 0 || e < s) throw new Error('No JSON in the model answer');
  return JSON.parse(text.slice(s, e + 1));
}
