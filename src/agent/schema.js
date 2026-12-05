// One response shape for every agent backend (local rules or an LLM).
// The UI only ever renders an AgentMessage, so swapping backends never touches components.
//
// @typedef {'skirmish'|'campaign'|'boss'} Tier
// @typedef {{ key: string, title: string, tier: Tier, steps: string[], proof: boolean,
//             focusMinutes: number|null, reason: string, addedId?: string, removed?: boolean }} PlannedQuest
// @typedef {{ key: string, type: 'addSteps', taskId: string, taskTitle: string, steps: string[], done?: boolean }
//          | { key: string, type: 'focus', taskId: string, taskTitle: string }
//          | { key: string, type: 'open', target: 'shield'|'world'|'war'|'settings', label: string }} AgentAction
// @typedef {{ id: string, role: 'agent', text: string, explanation: string[], quests: PlannedQuest[],
//             actions: AgentAction[], suggestions: string[], source: 'local'|'llm', note?: string, t: number }} AgentMessage

import { uid } from '../lib/data';

const TIER_IDS = ['skirmish', 'campaign', 'boss'];
const FOCUS_OPTIONS = [5, 15, 25, 50];
const MAX_QUESTS = 12;
const MAX_STEPS = 8;

const str = (v, max) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');

export function normalizeTier(t) {
  const s = String(t || '').toLowerCase();
  if (TIER_IDS.includes(s)) return s;
  if (/quick|skirmish|low|small|easy/.test(s)) return 'skirmish';
  if (/boss|hard|high|deep|big/.test(s)) return 'boss';
  return 'campaign';
}

function normalizeFocus(v) {
  const n = Number(v);
  if (!n || n < 1) return null;
  return FOCUS_OPTIONS.reduce((best, o) => (Math.abs(o - n) < Math.abs(best - n) ? o : best), 25);
}

export function normalizeQuest(q) {
  if (!q || typeof q !== 'object') return null;
  const title = str(q.title, 120);
  if (!title) return null;
  const tier = normalizeTier(q.tier);
  const steps = (Array.isArray(q.steps) ? q.steps : []).map((s) => str(typeof s === 'string' ? s : s && s.text, 100)).filter(Boolean).slice(0, MAX_STEPS);
  return {
    key: uid(),
    title: title[0].toUpperCase() + title.slice(1),
    tier,
    steps,
    proof: !!q.proof,
    focusMinutes: normalizeFocus(q.focusMinutes ?? q.focus),
    reason: str(q.reason, 220),
  };
}

/** Validate anything an LLM returns; never trust its shape, numbers or length. */
export function normalizePlan(raw, source = 'llm') {
  const r = raw && typeof raw === 'object' ? raw : {};
  return {
    id: uid(),
    role: 'agent',
    t: Date.now(),
    source,
    text: str(r.reply || r.text || r.message, 1500) || 'Here is what I suggest, Commander.',
    explanation: (Array.isArray(r.explanation) ? r.explanation : []).map((e) => str(e, 240)).filter(Boolean).slice(0, 8),
    quests: (Array.isArray(r.quests) ? r.quests : []).map(normalizeQuest).filter(Boolean).slice(0, MAX_QUESTS),
    actions: [],
    suggestions: (Array.isArray(r.suggestions) ? r.suggestions : []).map((s) => str(s, 60)).filter(Boolean).slice(0, 4),
  };
}

/** Pull a JSON object out of a model reply, tolerating ```json fences or chatter around it. */
export function extractJson(text) {
  if (!text) throw new Error('Empty reply');
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const body = fenced ? fenced[1] : text;
  const start = body.indexOf('{');
  const end = body.lastIndexOf('}');
  if (start < 0 || end <= start) throw new Error('No JSON object in reply');
  return JSON.parse(body.slice(start, end + 1));
}
