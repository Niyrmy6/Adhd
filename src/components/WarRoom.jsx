import React from 'react';
import { Check, ChevronRight, Clock, Coins, Flame, Heart, ListTree, Star, Swords } from 'lucide-react';
import { dayKey, xpNeeded } from '../lib/data';
import { WarLog } from './Proof';

const CX = 190, CY = 196;
const polar = (r, p) => {
  const th = Math.PI - Math.PI * p;
  return [CX + r * Math.cos(th), CY - r * Math.sin(th)];
};
const arcPath = (r, p) => {
  const [x0, y0] = polar(r, 0);
  const [x1, y1] = polar(r, Math.min(p, 0.999));
  return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
};

/** Concentric rounded arcs, one per goal, in the reference's pastel palette. */
export function Arcs({ rings }) {
  return (
    <svg viewBox="0 0 380 215" className="w-full max-w-md mx-auto" role="img" aria-label="Progress arcs for today's goals">
      {rings.map((rg, i) => {
        const r = 172 - i * 24;
        const p = Math.max(0.001, Math.min(1, rg.value / rg.max));
        const done = rg.value >= rg.max;
        const [ex, ey] = polar(r, Math.min(p, 0.999));
        return (
          <g key={rg.label}>
            <path d={arcPath(r, 1)} fill="none" stroke="#F1E3C8" strokeWidth="19" strokeLinecap="round" />
            <path d={arcPath(r, p)} fill="none" stroke="#4A1024" strokeWidth="23" strokeLinecap="round" />
            <path d={arcPath(r, p)} fill="none" stroke={rg.color} strokeWidth="17" strokeLinecap="round" />
            <circle cx={ex} cy={ey} r="11" fill="#4A1024" />
            {done ? (
              <path d={`M${ex - 4.5} ${ey}l3 3.2 6-6.4`} fill="none" stroke="#FFF5E1" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            ) : (
              <circle cx={ex} cy={ey} r="4.5" fill="#FFF5E1" />
            )}
          </g>
        );
      })}
      {/* medal at the centre, standing in for the reference's pomegranate */}
      <g transform={`translate(${CX - 14} ${CY - 34})`} className="pixel">
        <path d="M6 0h16v10H6z" fill="#EE4D63" stroke="#4A1024" strokeWidth="2" />
        <circle cx="14" cy="20" r="11" fill="#FFC24B" stroke="#4A1024" strokeWidth="3" />
        <path d="M14 13l2 5 5 .5-4 3.5 1.3 5-4.3-2.8-4.3 2.8 1.3-5-4-3.5 5-.5z" fill="#EE4D63" stroke="#4A1024" strokeWidth="1" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

const Row = ({ color, icon: Icon, label, value }) => (
  <li className="flex items-center gap-3 px-4 py-3 border-b-2 border-maroon/30 last:border-0">
    <span className="w-9 h-9 rounded-full border-[3px] border-maroon grid place-items-center shadow-[0_3px_0_#4A1024]" style={{ background: color }}>
      <Icon size={16} strokeWidth={3} />
    </span>
    <span className="flex-1 font-bold text-lg">{label}</span>
    <span className="font-pixel text-[11px] sm:text-xs">{value}</span>
    <span className="w-7 h-7 rounded-full border-2 border-maroon grid place-items-center"><ChevronRight size={14} strokeWidth={3} /></span>
  </li>
);

export default function WarRoom({ g, onDeleteLog }) {
  const today = dayKey();
  const todays = g.history.filter((h) => dayKey(h.t) === today);
  const tasksToday = todays.filter((h) => h.kind === 'task').length;
  const stepsToday = todays.filter((h) => h.kind === 'step').length;
  const focusToday = todays.reduce((a, h) => a + (h.minutes || 0), 0);

  const week = g.history.filter((h) => Date.now() - h.t < 7 * 86400000);
  const wk = {
    tasks: week.filter((h) => h.kind === 'task').length,
    steps: week.filter((h) => h.kind === 'step').length,
    focus: week.reduce((a, h) => a + (h.minutes || 0), 0),
    xp: week.reduce((a, h) => a + h.xp, 0),
    gold: week.reduce((a, h) => a + h.gold, 0),
  };

  const rings = [
    { label: 'Quests today', value: tasksToday, max: 3, color: '#FFC24B', icon: Swords, text: `${tasksToday}/3` },
    { label: 'Level progress', value: g.xp, max: xpNeeded(g.level), color: '#8FD3F4', icon: Star, text: `${Math.round((g.xp / xpNeeded(g.level)) * 100)}%` },
    { label: 'Vigor', value: g.hp, max: 100, color: '#F59BB8', icon: Heart, text: `${Math.round(g.hp)}%` },
    { label: 'Streak (days of 7)', value: Math.min(7, g.streak.count), max: 7, color: '#A6DDB0', icon: Flame, text: `${g.streak.count}d` },
    { label: 'Focus minutes', value: focusToday, max: 50, color: '#FFB27D', icon: Clock, text: `${focusToday}m` },
    { label: 'Steps cleared', value: stepsToday, max: 5, color: '#B9A0E0', icon: ListTree, text: `${stepsToday}/5` },
  ];

  return (
    <div className="space-y-6">
      <section className="panel p-4 sm:p-6">
        <h2 className="text-center font-bold text-lg mb-2">Today's dispatch</h2>
        <Arcs rings={rings} />
        <ul className="mt-4 border-[3px] border-maroon rounded-2xl bg-white/40">
          {rings.map((r) => <Row key={r.label} color={r.color} icon={r.icon} label={r.label} value={r.text} />)}
        </ul>
        <p className="text-center text-sm opacity-70 mt-3">Arcs are gentle targets, not rules. A half-full arc is still progress.</p>
      </section>

      <section className="panel overflow-hidden">
        <div className="panel-title">Last 7 days</div>
        <ul>
          <Row color="#FFC24B" icon={Check} label="Quests completed" value={wk.tasks} />
          <Row color="#8FD3F4" icon={Clock} label="Focus minutes" value={`${wk.focus}m`} />
          <Row color="#F59BB8" icon={Star} label="XP earned" value={wk.xp} />
          <Row color="#A6DDB0" icon={Coins} label="Gold earned" value={wk.gold} />
          <Row color="#B9A0E0" icon={ListTree} label="Micro-steps cleared" value={wk.steps} />
        </ul>
      </section>

      <WarLog log={g.warLog} onDelete={onDeleteLog} />
    </div>
  );
}
