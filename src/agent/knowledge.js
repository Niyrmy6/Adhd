// App guide for the Quartermaster. The local agent matches questions against these
// entries, and the LLM receives APP_RULES so both explain the app the same way.
import { FOCUS_REWARD, LEVEL_UP_GOLD, PASS, STEP_REWARD, TIERS } from '../lib/data';

const T = TIERS;

export const APP_RULES = `
Ironclad Quest is a Victorian pixel-art task app for people with ADHD.
Quest tiers (energy-based, no deadlines):
- skirmish = "Quick Skirmish": 5-15 min, low energy, +${T.skirmish.xp} XP, +${T.skirmish.gold} gold.
- campaign = "Standard Campaign": 30-60 min, medium energy, +${T.campaign.xp} XP, +${T.campaign.gold} gold.
- boss = "Boss Battle": deep work / hard task, high energy, +${T.boss.xp} XP, +${T.boss.gold} gold.
Micro-steps: any quest can have steps; each first tick gives +${STEP_REWARD.xp} XP, +${STEP_REWARD.gold} gold.
Focus Mode shows ONE quest with an hourglass timer (5/15/25/50 min); a finished session gives +${FOCUS_REWARD.xp} XP, +${FOCUS_REWARD.gold} gold.
Leveling up gives +${LEVEL_UP_GOLD} gold, a new rank, refills Vigor and unlocks Armory gear. The World camp upgrades at levels 3, 5 and 8.
Gold buys cosmetic gear in the Armory and user-defined real-life rewards.
Quest Proof: a quest can require a photo (camera or upload) before it pays out; proofs are kept in the Victory Scroll in the War Room.
Focus Shield: a daily goal (quests, gold or XP) keeps listed distracting apps "under siege" until met; a ${PASS.minutes}-min parley costs ${PASS.cost} gold (max ${PASS.perDay}/day). On the web it is a reminder (browsers cannot block apps); a native wrapper can block for real.
Streaks forgive up to 3 missed days. Vigor is an energy meter that refills every morning; nothing is ever lost for a missed day.
Tone: warm, brief, encouraging, Victorian flavour, never guilt or lecture.`.trim();

export const KB = [
  {
    id: 'xp',
    keys: ['xp', 'experience', 'level', 'rank', 'unlock', 'gear', 'promot'],
    text: `Every quest pays XP and gold:
- Quick Skirmish: +${T.skirmish.xp} XP, +${T.skirmish.gold} gold
- Standard Campaign: +${T.campaign.xp} XP, +${T.campaign.gold} gold
- Boss Battle: +${T.boss.xp} XP, +${T.boss.gold} gold
- Each micro-step: +${STEP_REWARD.xp} XP, +${STEP_REWARD.gold} gold
Fill the XP bar to level up: you get +${LEVEL_UP_GOLD} gold, a new rank, full Vigor, and new gear appears in the Armory. Your camp in the World tab upgrades at levels 3, 5 and 8.`,
  },
  {
    id: 'gold',
    keys: ['gold', 'coin', 'armory', 'armoury', 'shop', 'buy', 'reward', 'spend', 'treat'],
    text: `Gold is for spending, guilt-free:
- **Armory → gear**: armour, headgear, weapons and companions for your hero. Some need a minimum level.
- **Armory → Rewards**: add your own real-life treats (a show, dessert, a walk) and redeem them with gold.
- **Focus Shield parley**: ${PASS.cost} gold buys a ${PASS.minutes}-minute break from the lockdown, up to ${PASS.perDay} a day.`,
  },
  {
    id: 'focus',
    keys: ['focus mode', 'focus', 'pomodoro', 'timer', 'hourglass', 'one task', 'one quest', 'single'],
    text: `Focus Mode hides the whole list and shows **one quest** with an hourglass.
- Turn it on with the **Focus Mode** button on the Quests tab, or tap **Focus** on any quest card.
- Pick 5, 15, 25 or 50 minutes and press **Begin focus**. A finished session pays +${FOCUS_REWARD.xp} XP and +${FOCUS_REWARD.gold} gold, then offers a 5-minute break.
- Not feeling this one? **Pick another quest** swaps it, no penalty.
- While the hourglass runs, the Focus Shield goes up and the tab sentry notices if you wander off.`,
  },
  {
    id: 'shield',
    keys: ['focus shield', 'shield', 'lock', 'block', 'siege', 'lockdown', 'distract', 'parley', 'social media', 'youtube', 'apps'],
    text: `The Focus Shield keeps distractions behind the gate until you've earned them:
- In the **Shield** tab, choose a daily goal (e.g. 3 quests or 100 gold) and list your distracting apps.
- Until the goal is met, tapping a listed app shows the **Royal Lockdown** screen with your progress.
- Need a breather? A **parley** costs ${PASS.cost} gold for ${PASS.minutes} minutes (${PASS.perDay} a day).
- The siege lifts for the day once you hit the goal, and resets at midnight.
In a browser it's a strong nudge, since websites can't block other apps. Wrapped as an Android or iOS app, it can block them for real.`,
  },
  {
    id: 'proof',
    keys: ['quest proof', 'proof', 'photo', 'camera', 'picture', 'verify', 'verified', 'seal', 'victory scroll', 'war log'],
    text: `Quest Proof makes a quest pay out only after you show a photo:
- Tap **Proof** on a quest card to switch it on, or auto-enable it per tier in Settings.
- When you complete it, take a photo or upload one. A wax "Verified" seal is stamped, then you get the XP and gold.
- Your proofs live in the **Victory Scroll** in the War Room. Photos never leave this device.
It's handy for tasks you tend to "almost" finish, like tidying or cooking.`,
  },
  {
    id: 'world',
    keys: ['world', 'kingdom', 'map', 'camp', 'building', 'torch', 'soldier', 'ally', 'allies', 'territor'],
    text: `The World tab is your camp:
- **Buildings** go from tents to timber, stone, then a gold citadel at levels 3, 5 and 8.
- **Torches** light one per quest finished today.
- **Soldiers** join, one per 3 victories.
- **Territories** clear their fog at levels 3, 5 and 8.
Tap a building and your hero marches there: Barracks for quests, Watchtower for focus, Siege Gate for the shield.`,
  },
  {
    id: 'streak',
    keys: ['streak', 'missed', 'miss a day', 'skip', 'guilt', 'behind', 'failed', 'punish'],
    text: `Nothing here punishes you for a rough day:
- Streaks forgive up to 3 missed days. After a longer break, they only halve, never reset to zero.
- Vigor refills every morning.
- XP, gold, gear and your camp are never taken away.
Come back whenever you're ready. One Quick Skirmish counts.`,
  },
  {
    id: 'vigor',
    keys: ['vigor', 'vigour', 'health', 'stamina', 'hp', 'energy bar'],
    text: `Vigor is a gentle energy meter, not a punishment:
- Quests spend a little (bigger quests spend more).
- Tea in the Hero tab, redeeming a reward, or levelling up restores it.
- It refills fully every morning and never blocks you from doing anything.
If it's low, that's a hint to pick a Quick Skirmish or take a break.`,
  },
  {
    id: 'steps',
    keys: ['step', 'micro', 'break down', 'breakdown', 'split', 'sub-task', 'subtask', 'big task', 'boss battle'],
    text: `Micro-steps turn a scary quest into a staircase:
- Tap **Break down** on a quest card, then add tiny steps or use **Suggest a battle plan**.
- Each step pays +${STEP_REWARD.xp} XP the first time you tick it, so progress feels good even before the quest is done.
- A good step starts with a verb and takes under 15 minutes: "Open the document and write the title" beats "Start report".
Tell me a big task and I'll split it for you.`,
  },
  {
    id: 'advisor',
    keys: ['quartermaster', 'advisor', 'you do', 'who are you', 'ai', 'api key', 'llm', 'model', 'help me'],
    text: `I'm your Quartermaster. I can:
- **Sort a brain dump**: paste everything on your mind and I'll turn it into tagged quests with micro-steps and a sensible order.
- **Break down a Boss Battle** into small steps.
- **Pick a first move** when energy is low.
- **Explain** XP, gold, Focus Mode, the Shield and Quest Proof.
I work offline with built-in rules. Connect an AI model in my settings (the gear icon) for smarter sorting.`,
  },
];

/** Best matching guide entries for a question (max 2). */
export function answerGuide(text) {
  const q = text.toLowerCase();
  // A phrase key ("focus shield") consumes its words so "focus" alone doesn't also score.
  const scored = KB.map((e) => {
    let rest = q;
    let score = 0;
    [...e.keys].sort((a, b) => b.length - a.length).forEach((k) => {
      if (rest.includes(k)) {
        score += k.includes(' ') ? 3 : 2;
        rest = rest.split(k).join(' ');
      }
    });
    return { e, score: score - (e.id === 'focus' && /focus shield/.test(q) && !/focus mode/.test(q) ? 2 : 0) };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
  return scored.slice(0, 2).map((x) => x.e);
}
