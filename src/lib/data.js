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
  id: uid(), title, tier, done: false, createdAt: Date.now(), steps: [], ...extra,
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
    version: 1,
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
        steps: mkSteps([
          'Gather the figures', 'Sketch a rough outline', 'Write the opening paragraph', 'Review and send it off',
        ]),
      }),
      mkTask('Prepare supper provisions', 'campaign'),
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
    settings: { sound: true, calm: false, focusMinutes: 25 },
  };
}
