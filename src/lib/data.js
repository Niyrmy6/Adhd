// Static game data and the initial (pre-loaded) save state.

export const uid = () => Math.random().toString(36).slice(2, 10);

export const dayKey = (t = Date.now()) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};
export const daysBetween = (a, b) => {
  const p = (k) => {
    const [y, m, d] = k.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((p(b) - p(a)) / 86400000);
};

/* ---------- Effort tiers (energy tagging instead of deadlines) ---------- */
export const TIERS = {
  skirmish: {
    id: 'skirmish', name: 'Quick Skirmish', time: '5–15 min', energy: 1, energyLabel: 'Low energy',
    xp: 15, gold: 10, cost: 4, color: '#A6DDB0', icon: 'Zap',
  },
  campaign: {
    id: 'campaign', name: 'Standard Campaign', time: '30–60 min', energy: 2, energyLabel: 'Medium energy',
    xp: 40, gold: 25, cost: 10, color: '#FFC24B', icon: 'Flag',
  },
  boss: {
    id: 'boss', name: 'Boss Battle', time: 'Deep work', energy: 3, energyLabel: 'High energy',
    xp: 100, gold: 70, cost: 22, color: '#F59BB8', icon: 'Skull',
  },
};
export const TIER_ORDER = ['skirmish', 'campaign', 'boss'];
export const STEP_REWARD = { xp: 5, gold: 3 };
export const FOCUS_REWARD = { xp: 10, gold: 5 };

/* ---------- Progression ---------- */
export const xpNeeded = (level) => 60 + level * 40;
export const LEVEL_UP_GOLD = 50;
export const RANKS = [
  [1, 'Recruit'], [2, 'Private'], [3, 'Corporal'], [4, 'Sergeant'], [6, 'Lieutenant'],
  [8, 'Captain'], [10, 'Major'], [13, 'Colonel'], [16, 'General'], [20, 'Field Marshal'],
];
export const rankFor = (level) => [...RANKS].reverse().find(([l]) => level >= l)[1];
export const nextRank = (level) => RANKS.find(([l]) => l > level);

/* ---------- Character options ---------- */
export const BASES = [
  { id: 'gentleman', name: 'Gentleman' },
  { id: 'lady', name: 'Lady' },
  { id: 'dandy', name: 'Dandy' },
];
export const CLASSES = [
  { id: 'tactician', name: 'Imperial Tactician', blurb: 'Plans three moves ahead. Monocle and medals.', icon: 'Compass' },
  { id: 'engineer', name: 'Clockwork Engineer', blurb: 'Brass gear-pack and a fondness for gadgets.', icon: 'Wrench' },
  { id: 'guard', name: 'Royal Guard', blurb: 'Steady, white-belted and unshakeable.', icon: 'Shield' },
  { id: 'scout', name: 'Shadow Scout', blurb: 'Masked and scarfed. Quiet and quick.', icon: 'Eye' },
];
export const SKINS = ['#FFD9B8', '#F2BE96', '#D79B6F', '#A8714A', '#6F4529'];
export const HAIRS = ['#2B1B14', '#6B3E1F', '#B5651D', '#E3B04B', '#C9C9D1', '#B03A48'];
export const COATS = ['#B5273E', '#2F4B8C', '#2E6B4A', '#5B3A8C', '#3A3A4A', '#8A5A2B', '#1F6F78', '#D26B2B'];
export const TRIMS = ['#F2B934', '#F4EFE6', '#C0C7D1', '#E3594F', '#7DD3C0', '#1D1D2B'];

/* ---------- Armory ---------- */
export const SLOTS = [
  { id: 'armor', label: 'Armor', icon: 'Shirt' },
  { id: 'head', label: 'Headgear', icon: 'Crown' },
  { id: 'weapon', label: 'Weapons', icon: 'Swords' },
  { id: 'pet', label: 'Companions', icon: 'PawPrint' },
];
export const ITEMS = [
  // armor
  { id: 'tailcoat', slot: 'armor', name: "Gentleman's Tailcoat", price: 0, lvl: 1, desc: 'Sensible, smart, always in fashion.' },
  { id: 'redcoat', slot: 'armor', name: 'Redcoat Tunic', price: 60, lvl: 2, desc: 'Gold epaulettes and white cross-belts.' },
  { id: 'admiral', slot: 'armor', name: "Admiral's Frock", price: 140, lvl: 4, desc: 'Double-breasted with brass buttons.' },
  { id: 'cuirass', slot: 'armor', name: 'Brass Cuirass', price: 220, lvl: 6, desc: 'Polished plate for a proper boss fight.' },
  { id: 'cloak', slot: 'armor', name: 'Shadow Cloak', price: 300, lvl: 8, desc: 'A long cape that swallows the lamplight.' },
  // head
  { id: 'none', slot: 'head', name: 'Bare-headed', price: 0, lvl: 1, desc: 'Let the fog muss your hair.' },
  { id: 'tophat', slot: 'head', name: 'Silk Top Hat', price: 0, lvl: 1, desc: 'Tall, black, terribly dignified.' },
  { id: 'pith', slot: 'head', name: "Explorer's Pith Helmet", price: 40, lvl: 2, desc: 'For expeditions to the far reaches of your inbox.' },
  { id: 'goggles', slot: 'head', name: 'Brass Aviator Goggles', price: 90, lvl: 3, desc: 'Essential for airship commutes.' },
  { id: 'bearskin', slot: 'head', name: "Guardsman's Bearskin", price: 160, lvl: 5, desc: 'Tall, fluffy, unflinching.' },
  { id: 'crown', slot: 'head', name: 'Imperial Circlet', price: 500, lvl: 10, desc: 'Only for true Majors of industry.' },
  // weapons
  { id: 'none', slot: 'weapon', name: 'Bare Fists', price: 0, lvl: 1, desc: 'Gentlemanly boxing rules apply.' },
  { id: 'cane', slot: 'weapon', name: 'Gilded Walking Cane', price: 0, lvl: 1, desc: 'A gentleman is never unarmed.' },
  { id: 'sabre', slot: 'weapon', name: 'Cavalry Sabre', price: 70, lvl: 2, desc: 'Swift and shiny.' },
  { id: 'wrench', slot: 'weapon', name: 'Brass Spanner', price: 110, lvl: 3, desc: 'Fixes engines and foes alike.' },
  { id: 'musket', slot: 'weapon', name: 'Fusilier Musket', price: 150, lvl: 4, desc: 'Fixed bayonet. Mind the ceiling.' },
  // pets
  { id: 'none', slot: 'pet', name: 'No Companion', price: 0, lvl: 1, desc: 'Travelling light.' },
  { id: 'raven', slot: 'pet', name: 'Tower Raven', price: 80, lvl: 2, desc: 'Keeps watch from your shoulder.' },
  { id: 'owl', slot: 'pet', name: 'Clockwork Owl', price: 150, lvl: 4, desc: 'Ticks softly. Never forgets a deadline.' },
  { id: 'bulldog', slot: 'pet', name: 'Regimental Bulldog', price: 200, lvl: 6, desc: 'Fiercely loyal. Snores.' },
];
export const itemsFor = (slot) => ITEMS.filter((i) => i.slot === slot);
export const unlocksAt = (level) => ITEMS.filter((i) => i.lvl === level && i.price > 0);

/* ---------- Encouragement (gentle, never shaming) ---------- */
export const MESSAGES = {
  skirmish: [
    'A swift skirmish won, Commander!', 'Capital! The enemy retreats.',
    'Huzzah! One less foe on the field.', 'Well struck, sir. Onward!',
  ],
  campaign: [
    'The campaign is carried. Splendid work!', 'Tea and medals all round!',
    'A most respectable victory, Commander.',
  ],
  boss: [
    'THE BEAST IS SLAIN! God save the Queen!', 'Legendary! The War Office shall hear of this.',
    'A triumph for the history books!',
  ],
  step: ['A fine advance! One step closer.', 'Steady progress, Commander.', 'Small steps win great wars.'],
  focus: ['A full hour-glass of focus. Magnificent discipline!', 'The sands have run. Take a breath, you have earned it.'],
  welcome: 'No shame in a rest day, Commander. The campaign awaits whenever you are ready.',
  lowVigor: 'Vigor is low. Rest is also a victory. Perhaps a cup of tea?',
};
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

export const STEP_TEMPLATE = [
  'Survey the field: gather what you need (5 min)',
  'Take the very first small step',
  'Work one 15-minute skirmish',
  'Review and polish',
  'Finish it off and put it away',
];

/* ---------- Initial, pre-loaded save ---------- */
const mkTask = (title, tier, extra = {}) => ({
  id: uid(), title, tier, done: false, createdAt: Date.now(), steps: [], proof: false, ...extra,
});
const mkSteps = (arr) => arr.map((text) => ({ id: uid(), text, done: false, rewarded: false }));

function seedHistory() {
  const out = [];
  const plan = [[1, 3], [2, 2], [3, 0], [4, 2], [5, 1]];
  plan.forEach(([ago, n]) => {
    for (let i = 0; i < n; i++) {
      const t = Date.now() - ago * 86400000 - i * 3600000;
      const tier = i % 2 ? 'campaign' : 'skirmish';
      out.push({ t, xp: TIERS[tier].xp, gold: TIERS[tier].gold, kind: 'task', tier, minutes: 0 });
    }
    if (n) out.push({ t: Date.now() - ago * 86400000 - 7200000, xp: 10, gold: 5, kind: 'focus', tier: null, minutes: 25 });
  });
  return out;
}

export function initialState() {
  const today = dayKey();
  return {
    version: 2,
    onboarded: false,
    day: today,
    hero: {
      name: 'Commander Ashworth', base: 'gentleman', cls: 'tactician',
      skin: SKINS[1], hair: HAIRS[1], coat: COATS[0], trim: TRIMS[0],
      head: 'tophat', armor: 'tailcoat', weapon: 'cane', pet: 'none',
    },
    level: 2, xp: 45, totalXp: 175, gold: 85, hp: 82,
    streak: { count: 2, best: 2, last: dayKey(Date.now() - 86400000) },
    inventory: {
      armor: ['tailcoat'], head: ['none', 'tophat'], weapon: ['none', 'cane'], pet: ['none'],
    },
    tasks: [
      mkTask('Answer the Duchess’s pending letters (emails)', 'skirmish'),
      mkTask('Tidy the study desk', 'skirmish'),
      mkTask('Draft the Annual Report for the War Office', 'boss', {
        proof: true,
        steps: mkSteps([
          'Gather the figures', 'Sketch a rough outline', 'Write the opening paragraph', 'Review and send it off',
        ]),
      }),
      mkTask('Prepare supper provisions', 'campaign', { proof: true }),
      mkTask('Telephone the physician: book that appointment', 'skirmish'),
      mkTask('Study one chapter for the Royal Academy exam', 'campaign'),
      mkTask('Ten-minute stroll through Hyde Park', 'skirmish'),
    ],
    history: seedHistory(),
    rewards: [
      { id: uid(), name: 'A proper cup of tea and a biscuit', cost: 20 },
      { id: uid(), name: '30 minutes of a favourite show', cost: 60 },
      { id: uid(), name: 'Dessert, no questions asked', cost: 80 },
    ],
    redeemed: [],
    stats: { tasksDone: 8 },
    warLog: [
      {
        id: uid(), taskId: null, title: 'Deliver the dispatches to Whitehall', tier: 'campaign',
        t: Date.now() - 86400000 - 5400000, xp: 40, gold: 25, hasImage: false, sample: true,
      },
    ],
    shield: initialShield(),
    advisor: {
      messages: [],
      // provider 'groq' + empty model = the free default (openai/gpt-oss-120b); see agent/llmAgent.js
      config: { mode: 'local', provider: 'groq', endpoint: '', model: '' },
    },
    settings: { sound: true, calm: false, focusMinutes: 25, proofTiers: ['boss'] },
  };
}

export function initialShield() {
  return {
    enabled: true,
    goalType: 'quests',
    goalValue: 3,
    apps: APP_PRESETS.slice(0, 4).map((a) => ({ ...a, id: uid() })),
    tabGuard: true,
    lockDuringFocus: true,
    liftedDay: null,
    passes: { day: null, used: 0, until: 0 },
    leaves: [],
  };
}

/* ---------- World / Kingdom ---------- */
export const STAGES = [
  { lvl: 1, name: 'Canvas Encampment', blurb: 'Striped tents and a lot of optimism.' },
  { lvl: 3, name: 'Timber Garrison', blurb: 'Sturdy halls with lit windows.' },
  { lvl: 5, name: 'Stone Fortress', blurb: 'Grey stone, slate roofs and flags.' },
  { lvl: 8, name: 'Royal Citadel', blurb: 'Gold trim and banners on every wall.' },
];
export const stageFor = (level) => STAGES.reduce((s, st, i) => (level >= st.lvl ? i : s), 0);
export const TERRITORIES = [
  { id: 'harbour', name: 'The Harbour', lvl: 3, blurb: 'Supply ships arrive with the tide. The lighthouse keeps watch.' },
  { id: 'clock', name: 'Clocktower Quarter', lvl: 5, blurb: 'The great clock reminds everyone that small steps add up.' },
  { id: 'palace', name: 'Royal Palace', lvl: 8, blurb: 'Her Majesty has heard of your campaign. Splendid!' },
];
export const MAX_TORCHES = 4;
export const MAX_ALLIES = 6;
export const VICTORIES_PER_ALLY = 3;

/* ---------- Focus Shield ---------- */
export const APP_CATEGORIES = {
  social: { label: 'Social', color: '#F59BB8' },
  video: { label: 'Video', color: '#EE4D63' },
  games: { label: 'Games', color: '#B9A0E0' },
  news: { label: 'News', color: '#8FD3F4' },
  shopping: { label: 'Shopping', color: '#FFC24B' },
  other: { label: 'Other', color: '#A6DDB0' },
};
// `target` is what a native blocker would match: an Android package, an iOS selection, or a web domain.
export const APP_PRESETS = [
  { name: 'Social Media', category: 'social', target: 'instagram.com, facebook.com' },
  { name: 'YouTube', category: 'video', target: 'youtube.com' },
  { name: 'Mobile Games', category: 'games', target: 'games' },
  { name: 'Short Videos', category: 'video', target: 'tiktok.com' },
  { name: 'Reddit', category: 'social', target: 'reddit.com' },
  { name: 'News Feeds', category: 'news', target: 'news' },
  { name: 'Online Shops', category: 'shopping', target: 'amazon.com' },
  { name: 'X / Twitter', category: 'social', target: 'x.com' },
];
export const SHIELD_GOALS = {
  quests: { label: 'Complete daily quests', unit: 'quests', step: 1, min: 1, max: 10 },
  gold: { label: 'Earn gold today', unit: 'gold', step: 10, min: 10, max: 500 },
  xp: { label: 'Earn XP today', unit: 'XP', step: 25, min: 25, max: 600 },
};
export const PASS = { cost: 25, minutes: 10, perDay: 2 };

export function todayTotals(history, day = dayKey()) {
  const t = { quests: 0, gold: 0, xp: 0, steps: 0, focus: 0 };
  history.forEach((h) => {
    if (dayKey(h.t) !== day) return;
    t.gold += h.gold;
    t.xp += h.xp;
    t.focus += h.minutes || 0;
    if (h.kind === 'task') t.quests += 1;
    if (h.kind === 'step') t.steps += 1;
  });
  return t;
}

/** Everything the UI needs to know about today's lockdown. */
export function shieldStatus(g, now = Date.now()) {
  const sh = g.shield;
  const totals = todayTotals(g.history);
  const progress = totals[sh.goalType] || 0;
  const met = progress >= sh.goalValue;
  const today = dayKey(now);
  const passUsed = sh.passes.day === today ? sh.passes.used : 0;
  const passActive = sh.passes.until > now;
  const leavesToday = sh.leaves.filter((l) => dayKey(l.t) === today);
  return {
    enabled: sh.enabled,
    progress, goal: sh.goalValue, met, passActive, passUntil: sh.passes.until,
    passesLeft: Math.max(0, PASS.perDay - passUsed),
    locked: sh.enabled && !met && !passActive,
    leavesToday: leavesToday.length,
    awayMs: leavesToday.reduce((a, l) => a + l.ms, 0),
  };
}

export const msToMidnight = (now = Date.now()) => {
  const d = new Date(now);
  d.setHours(24, 0, 0, 0);
  return d.getTime() - now;
};
export const fmtDuration = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const p = (n) => String(n).padStart(2, '0');
  return h ? `${h}:${p(m)}:${p(sec)}` : `${p(m)}:${p(sec)}`;
};
export const fmtAway = (ms) => {
  const s = Math.round(ms / 1000);
  return s >= 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${s}s`;
};
