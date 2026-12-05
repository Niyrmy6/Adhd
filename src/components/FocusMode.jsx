import React, { useEffect, useRef, useState } from 'react';
import { Camera, Check, Pause, RotateCcw, Shuffle, Swords, Coffee } from 'lucide-react';
import { STEP_REWARD, TIERS } from '../lib/data';
import { RewardChips, TierBadge } from './ui';

/* Pixel hourglass. `p` = fraction of time remaining (1 → 0). */
export function Hourglass({ p, running }) {
  const top = 16 * p;         // sand in the upper bulb
  const bottom = 16 * (1 - p); // sand in the lower bulb
  const bulbTop = 'M6 6h20l-9 16h-2z';
  const bulbBottom = 'M15 22h2l9 16H6z';
  return (
    <svg className="pixel mx-auto" viewBox="0 0 32 46" width="150" height="216" role="img" aria-label="Hourglass timer">
      <defs>
        <clipPath id="hgTop"><path d={bulbTop} /></clipPath>
        <clipPath id="hgBot"><path d={bulbBottom} /></clipPath>
      </defs>
      {/* frame */}
      <rect x="3" y="2" width="26" height="4" fill="#D9A441" stroke="#4A1024" strokeWidth="1" />
      <rect x="3" y="38" width="26" height="4" fill="#D9A441" stroke="#4A1024" strokeWidth="1" />
      <rect x="4" y="6" width="2" height="32" fill="#8A5A33" stroke="#4A1024" strokeWidth="0.6" />
      <rect x="26" y="6" width="2" height="32" fill="#8A5A33" stroke="#4A1024" strokeWidth="0.6" />
      {/* glass */}
      <path d={bulbTop} fill="#E8F6FF" opacity="0.85" />
      <path d={bulbBottom} fill="#E8F6FF" opacity="0.85" />
      {/* sand */}
      <g clipPath="url(#hgTop)"><rect x="6" y={22 - top} width="20" height={top} fill="#FFC24B" /></g>
      <g clipPath="url(#hgBot)"><rect x="6" y={38 - bottom} width="20" height={bottom} fill="#FFC24B" /></g>
      {running && p > 0 && <line className="sandfall" x1="16" y1="21" x2="16" y2={38 - bottom} stroke="#D9A441" strokeWidth="1" strokeDasharray="2 2" />}
      <path d={bulbTop} fill="none" stroke="#4A1024" strokeWidth="1" />
      <path d={bulbBottom} fill="none" stroke="#4A1024" strokeWidth="1" />
    </svg>
  );
}

const fmt = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};
const BREAK_MIN = 5;
const PRESETS = [5, 15, 25, 50];

export default function FocusMode({ tasks, preferredId, defaultMinutes, onComplete, onStep, onFocusDone, onTimerEnd, onRunningChange }) {
  const [skip, setSkip] = useState(0);
  const [preset, setPreset] = useState(defaultMinutes || 25);
  const [mode, setMode] = useState('focus');
  const total = (mode === 'focus' ? preset : BREAK_MIN) * 60000;
  const [remaining, setRemaining] = useState(total);
  const [running, setRunning] = useState(false);
  const endRef = useRef(0);

  // The one quest on screen. A quest picked via the card's Focus button goes first.
  const ordered = preferredId ? [...tasks].sort((a, b) => (a.id === preferredId ? -1 : b.id === preferredId ? 1 : 0)) : tasks;
  const quest = ordered.length ? ordered[skip % ordered.length] : null;

  useEffect(() => { if (!running) setRemaining(total); }, [total]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setSkip(0); }, [preferredId]);
  // A quest can carry its own suggested session length (set by the Quartermaster).
  const questId = quest && quest.id;
  useEffect(() => {
    if (!running && mode === 'focus' && quest) setPreset(quest.focusMinutes || defaultMinutes || 25);
  }, [questId]); // eslint-disable-line react-hooks/exhaustive-deps
  // Tell the app when a focus session is live (drives the Focus Shield and tab sentry).
  const live = running && mode === 'focus';
  useEffect(() => { if (onRunningChange) onRunningChange(live); }, [live]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => onRunningChange && onRunningChange(false), []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!running) return undefined;
    const id = setInterval(() => {
      const left = endRef.current - Date.now();
      if (left > 0) return setRemaining(left);
      setRunning(false);
      if (mode === 'focus') {
        onFocusDone(preset);
        setMode('break');
      } else {
        onTimerEnd('break');
        setMode('focus');
      }
    }, 250);
    return () => clearInterval(id);
  }, [running, mode, preset]); // eslint-disable-line react-hooks/exhaustive-deps

  const start = () => { endRef.current = Date.now() + remaining; setRunning(true); };
  const pause = () => setRunning(false);
  const reset = () => { setRunning(false); setRemaining(total); };

  if (!quest) {
    return (
      <div className="panel p-8 text-center">
        <div className="font-pixel text-xs leading-relaxed mb-3">No quest to focus on.</div>
        <p className="opacity-80">Capture a quest above, then come back.</p>
      </div>
    );
  }

  const tier = TIERS[quest.tier];
  const posOf = (e) => { const r = e.currentTarget.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };

  return (
    <div className="panel p-4 sm:p-6 space-y-5">
      <div className="text-center space-y-3">
        <div className="label-pixel text-[10px] opacity-70">{mode === 'focus' ? 'Your one quest' : 'Break time'}</div>
        <h2 className="text-2xl sm:text-3xl font-bold leading-snug break-words">{quest.title}</h2>
        <div className="flex flex-wrap justify-center gap-1.5">
          <TierBadge tier={quest.tier} />
          <RewardChips xp={tier.xp} gold={tier.gold} />
        </div>
      </div>

      {quest.steps.length > 0 && (
        <ul className="max-w-md mx-auto space-y-1.5">
          {quest.steps.map((s) => (
            <li key={s.id} className="flex items-center gap-2">
              <button
                onClick={(e) => onStep(quest.id, s.id, posOf(e))}
                className="w-10 h-10 shrink-0 rounded-lg border-[3px] border-maroon grid place-items-center"
                style={{ background: s.done ? '#A6DDB0' : '#fff' }} aria-pressed={s.done}
                aria-label={`${s.done ? 'Undo' : 'Complete'} step: ${s.text}`}
              >
                {s.done && <Check size={22} strokeWidth={4} />}
              </button>
              <span className={`flex-1 text-lg ${s.done ? 'line-through opacity-50' : ''}`}>{s.text}</span>
              {!s.done && !s.rewarded && <span className="text-xs font-bold opacity-60">+{STEP_REWARD.xp} XP</span>}
            </li>
          ))}
        </ul>
      )}

      <div className="border-[3px] border-maroon rounded-2xl bg-parchment py-4 px-3 text-center">
        <Hourglass p={total ? remaining / total : 0} running={running} />
        <div className="font-pixel text-3xl sm:text-4xl mt-2" aria-live="off">{fmt(remaining)}</div>
        <div className="flex flex-wrap justify-center gap-2 mt-4">
          {PRESETS.map((m) => (
            <button key={m} className="chip cursor-pointer" disabled={running || mode === 'break'} onClick={() => setPreset(m)} style={{ background: preset === m && mode === 'focus' ? '#FFC24B' : 'transparent' }} aria-pressed={preset === m}>
              {m} min
            </button>
          ))}
        </div>
        <div className="flex justify-center gap-3 mt-4">
          {running ? (
            <button className="btn btn-gold" onClick={pause}><Pause size={20} strokeWidth={3} /> Pause</button>
          ) : (
            <button className="btn btn-coral" onClick={start}>{mode === 'focus' ? <Swords size={20} strokeWidth={3} /> : <Coffee size={20} strokeWidth={3} />} {mode === 'focus' ? 'Begin focus' : 'Start break'}</button>
          )}
          <button className="btn" onClick={reset} aria-label="Reset timer"><RotateCcw size={18} strokeWidth={3} /></button>
        </div>
        {mode === 'break' && <p className="text-sm mt-3 font-bold">Focus complete! Stretch, sip some tea, then return.</p>}
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <button className="btn btn-mint flex-1 !min-h-[56px] text-lg" onClick={(e) => { onComplete(quest.id, posOf(e)); setSkip(0); }}>
          {quest.proof ? <Camera size={22} strokeWidth={3} /> : <Check size={24} strokeWidth={4} />}
          {quest.proof ? 'Show proof & claim' : 'Victory! Claim reward'}
        </button>
        {ordered.length > 1 && (
          <button className="btn" onClick={() => setSkip((s) => s + 1)}><Shuffle size={18} strokeWidth={3} /> Pick another quest</button>
        )}
      </div>
    </div>
  );
}
