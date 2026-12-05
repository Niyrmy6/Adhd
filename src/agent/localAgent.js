// Offline Quartermaster: deterministic rules, no network. Used out of the box and as the
// fallback whenever an LLM is not configured or fails.
import { TIERS, uid } from '../lib/data';
import { answerGuide } from './knowledge';
import { normalizeQuest } from './schema';

/* ------------------------------------------------------------------ */
/* 1. Splitting a brain dump into candidate items                       */
/* ------------------------------------------------------------------ */

// Verbs that start a new item when they follow "and" / "then".
const VERBS = [
  'reply', 'respond', 'answer', 'email', 'text', 'message', 'call', 'phone', 'ring', 'fix', 'debug', 'deploy',
  'write', 'draft', 'finish', 'start', 'send', 'submit', 'clean', 'tidy', 'wash', 'vacuum', 'hoover', 'do',
  'buy', 'get', 'pick', 'order', 'shop', 'study', 'read', 'revise', 'review', 'learn', 'practice', 'practise',
  'book', 'schedule', 'cancel', 'renew', 'pay', 'file', 'sort', 'organise', 'organize', 'cook', 'make', 'prep',
  'plan', 'prepare', 'go', 'walk', 'run', 'exercise', 'update', 'build', 'research', 'apply', 'return', 'post',
  'water', 'feed', 'take', 'put', 'check', 'print', 'sign', 'fill', 'declutter', 'laundry', 'dishes', 'meet',
];
const VERB_RE = VERBS.join('|');

// Feelings and noise are acknowledged, not turned into quests.
const MOODS = [
  { re: /\b(over ?whelm\w*|too much|drowning|swamped)\b/i, flag: 'overwhelmed' },
  { re: /\b(tired|exhausted|no energy|low energy|drained|knackered|sleepy|fatigued?)\b/i, flag: 'low' },
  { re: /\b(stress\w*|anxious|anxiety|panic\w*|worried|freaking out)\b/i, flag: 'stressed' },
  { re: /\b(can'?t focus|distracted|scattered|brain fog|foggy)\b/i, flag: 'scattered' },
  { re: /\b(burn(ed|t)? out|burnout)\b/i, flag: 'low' },
];
const MOOD_ANY = new RegExp(MOODS.map((m) => m.re.source).join('|'), 'gi');
const VERB_TEST = new RegExp(`\\b(${VERB_RE})\\b`, 'i');
const FILLER = [
  /^(and|also|then|plus|oh|um+|uh+|ok(ay)?|so|but|like|maybe|probably|honestly|basically|i guess)\b[\s,]*/i,
  /^(i|we)\s+(really\s+)?(need|have|must|should|gotta|got to|want|ought)\s+(to\s+)?/i,
  /^(need|have|must|should|gotta|got to|want)\s+(to\s+)?/i,
  /^(i'?ll|i will|i'?m going to|going to|gonna|remember to|don'?t forget to|must remember to|try to)\s+/i,
  /^(to)\s+/i,
  /^(the|a)\s+(thing|stuff)\s+(about|with)\s+/i,
];
const TRAILING = /[\s,.;:!?-]*(asap|today|tonight|tomorrow|this week|at some point|somehow|lol|ugh+|argh+|!+)?[\s,.;:!?-]*$/i;

function cleanItem(raw) {
  let s = raw.trim();
  for (let i = 0; i < 4; i++) {
    const before = s;
    FILLER.forEach((re) => { s = s.replace(re, ''); });
    if (s === before) break;
  }
  s = s.replace(TRAILING, '').replace(/\s+/g, ' ').trim();
  return s;
}

/** Returns { items: string[], moods: Set<string>, dropped: string[] } */
export function splitBrainDump(text) {
  const moods = new Set();
  const dropped = [];
  MOODS.forEach((m) => { if (m.re.test(text)) moods.add(m.flag); });

  const parts = text
    .replace(/\r/g, '')
    // bullets and numbering become separators
    .replace(/(^|\n)\s*(?:[-*•▪◦]|\d+[.)])\s+/g, '\n')
    .split(/\n|;|,|\s+\/\s+|\.\s+|\.$|\b(?:and then|after that|plus|also)\b/i)
    // split "x and <verb> y" but keep "salt and pepper"
    .flatMap((p) => p.split(new RegExp(`\\s+(?:and|&|then|or)\\s+(?=(?:${VERB_RE})\\b)`, 'i')));

  const items = [];
  parts.forEach((p) => {
    const raw = (p || '').trim();
    if (!raw) return;
    const isMood = MOODS.some((m) => m.re.test(raw));
    let cleaned = cleanItem(raw.replace(/\b(totally|so|very|really|completely|kind of|kinda)\b/gi, ' '));
    if (isMood) {
      // "tired but need to do laundry" keeps the task; "totally overwhelmed" is only a feeling
      const withoutMood = cleanItem(cleaned.replace(MOOD_ANY, ' ').replace(/^[\s\W]*(but|and|so|i'?m|i am|feeling|feel)\b/i, ''));
      if (!VERB_TEST.test(withoutMood)) {
        dropped.push(raw);
        return;
      }
      cleaned = withoutMood;
    }
    if (cleaned.length < 3 || /^(i'?m|i am|feel|feeling|help|idk|stuff|things|everything)\b/i.test(cleaned)) {
      if (cleaned) dropped.push(raw);
      return;
    }
    items.push(cleaned);
  });

  // de-duplicate (case-insensitive)
  const seen = new Set();
  return {
    items: items.filter((i) => { const k = i.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; }),
    moods,
    dropped,
  };
}

/* ------------------------------------------------------------------ */
/* 2. Classifying an item: tier, micro-steps, proof, focus, reason      */
/* ------------------------------------------------------------------ */

const RULES = [
  {
    id: 'code',
    re: /\b(bug|debug|code|coding|deploy|refactor|feature|pull request|\bpr\b|merge|api|website|app\b|script|server|crash|error)\b/i,
    tier: 'boss',
    steps: (t) => [
      'Write down exactly what goes wrong (2 min)',
      'Reproduce it once on purpose',
      'Find the file or function where it happens',
      'Make the smallest possible fix',
      'Test it, then commit with a clear message',
    ],
    focus: 25,
    why: 'Coding work hides surprises, so each step has its own finish line.',
  },
  {
    id: 'writing',
    re: /\b(report|essay|thesis|dissertation|paper|article|blog|presentation|slides|deck|proposal|application|cover letter|cv|resume|résumé|chapter \d+ draft|write up|writeup)\b/i,
    tier: 'boss',
    steps: () => [
      'Open a blank document and type the title',
      'Brain-dump bullet points for 10 minutes, no editing',
      'Turn the strongest bullet into one paragraph',
      'Rough-draft the rest (messy is fine)',
      'Polish once, then send or submit',
    ],
    focus: 25,
    why: 'Blank pages are the hardest part, so the first step is just typing a title.',
  },
  {
    id: 'admin',
    re: /\b(tax(es)?|budget|bills?|invoice|insurance|paperwork|forms?|bank|accounts?|expenses?|receipts?|visa|passport|pension)\b/i,
    tier: 'boss',
    steps: () => [
      'Gather every paper or login you need in one place',
      'Do the single easiest section first',
      'Work one 15-minute skirmish on the rest',
      'Double-check numbers and names',
      'Submit, then file the confirmation',
    ],
    focus: 25,
    why: 'Admin feels endless, so the first step is only gathering the papers.',
  },
  {
    id: 'study',
    re: /\b(study|studying|revise|revision|chapter|exam|test|quiz|homework|assignment|coursework|lecture|course|learn|flashcards?|textbook|module)\b/i,
    tier: (t) => (/\b(exam|assignment|coursework|whole|all)\b/i.test(t) ? 'boss' : 'campaign'),
    steps: () => [
      'Put phone away, open the book or notes',
      'Skim headings and pictures (5 min)',
      'Read the first section only',
      'Write 3 bullet notes from memory',
      'Quiz yourself on one question',
    ],
    focus: 25,
    why: 'Study goes better in small sections with a quick recall step at the end.',
  },
  {
    id: 'laundry',
    re: /\b(laundry|washing machine|ironing|fold(ing)? clothes|do (a )?wash)\b/i,
    tier: 'campaign',
    steps: () => ['Gather everything into one basket', 'Start the wash (set a phone reminder)', 'Move it to dry or hang it up', 'Fold and put away one pile'],
    focus: null,
    why: 'Laundry is mostly waiting, so a reminder stops it sitting damp in the machine.',
  },
  {
    id: 'clean',
    re: /\b(clean|cleaning|tidy|tidying|declutter|organi[sz]e (my|the)|dishes|wash(ing)? up|vacuum|hoover|mop|dust|bins?|trash|rubbish|bathroom|kitchen|bedroom|room|desk|wardrobe|closet)\b/i,
    tier: (t) => (/\b(house|apartment|flat|garage|whole|entire|kitchen|bathroom|bedroom|room|wardrobe|closet)\b/i.test(t) ? 'campaign' : 'skirmish'),
    steps: (t, tier) => (tier === 'skirmish' ? [] : [
      'Set a timer and put on music',
      'Bin anything that is obviously rubbish',
      'Put away just the things that have a home',
      'Wipe the main surface',
      'Take a quick victory photo',
    ]),
    proof: true,
    focus: 15,
    why: 'You can see the result, so photo proof makes the win feel real.',
  },
  {
    id: 'groceries',
    re: /\b(groceries|grocery|food shop|supermarket|food shopping|weekly shop)\b/i,
    tier: 'campaign',
    steps: () => [
      'Check the fridge and cupboards (3 min)',
      'Write the list on your phone',
      'Go to the shop or order online',
      'Put everything away',
    ],
    proof: true,
    why: 'Making a list first means one trip, not three.',
  },
  {
    id: 'cook',
    re: /\b(cook|cooking|meal ?prep|dinner|lunch|breakfast|bake|recipe|supper)\b/i,
    tier: 'campaign',
    steps: () => ['Pick one simple recipe', 'Get the ingredients out on the counter', 'Cook it', 'Clean as you go'],
    proof: true,
    why: 'Getting ingredients out is the step that gets you moving.',
  },
  {
    id: 'shop',
    re: /\b(buy|order|pick up|collect|return|purchase|get (a|some|new|the))\b/i,
    tier: 'skirmish',
    steps: () => [],
    why: 'One purchase or errand is a quick, concrete win.',
  },
  {
    id: 'comms',
    re: /\b(reply|respond|answer|email|e-mail|emails|inbox|text|message|dm|slack|whatsapp|call|phone|ring|voicemail|letter)\b/i,
    tier: (t) => (/\b(emails|inbox|all (my )?messages|backlog)\b/i.test(t) ? 'campaign' : 'skirmish'),
    steps: (t, tier) => (tier === 'campaign' ? [
      'Archive anything you do not need to answer',
      'Reply to the 3 quickest ones',
      'Reply to the most important one',
      'Flag the rest for tomorrow',
    ] : []),
    focus: (t, tier) => (tier === 'campaign' ? 15 : null),
    why: 'A short message is the fastest way to get momentum.',
  },
  {
    id: 'appointments',
    re: /\b(book|schedule|appointment|dentist|doctor|gp|vet|haircut|reservation|cancel|renew|subscription|pay|rsvp)\b/i,
    tier: 'skirmish',
    steps: () => [],
    why: 'A quick call or form, best done before you can talk yourself out of it.',
  },
  {
    id: 'move',
    re: /\b(gym|workout|work out|exercise|yoga|run|jog|walk|stretch|swim|cycle|bike)\b/i,
    tier: (t) => (/\b(gym|workout|work out|run|swim|cycle)\b/i.test(t) ? 'campaign' : 'skirmish'),
    steps: () => [],
    proof: true,
    why: 'Movement gives energy back, so it is a good second quest.',
  },
];

const BIG_HINT = /\b(project|whole|entire|everything|all of|plan|overhaul|launch|move house|moving|wedding|renovat\w*)\b/i;

function titleCase(s) {
  const t = s.replace(/\s+/g, ' ').trim();
  return t ? t[0].toUpperCase() + t.slice(1) : t;
}

/** Classify one cleaned item into a PlannedQuest. */
export function classifyItem(text, { forceBoss = false } = {}) {
  const rule = RULES.find((r) => r.re.test(text));
  let tier = rule ? (typeof rule.tier === 'function' ? rule.tier(text) : rule.tier) : (BIG_HINT.test(text) || text.split(' ').length > 9 ? 'boss' : 'campaign');
  if (forceBoss) tier = 'boss';
  let steps = rule && rule.steps ? rule.steps(text, tier) : [];
  if (tier === 'boss' && steps.length === 0) {
    steps = [
      'Write down what "done" looks like in one sentence',
      'List the parts on paper (5 min)',
      'Do the smallest part first',
      'Work one 25-minute focus session on the next part',
      'Review what is left and plan the next step',
    ];
  }
  const focus = rule && rule.focus !== undefined
    ? (typeof rule.focus === 'function' ? rule.focus(text, tier) : rule.focus)
    : (tier === 'boss' ? 25 : null);

  let reason;
  if (rule) reason = rule.why;
  else if (tier === 'boss') reason = 'This sounds big, so I split it into small steps.';
  else reason = "I wasn't sure how long this takes, so I made it a Standard Campaign. Tap the badge to change it.";
  if (steps.length && tier === 'boss') reason += ` ${steps.length} micro-steps at +5 XP each.`;

  return normalizeQuest({
    title: titleCase(text),
    tier,
    steps,
    proof: !!(rule && rule.proof),
    focusMinutes: tier === 'skirmish' ? null : focus,
    reason,
  });
}

/* ------------------------------------------------------------------ */
/* 3. Ordering                                                          */
/* ------------------------------------------------------------------ */

/**
 * Normal energy: one quick win, then the hardest thing while fresh, then alternate.
 * Low energy: everything light first; Boss Battles last, flagged for a better day.
 */
export function orderQuests(quests, energy) {
  const by = (tier) => quests.filter((q) => q.tier === tier);
  const sk = by('skirmish');
  const ca = by('campaign');
  const bo = by('boss');
  if (energy === 'low') return [...sk, ...ca, ...bo];
  const out = [];
  if (sk.length) out.push(sk.shift());
  if (bo.length) out.push(bo.shift());
  while (sk.length || ca.length) {
    if (ca.length) out.push(ca.shift());
    if (sk.length) out.push(sk.shift());
  }
  return [...out, ...bo];
}

/* ------------------------------------------------------------------ */
/* 4. Intents                                                           */
/* ------------------------------------------------------------------ */

const GUIDE_RE = /\b(how (do|does|can|to)|what (is|are|does|do)|why|explain|where (is|do)|can i|tell me about|help with)\b|\?$/i;
const FEATURE_RE = /\b(xp|gold|level|armou?ry|shop|reward|focus|shield|lock|block|siege|parley|proof|photo|camera|seal|world|kingdom|map|streak|vigou?r|step|quartermaster|advisor|api key|llm)\b/i;
const BREAKDOWN_RE = /\b(break\s*(it|this|that)?\s*down|breakdown|split (it|this|up)?|too big|boss battle|chunk|stuck on|where do i even start with)\b/i;
const LOW_RE = /\b(low energy|no energy|tired|exhausted|drained|what should i do first|where (do|should) i start|what first|can'?t start|cannot start|stuck|unmotivated|no motivation|knackered|burn(ed|t)? out)\b/i;
const DUMP_CHIP_RE = /^organi[sz]e my (messy )?brain ?dump\.?$/i;
const HELLO_RE = /^(hi|hello|hey|good (morning|afternoon|evening)|greetings|howdy|yo)\b[!.\s]*$/i;

const msg = (fields) => ({
  id: uid(), role: 'agent', t: Date.now(), source: 'local',
  text: '', explanation: [], quests: [], actions: [], suggestions: [], ...fields,
});

const EXAMPLE_DUMP = 'need to reply to email, fix bug in project, clean desk, buy groceries, study chapter 4, totally overwhelmed';

function organize(text, ctx, { forceBoss = false } = {}) {
  const { items, moods, dropped } = splitBrainDump(text);
  if (!items.length) {
    return msg({
      text: moods.size
        ? "That sounds heavy, Commander. You don't need to fix everything today. When you're ready, list whatever's on your mind, even half-sentences, and I'll sort it."
        : "I couldn't find any tasks in that. Try listing them with commas or new lines, like: email the landlord, clean desk, study chapter 4.",
      suggestions: ["I'm low energy—what should I do first?", 'Show me an example'],
    });
  }

  const energy = moods.has('low') || (ctx.hp !== undefined && ctx.hp < 35) || ctx.energy === 'low' ? 'low' : 'normal';
  const classified = items.map((i) => classifyItem(i, { forceBoss: forceBoss && items.length === 1 }));
  const quests = orderQuests(classified, energy);

  // explain the plan
  const explanation = [];
  const first = quests[0];
  if (energy === 'low') {
    explanation.push('Your energy sounds low, so light quests come first and Boss Battles wait at the end. Save those for a better day.');
  } else if (first.tier === 'skirmish') {
    explanation.push(`"${first.title}" goes first: it's a quick win, and that first tick makes starting the next one easier.`);
  }
  const boss = quests.find((q) => q.tier === 'boss');
  if (boss && energy !== 'low') explanation.push(`"${boss.title}" comes early while you're fresh, split into ${boss.steps.length} small steps so it's less daunting.`);
  quests.filter((q) => q.tier !== 'boss' && q.steps.length).forEach((q) => explanation.push(`"${q.title}" has ${q.steps.length} steps so you always know the next move.`));
  const proofs = quests.filter((q) => q.proof);
  if (proofs.length) explanation.push(`Photo proof is on for ${proofs.map((q) => `"${q.title}"`).join(', ')} because you can see when they're done. Switch it off if you like.`);
  if (dropped.length) explanation.push(`I left out "${dropped.slice(0, 2).join('", "')}". That's a feeling, not a task, and it's noted.`);

  if (quests.length === 1) {
    const q = quests[0];
    return msg({
      text: `Here's that as a ${TIERS[q.tier].name}${q.steps.length ? ` with ${q.steps.length} micro-steps` : ''}. Add it to the board when you're ready.`,
      explanation: dropped.length ? [`I left out "${dropped[0]}". That's a feeling, not a task, and it's noted.`] : [],
      quests,
      suggestions: ['Organize my messy brain dump', 'How does Focus Mode work?'],
    });
  }

  const plural = (name, n) => (n > 1 ? `${name}${/h$/.test(name) ? 'es' : 's'}` : name);
  const counts = ['skirmish', 'campaign', 'boss'].map((t) => [t, quests.filter((q) => q.tier === t).length]).filter(([, n]) => n);
  const summary = counts.map(([t, n]) => `${n} ${plural(TIERS[t].name, n)}`).join(', ');

  let opening = `Right then, Commander. I've sorted that into ${quests.length} quests: ${summary}.`;
  if (moods.has('overwhelmed') || moods.has('stressed')) opening = `Deep breath, Commander. It looks like a lot, but it's only ${quests.length} quests: ${summary}.`;
  const next = quests.length > 3
    ? ` You don't need all ${quests.length} today. Start with the first three and the rest can wait.`
    : ' Add them to the board and start with the first one.';

  return msg({
    text: opening + next,
    explanation,
    quests,
    suggestions: ["I'm low energy—what should I do first?", 'How does Focus Mode work?'],
  });
}

function lowEnergy(ctx) {
  const open = (ctx.tasks || []).filter((t) => !t.done);
  const light = open.filter((t) => t.tier === 'skirmish').slice(0, 3);
  if (!open.length) {
    return msg({
      text: "Your board is empty, which is a fine place to be. If something's nagging at you, tell me and I'll make it a quest. If not, rest is a victory too.",
      suggestions: ['Organize my messy brain dump'],
    });
  }
  const pick = light[0] || open.slice().sort((a, b) => TIERS[a.tier].energy - TIERS[b.tier].energy)[0];
  const text = `Low-energy plan, Commander. Small and kind:
- Get a glass of water or a cup of tea first (2 min).
- Do **${pick.title}**. Set a 5-minute hourglass. You're allowed to stop when it ends.
- If you feel like more after that, ${light[1] ? `**${light[1].title}** is another quick one.` : 'pick any Quick Skirmish.'}
Skip the Boss Battles today. They'll keep.`;
  const actions = [{ key: uid(), type: 'focus', taskId: pick.id, taskTitle: pick.title }];
  if (light[1]) actions.push({ key: uid(), type: 'focus', taskId: light[1].id, taskTitle: light[1].title });
  return msg({
    text,
    actions,
    explanation: ctx.hp !== undefined && ctx.hp < 35 ? [`Your Vigor is ${Math.round(ctx.hp)}/100. Tea in the Hero tab tops it up.`] : [],
    suggestions: ['How does Focus Mode work?'],
  });
}

function breakdown(text, ctx) {
  // "break down: write my thesis" or "break down write my thesis"
  const target = text
    .replace(new RegExp(BREAKDOWN_RE.source, 'gi'), ' ')
    .replace(/\b(boss battles?|a|an|my|the|hard|big|scary|this|that|for me|please|into steps|into|steps|help me|can you|could you)\b/gi, ' ')
    .replace(/^[\s:,-]+|[\s:,.?!-]+$/g, '')
    .trim();
  if (target.length > 3 && /[a-z]{3}/i.test(target)) {
    const q = classifyItem(cleanItem(target), { forceBoss: true });
    return msg({
      text: `Here is "${q.title}" as a Boss Battle with ${q.steps.length} micro-steps. Each one takes under 15 minutes.`,
      quests: [q],
      explanation: ['Each step starts with a verb so you know exactly what to do first.', 'Each step pays +5 XP the first time you tick it, so progress shows before the battle is won.', 'If a step still feels too big, tell me and I will split it again.'],
      suggestions: ['How does Focus Mode work?'],
    });
  }
  const bosses = (ctx.tasks || []).filter((t) => !t.done && t.tier === 'boss');
  const bare = bosses.filter((t) => !t.steps || t.steps.length === 0);
  if (bare.length) {
    const actions = bare.slice(0, 3).map((t) => ({
      key: uid(), type: 'addSteps', taskId: t.id, taskTitle: t.title, steps: classifyItem(t.title, { forceBoss: true }).steps,
    }));
    return msg({
      text: `You have ${bare.length} Boss Battle${bare.length > 1 ? 's' : ''} without a battle plan. Here are steps you can add right onto ${bare.length > 1 ? 'them' : 'it'}:`,
      actions,
      suggestions: ["I'm low energy—what should I do first?"],
    });
  }
  if (bosses.length) {
    return msg({
      text: `Your Boss Battles already have battle plans. To split something new, type it like: **break down: write the annual report**.`,
      suggestions: ['Break down: plan my house move'],
    });
  }
  return msg({
    text: 'Which big task is bothering you? Type it like: **break down: write the annual report**, and I will split it into small steps.',
    suggestions: ['Break down: fix the bug in my project', 'Break down: do my taxes'],
  });
}

function guide(text) {
  const hits = answerGuide(text);
  if (!hits.length) {
    return msg({
      text: `I can help with sorting tasks and explaining the app. Try asking about:
- XP, gold and levelling up
- Focus Mode, the Focus Shield, or Quest Proof
- The World map and your camp
Or paste a messy list and I'll turn it into quests.`,
      suggestions: ['How does the Focus Shield & Quest Proof work?', 'How do XP and gold unlock gear?'],
    });
  }
  return msg({
    text: hits.map((h) => h.text).join('\n\n'),
    actions: hits.some((h) => h.id === 'shield') ? [{ key: uid(), type: 'open', target: 'shield', label: 'Open the Shield tab' }]
      : hits.some((h) => h.id === 'world') ? [{ key: uid(), type: 'open', target: 'world', label: 'Visit the World' }] : [],
    suggestions: ['Organize my messy brain dump', "I'm low energy—what should I do first?"],
  });
}

/**
 * Entry point. `ctx` = { tasks, hp, level, gold, energy }.
 * Returns an AgentMessage (see schema.js).
 */
export function runLocalAgent(input, ctx = {}) {
  const text = (input || '').trim();
  if (!text) return guide('');
  if (HELLO_RE.test(text)) {
    return msg({
      text: "Good day, Commander! I'm your Quartermaster. Pour out whatever's rattling around in your head and I'll turn it into tidy quests. Or ask me how anything here works.",
      suggestions: ['Organize my messy brain dump', "I'm low energy—what should I do first?"],
    });
  }
  if (DUMP_CHIP_RE.test(text)) {
    return msg({
      text: "Pour it all out, Commander. Messy is perfect: half-sentences, feelings, everything. Separate things with commas or new lines and I'll sort them into quests.",
      suggestions: ['Show me an example'],
    });
  }
  if (/^show me an example\.?$/i.test(text)) return organize(EXAMPLE_DUMP, ctx);

  const { items } = splitBrainDump(text);
  const isQuestion = GUIDE_RE.test(text) && items.length <= 1;

  if (BREAKDOWN_RE.test(text) && !(isQuestion && FEATURE_RE.test(text) && !/:/.test(text))) return breakdown(text, ctx);
  if (LOW_RE.test(text) && items.length <= 1) return lowEnergy(ctx);
  if (isQuestion) return guide(text);
  if (items.length >= 1) return organize(text, ctx);
  return guide(text);
}
