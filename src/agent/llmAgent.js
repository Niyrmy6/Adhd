// Live LLM backend for the Quartermaster.
//
// Providers:
//   'openai'    : any OpenAI-compatible Chat Completions endpoint (OpenAI, OpenRouter, Groq,
//                 Together, Ollama / LM Studio on localhost, or your own proxy).
//   'anthropic' : Anthropic Messages API.
//
// The model is asked for ONE JSON object (shape below). Everything it returns goes through
// normalizePlan(), so XP/gold always come from the app's own tier table, never the model.
//
// Security: an API key typed into a public web page lives in this browser's localStorage and
// is visible to anyone using this device. For anything shared, point `endpoint` at a small
// server-side proxy that adds the key, and leave the key field empty.

import { uid } from '../lib/data';
import { APP_RULES } from './knowledge';
import { extractJson, normalizePlan } from './schema';

export const PROVIDERS = {
  // Recommended free option (checked Dec 2026): Groq's Free plan needs no card and gives
  // openai/gpt-oss-120b 30 requests/min, 1,000 requests/day, 8K tokens/min.
  // https://console.groq.com/docs/rate-limits
  groq: {
    label: 'Groq (free)',
    endpoint: 'https://api.groq.com/openai/v1/chat/completions',
    model: 'openai/gpt-oss-120b',
    modelHint: 'openai/gpt-oss-120b',
    keyUrl: 'https://console.groq.com/keys',
    free: true,
    needsKey: true,
    // gpt-oss is a reasoning model: keep thinking short and out of the reply.
    extra: { reasoning_effort: 'low', include_reasoning: false },
    tokenParam: 'max_completion_tokens',
    maxTokens: 2500,
  },
  openai: { label: 'OpenAI-compatible (other)', endpoint: 'https://api.openai.com/v1/chat/completions', modelHint: 'e.g. gpt-4o-mini, or your provider’s model id' },
  anthropic: { label: 'Anthropic', endpoint: 'https://api.anthropic.com/v1/messages', modelHint: 'e.g. a current Claude model id', needsKey: true },
};
export const DEFAULT_PROVIDER = 'groq';

export const modelFor = (cfg) => (cfg && (cfg.model || (PROVIDERS[cfg.provider] && PROVIDERS[cfg.provider].model))) || '';

const KEY_STORAGE = 'ironclad-llm-key';
const TIMEOUT_MS = 45000;

export const apiKeyStore = {
  get() { try { return localStorage.getItem(KEY_STORAGE) || ''; } catch { return ''; } },
  set(v) { try { v ? localStorage.setItem(KEY_STORAGE, v) : localStorage.removeItem(KEY_STORAGE); } catch { /* ignore */ } },
};

/** Why AI mode can't run yet, or '' when it can. */
export function llmMissing(cfg) {
  if (!cfg || cfg.mode !== 'llm') return 'off';
  const p = PROVIDERS[cfg.provider];
  if (!p && !cfg.endpoint) return 'provider';
  if (!modelFor(cfg)) return 'model';
  // A custom endpoint may be a proxy that adds the key server-side.
  if (p && p.needsKey && !cfg.endpoint && !apiKeyStore.get()) return 'key';
  return '';
}
export const isLlmReady = (cfg) => llmMissing(cfg) === '';

const RESPONSE_SHAPE = `{
  "reply": "2-4 short, warm sentences for the chat. Plain text; you may use **bold** and '- ' bullet lines.",
  "intent": "organize | breakdown | advice | guide | other",
  "quests": [
    {
      "title": "Short actionable title starting with a verb",
      "tier": "skirmish | campaign | boss",
      "steps": ["micro-step under 15 min, starting with a verb"],
      "proof": false,
      "focusMinutes": 25,
      "reason": "One sentence: why this tier / why split / why this position"
    }
  ],
  "addStepsTo": [{ "taskId": "id of an EXISTING board task", "steps": ["..."] }],
  "explanation": ["3-6 short bullets explaining the ordering and splitting"],
  "suggestions": ["up to 3 short follow-up prompts the user might tap"]
}`;

function systemPrompt(ctx) {
  const board = (ctx.tasks || []).filter((t) => !t.done).slice(0, 25)
    .map((t) => `- id=${t.id} [${t.tier}] ${t.title}${t.steps && t.steps.length ? ` (${t.steps.length} steps)` : ''}`)
    .join('\n') || '(empty)';
  return `You are the Royal Quartermaster, a kind Victorian quest advisor inside the Ironclad Quest app.
Your job: help a user with ADHD turn overwhelm into small, clear quests, and explain how the app works.
Personality: warm, brief, encouraging, lightly Victorian ("Commander"). Never lecture, moralise or guilt. Feelings are acknowledged, not turned into tasks.

APP RULES
${APP_RULES}

HOW TO ORGANIZE A BRAIN DUMP
- Split messy text into separate actionable quests; drop filler and feelings (mention them kindly in "explanation").
- Pick the tier by effort: skirmish = 5-15 min; campaign = 30-60 min; boss = deep work or many parts.
- Give every boss 3-6 micro-steps; give a campaign steps only when it helps. Skirmishes usually need none.
- Order: one quick win first for momentum, then the hardest item while fresh, then alternate. If the user is tired or low on energy, put light quests first and bosses last.
- Order the "quests" array in the recommended order.
- proof=true only for tasks with a visible result (cleaning, cooking, exercise). focusMinutes: 15, 25 or 50 for campaigns/bosses, null for skirmishes.
- More than 3 quests: tell them they only need the first three today.

For app questions, answer in "reply" and return an empty "quests" array.
To add steps to an existing board task, use "addStepsTo" with its id.

CURRENT STATE
Level ${ctx.level ?? '?'}, gold ${ctx.gold ?? '?'}, vigor ${ctx.hp !== undefined ? Math.round(ctx.hp) : '?'}/100.
Open quests on the board:
${board}

OUTPUT
Respond with ONE JSON object and nothing else, exactly this shape:
${RESPONSE_SHAPE}`;
}

async function request(cfg, system, messages, signal) {
  const key = apiKeyStore.get();
  const p = PROVIDERS[cfg.provider] || PROVIDERS.openai;
  const endpoint = cfg.endpoint || p.endpoint;
  const model = modelFor(cfg);

  if (cfg.provider === 'anthropic') {
    const headers = { 'Content-Type': 'application/json', 'anthropic-version': '2023-06-01' };
    if (key) {
      headers['x-api-key'] = key;
      // Required by Anthropic for calls made directly from a browser.
      headers['anthropic-dangerous-direct-browser-access'] = 'true';
    }
    const res = await fetch(endpoint, {
      method: 'POST', headers, signal,
      body: JSON.stringify({ model, max_tokens: 1800, temperature: 0.4, system, messages }),
    });
    if (!res.ok) throw httpError(res.status, await res.text());
    const data = await res.json();
    return (data.content || []).filter((c) => c.type === 'text').map((c) => c.text).join('');
  }

  const headers = { 'Content-Type': 'application/json' };
  if (key) headers.Authorization = `Bearer ${key}`;
  const body = {
    model, temperature: 0.4,
    [p.tokenParam || 'max_tokens']: p.maxTokens || 1800,
    messages: [{ role: 'system', content: system }, ...messages],
    ...(cfg.endpoint ? {} : p.extra), // provider-specific knobs only for the provider's own endpoint
  };
  if (cfg.jsonMode !== false) body.response_format = { type: 'json_object' };
  let res = await fetch(endpoint, { method: 'POST', headers, signal, body: JSON.stringify(body) });
  // Some servers reject response_format or extra knobs (or fail strict JSON validation);
  // retry once with a plain request. The prompt still asks for JSON.
  if (res.status === 400 && (body.response_format || p.extra)) {
    delete body.response_format;
    Object.keys(p.extra || {}).forEach((k) => delete body[k]);
    res = await fetch(endpoint, { method: 'POST', headers, signal, body: JSON.stringify(body) });
  }
  if (!res.ok) throw httpError(res.status, await res.text());
  const data = await res.json();
  return data.choices && data.choices[0] && data.choices[0].message ? data.choices[0].message.content : '';
}

function httpError(status, body) {
  let detail = '';
  try { const j = JSON.parse(body); detail = (j.error && (j.error.message || j.error)) || j.message || ''; } catch { detail = body.slice(0, 160); }
  const friendly = {
    400: 'the request was rejected (check the model name)',
    401: 'the API key was not accepted',
    403: 'access was refused for this key or model',
    404: 'the endpoint or model was not found',
    429: 'the free plan’s rate limit was reached, so try again in a minute',
  }[status] || `the server answered ${status}`;
  const e = new Error(friendly + (detail ? `: ${String(detail).slice(0, 160)}` : ''));
  e.status = status;
  return e;
}

/** Recent chat turns, as plain text, for conversational context. */
function historyToMessages(history, input) {
  const turns = (history || []).slice(-8).map((m) => ({
    role: m.role === 'user' ? 'user' : 'assistant',
    content: m.role === 'user' ? m.text : (m.text + (m.quests && m.quests.length ? `\n[proposed quests: ${m.quests.map((q) => q.title).join('; ')}]` : '')),
  }));
  turns.push({ role: 'user', content: input });
  // Anthropic requires the first turn to be from the user
  while (turns.length && turns[0].role !== 'user') turns.shift();
  return turns;
}

export async function runLlmAgent(input, ctx, cfg, history) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const raw = await request(cfg, systemPrompt(ctx), historyToMessages(history, input), ctrl.signal);
    const parsed = extractJson(raw);
    const plan = normalizePlan(parsed, 'llm');
    // Only accept step additions for tasks that really exist on the board.
    const open = new Map((ctx.tasks || []).filter((t) => !t.done).map((t) => [t.id, t]));
    plan.actions = (Array.isArray(parsed.addStepsTo) ? parsed.addStepsTo : [])
      .filter((a) => a && open.has(a.taskId) && Array.isArray(a.steps))
      .slice(0, 3)
      .map((a) => ({
        key: uid(), type: 'addSteps', taskId: a.taskId, taskTitle: open.get(a.taskId).title,
        steps: a.steps.map((s) => String(s).trim().slice(0, 100)).filter(Boolean).slice(0, 8),
      }))
      .filter((a) => a.steps.length);
    return plan;
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('the AI took too long to answer');
    if (e instanceof TypeError) throw new Error('the endpoint could not be reached (offline, wrong URL, or it blocks browser requests)');
    throw e;
  } finally {
    clearTimeout(timer);
  }
}
