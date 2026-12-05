import React, { useState } from 'react';
import { Camera, ChevronDown, ChevronUp, Crosshair, Feather, Hourglass, ListTree, Plus, Sparkles, Trash2, Check, X } from 'lucide-react';
import { STEP_REWARD, TIERS, TIER_ORDER } from '../lib/data';
import { RewardChips, TierBadge } from './ui';

const posOf = (e) => {
  const r = e.currentTarget.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};

/* ---------- Zero-friction quick capture ---------- */
export function QuickCapture({ onAdd, focusMode, onSort }) {
  const [text, setText] = useState('');
  const [tier, setTier] = useState('skirmish');

  const submit = (e) => {
    e && e.preventDefault();
    const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
    if (!lines.length) return;
    onAdd(lines, tier);
    setText('');
  };

  return (
    <form onSubmit={submit} className="panel p-3 sm:p-4">
      <label htmlFor="quick" className="label-pixel text-[11px] flex items-center gap-2 mb-2">
        <Sparkles size={14} strokeWidth={3} /> {focusMode ? 'Park a stray thought' : 'Quick capture'}
      </label>
      <div className="flex gap-2">
        <input
          id="quick"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onPaste={(e) => {
            const pasted = e.clipboardData.getData('text');
            if (pasted.includes('\n')) {
              e.preventDefault();
              onAdd(pasted.split('\n'), tier);
            }
          }}
          placeholder={focusMode ? 'Jot it down, deal with it later…' : 'What needs doing? Just type, press Enter.'}
          className="flex-1 min-w-0 h-12 px-4 text-lg rounded-xl border-[3px] border-maroon bg-white/70 placeholder:text-maroon/50 focus:bg-white"
          autoComplete="off"
        />
        <button type="submit" className="btn btn-coral !w-14 !px-0" aria-label="Add quest">
          <Plus size={26} strokeWidth={3.5} />
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-2 mt-3" role="radiogroup" aria-label="Quest difficulty (optional)">
        <span className="text-xs font-bold opacity-70">Optional effort:</span>
        {TIER_ORDER.map((id) => {
          const t = TIERS[id];
          const on = tier === id;
          return (
            <button
              key={id} type="button" role="radio" aria-checked={on} onClick={() => setTier(id)}
              className="chip cursor-pointer"
              style={{ background: on ? t.color : 'transparent', opacity: on ? 1 : 0.65, boxShadow: on ? '0 2px 0 #4A1024' : 'none' }}
            >
              {t.name}
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 mt-2">
        <p className="text-xs opacity-60">Tip: paste a whole list and each line becomes its own quest.</p>
        {onSort && (
          <button type="button" className="btn btn-sm" onClick={() => { onSort(text); setText(''); }}
            title="Let the Quartermaster sort a messy list into tagged quests">
            <Feather size={16} strokeWidth={3} /> {text.trim() ? 'Sort it for me' : 'Ask the Quartermaster'}
          </button>
        )}
      </div>
    </form>
  );
}

/* ---------- Task breakdown (micro-steps) ---------- */
function Steps({ task, api, onStep }) {
  const [text, setText] = useState('');
  const add = (e) => { e.preventDefault(); api.addSteps(task.id, [text]); setText(''); };
  const done = task.steps.filter((s) => s.done).length;
  return (
    <div className="mt-3 pt-3 border-t-2 border-dashed border-maroon/40">
      <div className="flex items-center justify-between mb-2">
        <span className="label-pixel text-[10px]">Battle plan</span>
        {task.steps.length > 0 && <span className="text-xs font-bold">{done}/{task.steps.length} steps · +{STEP_REWARD.xp} XP each</span>}
      </div>
      {task.steps.length > 0 && (
        <div className="h-3 rounded-full border-2 border-maroon bg-cream-deep overflow-hidden mb-2">
          <div className="h-full bg-mint transition-all" style={{ width: `${(done / task.steps.length) * 100}%` }} />
        </div>
      )}
      <ul className="space-y-1.5">
        {task.steps.map((s) => (
          <li key={s.id} className="flex items-center gap-2">
            <button
              onClick={(e) => onStep(task.id, s.id, posOf(e))}
              className="w-9 h-9 shrink-0 rounded-lg border-[3px] border-maroon grid place-items-center"
              style={{ background: s.done ? '#A6DDB0' : '#fff' }}
              aria-label={`${s.done ? 'Undo' : 'Complete'} step: ${s.text}`} aria-pressed={s.done}
            >
              {s.done && <Check size={20} strokeWidth={4} />}
            </button>
            <span className={`flex-1 ${s.done ? 'line-through opacity-50' : ''}`}>{s.text}</span>
            <button className="p-2 opacity-50 hover:opacity-100" onClick={() => api.deleteStep(task.id, s.id)} aria-label="Remove step"><X size={16} strokeWidth={3} /></button>
          </li>
        ))}
      </ul>
      <form onSubmit={add} className="flex gap-2 mt-2">
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Add a tiny step…" className="flex-1 min-w-0 h-10 px-3 rounded-lg border-[3px] border-maroon bg-white/70" />
        <button className="btn btn-sm btn-gold" type="submit" aria-label="Add step"><Plus size={18} strokeWidth={3} /></button>
      </form>
      {task.steps.length === 0 && (
        <button className="btn btn-sm btn-mint mt-2 w-full" onClick={() => api.suggestSteps(task.id)}>
          <Sparkles size={16} strokeWidth={3} /> Suggest a battle plan
        </button>
      )}
    </div>
  );
}

/* ---------- Task card ---------- */
function TaskCard({ task, api, onComplete, onStep, onFocus }) {
  const [open, setOpen] = useState(false);
  const tier = TIERS[task.tier];
  const nextTier = TIER_ORDER[(TIER_ORDER.indexOf(task.tier) + 1) % TIER_ORDER.length];
  const done = task.steps.filter((s) => s.done).length;
  const bossNudge = task.tier === 'boss' && task.steps.length === 0 && !open;

  return (
    <li className="panel p-3 sm:p-4">
      <div className="flex items-start gap-3">
        <button
          onClick={(e) => onComplete(task.id, posOf(e))}
          className="w-12 h-12 shrink-0 rounded-xl border-[3px] border-maroon grid place-items-center shadow-[0_3px_0_#4A1024] active:translate-y-0.5 transition-transform hover:brightness-105"
          style={{ background: tier.color }}
          aria-label={`${task.proof ? 'Show proof and complete' : 'Complete'} quest: ${task.title}`}
          title={task.proof ? 'Show photo proof to claim victory' : 'Claim victory'}
        >
          {task.proof ? <Camera size={24} strokeWidth={3} className="opacity-70" /> : <Check size={26} strokeWidth={4} className="opacity-60" />}
        </button>
        <div className="flex-1 min-w-0">
          <p className="text-lg font-bold leading-snug break-words">{task.title}</p>
          <div className="flex flex-wrap items-center gap-1.5 mt-2">
            <TierBadge tier={task.tier} onClick={() => api.setTier(task.id, nextTier)} />
            <RewardChips xp={tier.xp} gold={tier.gold} />
            {task.steps.length > 0 && <span className="chip" style={{ background: '#D9F0FF' }}><ListTree size={12} /> {done}/{task.steps.length}</span>}
            {task.proof && <span className="chip" style={{ background: '#E8DDF7' }}><Camera size={12} strokeWidth={3} /> Proof required</span>}
            {task.focusMinutes && <span className="chip" style={{ background: '#D9F0FF' }} title="Suggested Focus Mode session"><Hourglass size={12} strokeWidth={3} /> {task.focusMinutes}m</span>}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mt-3">
        <button className="btn btn-sm" onClick={() => onFocus(task.id)}><Crosshair size={16} strokeWidth={3} /> Focus</button>
        <button className="btn btn-sm" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          <ListTree size={16} strokeWidth={3} /> Break down {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
        <button className={`btn btn-sm ${task.proof ? 'btn-gold' : ''}`} onClick={() => api.toggleProof(task.id)} aria-pressed={!!task.proof} title="Require a photo before this quest pays out">
          <Camera size={16} strokeWidth={3} /> Proof {task.proof ? 'on' : 'off'}
        </button>
        <button className="btn btn-sm !px-3 ml-auto" onClick={() => api.deleteTask(task.id)} aria-label={`Delete quest: ${task.title}`}><Trash2 size={16} strokeWidth={3} /></button>
      </div>

      {bossNudge && <p className="text-sm mt-2 font-bold bg-parchment rounded-lg px-3 py-1.5 border-2 border-maroon/40">A big beast! Splitting it into tiny steps makes it far less scary.</p>}
      {open && <Steps task={task} api={api} onStep={onStep} />}
    </li>
  );
}

/* ---------- List with an anti-overwhelm cap ---------- */
const VISIBLE = 5;
export function TaskList({ tasks, api, onComplete, onStep, onFocus, energy }) {
  const [showAll, setShowAll] = useState(false);
  const [showDone, setShowDone] = useState(false);
  const open = tasks.filter((t) => !t.done && (energy === 'all' || t.tier === energy));
  const doneList = tasks.filter((t) => t.done).sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0));
  const shown = showAll ? open : open.slice(0, VISIBLE);

  return (
    <div className="space-y-4">
      {open.length === 0 ? (
        <div className="panel p-8 text-center">
          <div className="font-pixel text-xs leading-relaxed mb-3">The war room is quiet.</div>
          <p className="opacity-80">{energy === 'all' ? 'Capture a new quest above, or take a well-earned rest.' : 'No quests at this energy level. Try another filter.'}</p>
        </div>
      ) : (
        <ul className="space-y-4">
          {shown.map((t) => <TaskCard key={t.id} task={t} api={api} onComplete={onComplete} onStep={onStep} onFocus={onFocus} />)}
        </ul>
      )}
      {open.length > VISIBLE && (
        <button className="btn w-full" onClick={() => setShowAll((s) => !s)}>
          {showAll ? 'Show fewer quests' : `Show ${open.length - VISIBLE} more quests`}
        </button>
      )}

      {doneList.length > 0 && (
        <div>
          <button className="btn btn-sm" onClick={() => setShowDone((s) => !s)} aria-expanded={showDone}>
            Victories ({doneList.length}) {showDone ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
          {showDone && (
            <div className="panel p-3 mt-3">
              <ul className="space-y-2">
                {doneList.map((t) => (
                  <li key={t.id} className="flex items-center gap-2 opacity-80">
                    <Check size={18} strokeWidth={4} className="text-coral shrink-0" />
                    <span className="flex-1 line-through">{t.title}</span>
                    <span className="chip" style={{ background: TIERS[t.tier].color }}>{TIERS[t.tier].name}</span>
                  </li>
                ))}
              </ul>
              <button className="btn btn-sm mt-3" onClick={api.clearDone}><Trash2 size={14} strokeWidth={3} /> Clear victories</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
