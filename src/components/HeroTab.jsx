import React from 'react';
import { Coffee, Pencil, Store, Lock } from 'lucide-react';
import { CLASSES, ITEMS, RANKS, nextRank, rankFor, unlocksAt } from '../lib/data';
import { Avatar, Pet } from './ui';

export default function HeroTab({ g, onEdit, onArmory, onRest }) {
  const cls = CLASSES.find((c) => c.id === g.hero.cls);
  const nr = nextRank(g.level);
  const name = (slot, id) => ITEMS.find((i) => i.slot === slot && i.id === id)?.name || '—';
  const upcoming = [];
  for (let l = g.level + 1; l <= g.level + 8 && upcoming.length < 4; l++) {
    const items = unlocksAt(l);
    const rank = RANKS.find(([rl]) => rl === l);
    if (items.length || rank) upcoming.push({ l, items, rank: rank && rank[1] });
  }

  return (
    <div className="space-y-6">
      <section className="panel p-4 sm:p-6 grid sm:grid-cols-[200px_1fr] gap-5 items-center">
        <div className="bg-parchment border-[3px] border-maroon rounded-2xl p-4 grid place-items-center relative">
          <Avatar hero={g.hero} width={140} className="bob" />
          {g.hero.pet !== 'none' && <div className="absolute bottom-2 right-2"><Pet id={g.hero.pet} width={48} className="bob-slow" /></div>}
        </div>
        <div className="space-y-3">
          <div>
            <h2 className="text-2xl font-bold leading-tight">{g.hero.name}</h2>
            <p className="opacity-80">Level {g.level} {rankFor(g.level)} · {cls?.name}</p>
          </div>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
            <dt className="font-bold">Armor</dt><dd>{name('armor', g.hero.armor)}</dd>
            <dt className="font-bold">Headgear</dt><dd>{name('head', g.hero.head)}</dd>
            <dt className="font-bold">Weapon</dt><dd>{name('weapon', g.hero.weapon)}</dd>
            <dt className="font-bold">Companion</dt><dd>{name('pet', g.hero.pet)}</dd>
            <dt className="font-bold">Best streak</dt><dd>{g.streak.best} days</dd>
            <dt className="font-bold">Lifetime XP</dt><dd>{g.totalXp}</dd>
          </dl>
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-sm btn-coral" onClick={onEdit}><Pencil size={16} strokeWidth={3} /> Edit hero</button>
            <button className="btn btn-sm btn-gold" onClick={onArmory}><Store size={16} strokeWidth={3} /> Armory</button>
            <button className="btn btn-sm btn-mint" onClick={onRest}><Coffee size={16} strokeWidth={3} /> Take tea (+20 vigor)</button>
          </div>
        </div>
      </section>

      <section className="panel overflow-hidden">
        <div className="panel-title">Coming up</div>
        <ul className="divide-y-2 divide-maroon/20">
          {nr && <li className="px-4 py-3 flex items-center gap-3"><Lock size={16} strokeWidth={3} /> <span className="flex-1">Next rank: <b>{nr[1]}</b></span><span className="font-pixel text-[10px]">Lv {nr[0]}</span></li>}
          {upcoming.map((u) => (
            <li key={u.l} className="px-4 py-3 flex items-center gap-3">
              <span className="font-pixel text-[10px] w-12 shrink-0">Lv {u.l}</span>
              <span className="flex-1 text-sm">{[u.rank && `Rank: ${u.rank}`, ...u.items.map((i) => i.name)].filter(Boolean).join(' · ')}</span>
            </li>
          ))}
          {upcoming.length === 0 && !nr && <li className="px-4 py-3">You have unlocked everything. A true Field Marshal!</li>}
        </ul>
      </section>
    </div>
  );
}
