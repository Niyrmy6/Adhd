import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { LEVEL_UP_GOLD, rankFor, unlocksAt } from '../lib/data';
import { Avatar, Coin, Modal } from './ui';

export function SettingsModal({ g, api, onClose }) {
  const [confirm, setConfirm] = useState(false);
  const Toggle = ({ on, onChange, label, hint }) => (
    <label className="flex items-start gap-3 cursor-pointer">
      <input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} className="mt-1 w-6 h-6 accent-[#EE4D63]" />
      <span><span className="font-bold block">{label}</span><span className="text-sm opacity-75">{hint}</span></span>
    </label>
  );
  return (
    <Modal title="SETTINGS" onClose={onClose}>
      <div className="space-y-5">
        <Toggle on={g.settings.sound} onChange={(v) => api.setSettings({ sound: v })} label="Sound effects" hint="Little chiptune jingles on victories." />
        <Toggle on={g.settings.calm} onChange={(v) => api.setSettings({ calm: v })} label="Calm mode" hint="Fewer particles and no idle animation, for a quieter screen." />
        <div className="border-t-2 border-dashed border-maroon/40 pt-4">
          <p className="text-sm opacity-75 mb-2">Everything is saved automatically in this browser. Resetting restores the starter campaign.</p>
          {confirm ? (
            <div className="flex gap-2 flex-wrap items-center">
              <span className="font-bold">Really erase all progress?</span>
              <button className="btn btn-sm btn-coral" onClick={() => { api.reset(); setConfirm(false); onClose(); }}>Yes, erase</button>
              <button className="btn btn-sm" onClick={() => setConfirm(false)}>Keep it</button>
            </div>
          ) : (
            <button className="btn btn-sm" onClick={() => setConfirm(true)}><Trash2 size={16} strokeWidth={3} /> Reset all data</button>
          )}
        </div>
      </div>
    </Modal>
  );
}

export function LevelUpModal({ g, levels, onClose }) {
  const top = levels[levels.length - 1];
  const unlocked = levels.flatMap((l) => unlocksAt(l));
  return (
    <Modal title="LEVEL UP!" onClose={onClose}>
      <div className="text-center space-y-4">
        <div className="bg-parchment border-[3px] border-maroon rounded-2xl py-4 grid place-items-center">
          <Avatar hero={g.hero} width={110} className="bob" />
        </div>
        <div className="font-pixel text-lg leading-relaxed">Level {top}</div>
        <p className="font-bold text-lg">Promoted to {rankFor(top)}!</p>
        <p className="flex items-center justify-center gap-2 font-bold"><Coin size={18} /> +{LEVEL_UP_GOLD * levels.length} gold bonus · Vigor restored</p>
        {unlocked.length > 0 && (
          <div className="text-left panel panel-flat p-3">
            <div className="label-pixel text-[10px] mb-2">New in the Armory</div>
            <ul className="space-y-1">{unlocked.map((i) => <li key={`${i.slot}${i.id}`}>• {i.name}</li>)}</ul>
          </div>
        )}
        <button className="btn btn-coral !min-h-[52px] text-lg w-full" onClick={onClose}>Onward!</button>
      </div>
    </Modal>
  );
}
