import { useCallback, useEffect, useRef, useState } from 'react';
import {
  FOCUS_REWARD, LEVEL_UP_GOLD, PASS, STEP_REWARD, STEP_TEMPLATE, TIERS,
  dayKey, daysBetween, initialState, uid, xpNeeded,
} from './data';
import { proofStore } from './proofStore';

const KEY = 'ironclad-quest-v1';
const clamp = (n, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));

/** New day: vigor refills for free. Nothing is ever taken away. */
function rollDay(s) {
  const today = dayKey();
  return s.day === today ? s : { ...s, day: today, hp: 100 };
}

function load() {
  const base = initialState();
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw);
      const shield = { ...base.shield, ...s.shield };
      shield.passes = { ...base.shield.passes, ...(s.shield && s.shield.passes) };
      return rollDay({
        ...base, ...s,
        version: base.version,
        hero: { ...base.hero, ...s.hero },
        settings: { ...base.settings, ...s.settings },
        inventory: { ...base.inventory, ...s.inventory },
        streak: { ...base.streak, ...s.streak },
        shield,
        advisor: {
          messages: (s.advisor && s.advisor.messages) || [],
          config: (() => {
            const c = { ...base.advisor.config, ...(s.advisor && s.advisor.config) };
            // Untouched configs from before the free default existed move to Groq.
            if (c.provider === 'openai' && !c.model && !c.endpoint) c.provider = 'groq';
            return c;
          })(),
        },
        // v1 saves: count past victories so the world starts with the right number of allies
        stats: s.stats || { tasksDone: (s.history || []).filter((h) => h.kind === 'task').length },
        tasks: (s.tasks || []).map((t) => ({ proof: false, ...t })),
      });
    }
  } catch { /* corrupted save: fall back to a fresh one */ }
  return base;
}

/** Gentle streak: missed days up to 3 are forgiven; longer gaps only halve it. */
function bumpStreak(st) {
  const today = dayKey();
  if (st.last === today) return { streak: st, welcomeBack: false };
  if (!st.last) return { streak: { count: 1, best: Math.max(1, st.best), last: today }, welcomeBack: false };
  const gap = daysBetween(st.last, today);
  const count = gap <= 3 ? st.count + 1 : Math.max(1, Math.floor(st.count / 2));
  return { streak: { count, best: Math.max(st.best, count), last: today }, welcomeBack: gap > 1 };
}

function award(s, { xp = 0, gold = 0, hp = 0, kind, tier = null, minutes = 0 }) {
  let level = s.level;
  let cur = s.xp + xp;
  const leveled = [];
  while (cur >= xpNeeded(level)) {
    cur -= xpNeeded(level);
    level += 1;
    leveled.push(level);
  }
  const { streak, welcomeBack } = bumpStreak(s.streak);
  const state = {
    ...s, level, xp: cur, totalXp: s.totalXp + xp,
    gold: s.gold + gold + leveled.length * LEVEL_UP_GOLD,
    hp: leveled.length ? 100 : clamp(s.hp + hp),
    streak,
    history: [...s.history, { t: Date.now(), xp, gold, kind, tier, minutes }].slice(-600),
  };
  return { state, leveled, welcomeBack };
}

export function useGame(onEvent) {
  const [g, setG] = useState(load);
  const ref = useRef(g);
  const evRef = useRef(onEvent);
  evRef.current = onEvent;

  useEffect(() => {
    ref.current = g;
    try { localStorage.setItem(KEY, JSON.stringify(g)); } catch { /* storage full/blocked */ }
  }, [g]);

  const commit = useCallback((next) => { ref.current = next; setG(next); }, []);
  const emit = (e) => evRef.current && evRef.current(e);
  const cur = () => rollDay(ref.current);

  const A = {
    addTasks(titles, tier = 'skirmish') {
      const s = cur();
      const proof = (s.settings.proofTiers || []).includes(tier);
      const items = titles.map((t) => t.trim()).filter(Boolean).map((title) => ({
        id: uid(), title, tier, done: false, createdAt: Date.now(), steps: [], proof,
      }));
      if (!items.length) return;
      commit({ ...s, tasks: [...items, ...s.tasks] });
      emit({ type: 'added', count: items.length });
    },

    /**
     * Quests flagged with `proof` are only rewarded once a photo is supplied.
     * Without one, this asks the UI to open the Quest Proof camera instead.
     */
    completeTask(id, pos, proof) {
      const s = cur();
      const t = s.tasks.find((x) => x.id === id);
      if (!t || t.done) return;
      if (t.proof && !(proof && proof.image)) {
        emit({ type: 'needProof', task: t, pos });
        return;
      }
      const tier = TIERS[t.tier];
      const { state, leveled, welcomeBack } = award(s, {
        xp: tier.xp, gold: tier.gold, hp: -tier.cost, kind: 'task', tier: t.tier,
      });
      state.tasks = state.tasks.map((x) =>
        x.id === id ? { ...x, done: true, doneAt: Date.now(), steps: x.steps.map((st) => ({ ...st, done: true })) } : x
      );
      state.stats = { ...state.stats, tasksDone: (state.stats.tasksDone || 0) + 1 };
      let photoSaved = false;
      if (proof && proof.image) {
        const logId = uid();
        photoSaved = proofStore.put(logId, proof.image);
        state.warLog = [
          { id: logId, taskId: t.id, title: t.title, tier: t.tier, t: Date.now(), xp: tier.xp, gold: tier.gold, hasImage: photoSaved },
          ...state.warLog,
        ].slice(0, 200);
      }
      commit(state);
      emit({
        type: 'complete', task: t, tier: t.tier, xp: tier.xp, gold: tier.gold, leveled, welcomeBack, pos,
        level: state.level, proof: !!proof, photoSaved,
      });
    },
    /* ----- Quartermaster ----- */
    /**
     * Insert advisor-planned quests (with steps, tier, proof, focus length) onto the board,
     * in the recommended order at the top. Returns { [plannedKey]: newTaskId }.
     */
    addPlannedQuests(planned) {
      const s = cur();
      const ids = {};
      const items = planned.filter((q) => q && q.title).map((q) => {
        const id = uid();
        ids[q.key] = id;
        return {
          id, title: q.title, tier: TIERS[q.tier] ? q.tier : 'campaign', done: false, createdAt: Date.now(),
          steps: (q.steps || []).map((text) => ({ id: uid(), text, done: false, rewarded: false })),
          proof: !!q.proof, focusMinutes: q.focusMinutes || null, fromAdvisor: true,
        };
      });
      if (!items.length) return ids;
      commit({ ...s, tasks: [...items, ...s.tasks] });
      emit({ type: 'added', count: items.length, source: 'advisor' });
      return ids;
    },
    advisorPush(message) {
      const s = cur();
      commit({ ...s, advisor: { ...s.advisor, messages: [...s.advisor.messages, message].slice(-40) } });
    },
    /** Patch one message; `fn` receives the old message and returns the new one. */
    advisorUpdate(id, fn) {
      const s = cur();
      commit({ ...s, advisor: { ...s.advisor, messages: s.advisor.messages.map((m) => (m.id === id ? fn(m) : m)) } });
    },
    advisorClear() { const s = cur(); commit({ ...s, advisor: { ...s.advisor, messages: [] } }); },
    setAdvisorConfig(patch) { const s = cur(); commit({ ...s, advisor: { ...s.advisor, config: { ...s.advisor.config, ...patch } } }); },

    toggleProof(id) {
      const s = cur();
      commit({ ...s, tasks: s.tasks.map((t) => (t.id === id ? { ...t, proof: !t.proof } : t)) });
    },
    deleteLog(id) {
      const s = cur();
      proofStore.remove(id);
      commit({ ...s, warLog: s.warLog.filter((l) => l.id !== id) });
    },

    deleteTask(id) { const s = cur(); commit({ ...s, tasks: s.tasks.filter((t) => t.id !== id) }); },
    clearDone() { const s = cur(); commit({ ...s, tasks: s.tasks.filter((t) => !t.done) }); },
    setTier(id, tierId) { const s = cur(); commit({ ...s, tasks: s.tasks.map((t) => (t.id === id ? { ...t, tier: tierId } : t)) }); },
    renameTask(id, title) {
      if (!title.trim()) return;
      const s = cur(); commit({ ...s, tasks: s.tasks.map((t) => (t.id === id ? { ...t, title: title.trim() } : t)) });
    },

    addSteps(taskId, texts) {
      const s = cur();
      const steps = texts.map((x) => x.trim()).filter(Boolean).map((text) => ({ id: uid(), text, done: false, rewarded: false }));
      if (!steps.length) return;
      commit({ ...s, tasks: s.tasks.map((t) => (t.id === taskId ? { ...t, steps: [...t.steps, ...steps] } : t)) });
    },
    suggestSteps(taskId) { A.addSteps(taskId, STEP_TEMPLATE); },
    deleteStep(taskId, stepId) {
      const s = cur();
      commit({ ...s, tasks: s.tasks.map((t) => (t.id === taskId ? { ...t, steps: t.steps.filter((x) => x.id !== stepId) } : t)) });
    },
    toggleStep(taskId, stepId, pos) {
      const s = cur();
      const t = s.tasks.find((x) => x.id === taskId);
      const st = t && t.steps.find((x) => x.id === stepId);
      if (!st) return;
      const flip = (state) => ({
        ...state,
        tasks: state.tasks.map((x) =>
          x.id === taskId ? { ...x, steps: x.steps.map((y) => (y.id === stepId ? { ...y, done: !y.done, rewarded: true } : y)) } : x
        ),
      });
      if (!st.done && !st.rewarded) {
        const { state, leveled } = award(s, { ...STEP_REWARD, hp: -1, kind: 'step' });
        commit(flip(state));
        const after = state.tasks.find((x) => x.id === taskId);
        const remaining = after.steps.filter((y) => y.id !== stepId && !y.done).length;
        emit({ type: 'step', ...STEP_REWARD, leveled, pos, allDone: remaining === 0, level: state.level });
      } else {
        commit(flip(s)); // un-ticking or re-ticking pays nothing, so there is nothing to farm
      }
    },

    logFocus(minutes) {
      const s = cur();
      const { state, leveled } = award(s, { ...FOCUS_REWARD, kind: 'focus', minutes });
      commit(state);
      emit({ type: 'focus', minutes, ...FOCUS_REWARD, leveled, level: state.level });
    },

    buy(item) {
      const s = cur();
      const owned = s.inventory[item.slot] || [];
      if (owned.includes(item.id)) return;
      if (s.level < item.lvl) return emit({ type: 'error', msg: `Reach level ${item.lvl} to unlock this.` });
      if (s.gold < item.price) return emit({ type: 'error', msg: `You need ${item.price - s.gold} more gold.` });
      commit({
        ...s, gold: s.gold - item.price,
        inventory: { ...s.inventory, [item.slot]: [...owned, item.id] },
        hero: { ...s.hero, [item.slot]: item.id },
      });
      emit({ type: 'buy', item });
    },
    equip(slot, id) {
      const s = cur();
      if (!(s.inventory[slot] || []).includes(id)) return;
      commit({ ...s, hero: { ...s.hero, [slot]: id } });
    },
    setHero(patch) { const s = cur(); commit({ ...s, hero: { ...s.hero, ...patch } }); },
    finishOnboarding(patch) { const s = cur(); commit({ ...s, onboarded: true, hero: { ...s.hero, ...patch } }); },

    addReward(name, cost) {
      if (!name.trim()) return;
      const s = cur();
      commit({ ...s, rewards: [...s.rewards, { id: uid(), name: name.trim(), cost: Math.max(1, Math.round(cost) || 10) }] });
    },
    removeReward(id) { const s = cur(); commit({ ...s, rewards: s.rewards.filter((r) => r.id !== id) }); },
    redeem(id) {
      const s = cur();
      const r = s.rewards.find((x) => x.id === id);
      if (!r) return;
      if (s.gold < r.cost) return emit({ type: 'error', msg: `${r.cost - s.gold} more gold to go. You can do it!` });
      commit({
        ...s, gold: s.gold - r.cost, hp: clamp(s.hp + 25),
        redeemed: [{ id: uid(), name: r.name, t: Date.now() }, ...s.redeemed].slice(0, 20),
      });
      emit({ type: 'redeem', reward: r });
    },
    rest() { const s = cur(); commit({ ...s, hp: clamp(s.hp + 20) }); emit({ type: 'rest' }); },

    /* ----- Focus Shield ----- */
    setShield(patch) { const s = cur(); commit({ ...s, shield: { ...s.shield, ...patch } }); },
    addApp(app) {
      if (!app.name || !app.name.trim()) return;
      const s = cur();
      const next = { id: uid(), name: app.name.trim(), category: app.category || 'other', target: (app.target || '').trim() };
      commit({ ...s, shield: { ...s.shield, apps: [...s.shield.apps, next] } });
    },
    removeApp(id) {
      const s = cur();
      commit({ ...s, shield: { ...s.shield, apps: s.shield.apps.filter((a) => a.id !== id) } });
    },
    /** Emergency "parley": a short, paid, limited unlock so the shield never feels like a trap. */
    buyPass() {
      const s = cur();
      const today = dayKey();
      const used = s.shield.passes.day === today ? s.shield.passes.used : 0;
      if (used >= PASS.perDay) return emit({ type: 'error', msg: 'No parleys left today. The siege lifts at midnight or when your goal is met.' });
      if (s.gold < PASS.cost) return emit({ type: 'error', msg: `A parley costs ${PASS.cost} gold. ${PASS.cost - s.gold} more to go.` });
      const until = Date.now() + PASS.minutes * 60000;
      commit({ ...s, gold: s.gold - PASS.cost, shield: { ...s.shield, passes: { day: today, used: used + 1, until } } });
      emit({ type: 'pass', until, minutes: PASS.minutes });
    },
    endPass() {
      const s = cur();
      commit({ ...s, shield: { ...s.shield, passes: { ...s.shield.passes, until: 0 } } });
    },
    logLeave(ms) {
      const s = cur();
      commit({ ...s, shield: { ...s.shield, leaves: [...s.shield.leaves, { t: Date.now(), ms }].slice(-50) } });
    },

    setSettings(patch) { const s = cur(); commit({ ...s, settings: { ...s.settings, ...patch } }); },
    reset() {
      try { localStorage.removeItem(KEY); localStorage.removeItem('ironclad-llm-key'); } catch { /* ignore */ }
      proofStore.clear();
      commit({ ...initialState(), onboarded: false });
    },
  };

  return { g, A };
}

