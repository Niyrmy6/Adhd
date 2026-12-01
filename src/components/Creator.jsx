import React, { useState } from 'react';
import { Compass, Eye, Shield, Wrench } from 'lucide-react';
import { BASES, CLASSES, COATS, HAIRS, ITEMS, SKINS, TRIMS } from '../lib/data';
import { Avatar, Modal, Pet } from './ui';

const CLASS_ICONS = { Compass, Wrench, Shield, Eye };

function Swatches({ label, colors, value, onChange }) {
  return (
    <fieldset>
      <legend className="label-pixel text-[10px] mb-2">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {colors.map((c) => (
          <button
            key={c} type="button" onClick={() => onChange(c)} aria-label={`${label} ${c}`} aria-pressed={value === c}
            className="w-10 h-10 rounded-lg border-[3px] border-maroon transition-transform"
            style={{ background: c, boxShadow: value === c ? '0 0 0 3px #FFF5E1, 0 0 0 6px #4A1024' : 'none', transform: value === c ? 'scale(1.05)' : 'none' }}
          />
        ))}
      </div>
    </fieldset>
  );
}

export default function Creator({ g, onSave, onClose, firstRun }) {
  const [h, setH] = useState({ ...g.hero });
  const set = (patch) => setH((p) => ({ ...p, ...patch }));
  const ownedHeads = ITEMS.filter((i) => i.slot === 'head' && g.inventory.head.includes(i.id));

  return (
    <Modal title={firstRun ? 'CREATE YOUR HERO' : 'EDIT YOUR HERO'} onClose={onClose} hideClose={firstRun} wide>
      <div className="grid md:grid-cols-[220px_1fr] gap-6">
        <div className="md:sticky md:top-16 self-start">
          <div className="panel panel-flat bg-parchment p-4 grid place-items-center relative">
            <Avatar hero={h} width={150} className="bob" />
            {g.hero.pet !== 'none' && <div className="absolute bottom-3 right-3"><Pet id={g.hero.pet} width={44} className="bob-slow" /></div>}
          </div>
          <p className="text-center text-sm mt-3 opacity-80">{CLASSES.find((c) => c.id === h.cls)?.blurb}</p>
        </div>

        <div className="space-y-5">
          <label className="block">
            <span className="label-pixel text-[10px]">Name</span>
            <input value={h.name} maxLength={24} onChange={(e) => set({ name: e.target.value })} className="mt-2 w-full h-12 px-4 text-lg rounded-xl border-[3px] border-maroon bg-white/70" />
          </label>

          <fieldset>
            <legend className="label-pixel text-[10px] mb-2">Base sprite</legend>
            <div className="flex flex-wrap gap-2">
              {BASES.map((b) => (
                <button key={b.id} type="button" onClick={() => set({ base: b.id })} aria-pressed={h.base === b.id} className={`btn btn-sm ${h.base === b.id ? 'btn-coral' : ''}`}>{b.name}</button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="label-pixel text-[10px] mb-2">Class</legend>
            <div className="grid sm:grid-cols-2 gap-2">
              {CLASSES.map((c) => {
                const Icon = CLASS_ICONS[c.icon];
                const on = h.cls === c.id;
                return (
                  <button key={c.id} type="button" onClick={() => set({ cls: c.id })} aria-pressed={on} className={`btn !justify-start text-left !items-start !py-2 ${on ? 'btn-coral' : ''}`}>
                    <Icon size={20} strokeWidth={3} className="mt-0.5 shrink-0" />
                    <span className="leading-tight">{c.name}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <Swatches label="Skin" colors={SKINS} value={h.skin} onChange={(c) => set({ skin: c })} />
          <Swatches label="Hair" colors={HAIRS} value={h.hair} onChange={(c) => set({ hair: c })} />
          <Swatches label="Coat colour" colors={COATS} value={h.coat} onChange={(c) => set({ coat: c })} />
          <Swatches label="Trim colour" colors={TRIMS} value={h.trim} onChange={(c) => set({ trim: c })} />

          <fieldset>
            <legend className="label-pixel text-[10px] mb-2">Headgear (more in the Armory)</legend>
            <div className="flex flex-wrap gap-2">
              {ownedHeads.map((i) => (
                <button key={i.id} type="button" onClick={() => set({ head: i.id })} aria-pressed={h.head === i.id} className={`btn btn-sm ${h.head === i.id ? 'btn-coral' : ''}`}>{i.name}</button>
              ))}
            </div>
          </fieldset>

          <div className="flex flex-wrap gap-3 pt-2">
            <button className="btn btn-coral !min-h-[52px] text-lg" onClick={() => onSave({ ...h, name: h.name.trim() || 'Commander' })}>
              {firstRun ? 'Begin the campaign!' : 'Save hero'}
            </button>
            {firstRun && <button className="btn" onClick={() => onSave({})}>Use the default hero</button>}
          </div>
        </div>
      </div>
    </Modal>
  );
}
