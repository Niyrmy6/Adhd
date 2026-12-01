import React, { useState } from 'react';
import { Check, Crown, Gift, Lock, PawPrint, Plus, Shirt, Swords, Trash2 } from 'lucide-react';
import { SLOTS, itemsFor } from '../lib/data';
import { Avatar, Coin, Modal, Pet } from './ui';

const ICONS = { Shirt, Crown, Swords, PawPrint };

function ItemCard({ item, g, api }) {
  const owned = (g.inventory[item.slot] || []).includes(item.id);
  const equipped = g.hero[item.slot] === item.id;
  const locked = g.level < item.lvl;
  const poor = g.gold < item.price;

  return (
    <li className={`panel panel-flat p-3 flex flex-col items-center text-center ${locked ? 'opacity-70' : ''}`}>
      <div className="h-28 grid place-items-center bg-parchment border-2 border-maroon rounded-xl w-full relative overflow-hidden">
        {item.slot === 'pet' ? (
          item.id === 'none' ? <span className="text-sm opacity-60">None</span> : <Pet id={item.id} width={72} className="bob-slow" />
        ) : (
          <Avatar hero={g.hero} width={60} override={{ [item.slot]: item.id }} />
        )}
        {locked && <div className="absolute inset-0 bg-maroon/40 grid place-items-center"><Lock size={28} className="text-cream" strokeWidth={3} /></div>}
      </div>
      <h3 className="font-bold mt-2 leading-tight">{item.name}</h3>
      <p className="text-xs opacity-75 mt-1 min-h-[2.2em]">{item.desc}</p>
      <div className="mt-2 w-full">
        {owned ? (
          <button className={`btn btn-sm w-full ${equipped ? 'btn-mint' : ''}`} onClick={() => api.equip(item.slot, item.id)} disabled={equipped}>
            {equipped ? <><Check size={16} strokeWidth={4} /> Equipped</> : 'Equip'}
          </button>
        ) : locked ? (
          <button className="btn btn-sm w-full" disabled><Lock size={14} strokeWidth={3} /> Level {item.lvl}</button>
        ) : (
          <button className={`btn btn-sm w-full ${poor ? '' : 'btn-gold'}`} onClick={() => api.buy(item)} aria-disabled={poor}>
            <Coin size={16} /> {item.price}
          </button>
        )}
      </div>
    </li>
  );
}

function Rewards({ g, api }) {
  const [name, setName] = useState('');
  const [cost, setCost] = useState(30);
  const add = (e) => { e.preventDefault(); api.addReward(name, Number(cost)); setName(''); };
  return (
    <div className="space-y-4">
      <p className="opacity-80">Real-life treats you choose. Spend gold guilt-free; you earned it. Redeeming also restores some vigor.</p>
      <ul className="space-y-2">
        {g.rewards.map((r) => (
          <li key={r.id} className="panel panel-flat p-3 flex items-center gap-3">
            <Gift size={22} strokeWidth={2.5} className="shrink-0" />
            <span className="flex-1 font-bold">{r.name}</span>
            <button className={`btn btn-sm ${g.gold >= r.cost ? 'btn-gold' : ''}`} onClick={() => api.redeem(r.id)}><Coin size={16} /> {r.cost}</button>
            <button className="p-2 opacity-60 hover:opacity-100" onClick={() => api.removeReward(r.id)} aria-label={`Remove reward ${r.name}`}><Trash2 size={16} strokeWidth={3} /></button>
          </li>
        ))}
      </ul>
      <form onSubmit={add} className="panel panel-flat p-3 flex flex-wrap gap-2 items-end">
        <label className="flex-1 min-w-[180px] text-sm font-bold">New reward
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Evening walk to the bookshop" className="mt-1 w-full h-11 px-3 rounded-lg border-[3px] border-maroon bg-white/70 font-normal" />
        </label>
        <label className="w-24 text-sm font-bold">Cost
          <input type="number" min="1" value={cost} onChange={(e) => setCost(e.target.value)} className="mt-1 w-full h-11 px-3 rounded-lg border-[3px] border-maroon bg-white/70 font-normal" />
        </label>
        <button className="btn btn-coral" type="submit"><Plus size={18} strokeWidth={3} /> Add</button>
      </form>
      {g.redeemed.length > 0 && (
        <div>
          <h3 className="label-pixel text-[10px] mb-2">Recently enjoyed</h3>
          <ul className="text-sm space-y-1 opacity-80">
            {g.redeemed.slice(0, 4).map((r) => <li key={r.id}>• {r.name}</li>)}
          </ul>
        </div>
      )}
    </div>
  );
}

export default function Armory({ g, api, onClose }) {
  const [tab, setTab] = useState('armor');
  const tabs = [...SLOTS, { id: 'rewards', label: 'Rewards', icon: 'Gift' }];
  return (
    <Modal title="THE ARMORY" onClose={onClose} wide>
      <div className="flex items-center justify-between mb-4">
        <div role="tablist" className="flex flex-wrap gap-2">
          {tabs.map((t) => {
            const Icon = t.id === 'rewards' ? Gift : ICONS[t.icon];
            const on = tab === t.id;
            return (
              <button key={t.id} role="tab" aria-selected={on} onClick={() => setTab(t.id)} className={`btn btn-sm ${on ? 'btn-coral' : ''}`}>
                <Icon size={16} strokeWidth={3} /> {t.label}
              </button>
            );
          })}
        </div>
        <div className="chip !text-base" style={{ background: '#FFE08A' }}><Coin size={16} /> {g.gold}</div>
      </div>
      {tab === 'rewards' ? <Rewards g={g} api={api} /> : (
        <ul className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {itemsFor(tab).map((it) => <ItemCard key={it.id} item={it} g={g} api={api} />)}
        </ul>
      )}
    </Modal>
  );
}
