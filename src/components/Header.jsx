import React from 'react';
import { Flame, Heart, Lock, LockOpen, Settings, Star, Volume2, VolumeX } from 'lucide-react';
import { CLASSES, MESSAGES, rankFor, xpNeeded } from '../lib/data';
import { Avatar, Bar, Coin, Pet } from './ui';

export default function Header({ g, onSettings, onToggleSound, shield, onShield }) {
  const need = xpNeeded(g.level);
  const lowVigor = g.hp < 25;

  return (
    <header className="relative">
      <div className="header-bands pt-4 pb-24 px-4">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <button className="btn btn-round" onClick={onToggleSound} aria-label={g.settings.sound ? 'Mute sound' : 'Unmute sound'}>
            {g.settings.sound ? <Volume2 size={22} strokeWidth={2.5} /> : <VolumeX size={22} strokeWidth={2.5} />}
          </button>
          <div className="text-center">
            <h1 className="font-pixel text-cream text-base sm:text-xl leading-tight" style={{ textShadow: '3px 3px 0 #4A1024' }}>
              IRONCLAD
              <br />
              QUEST
            </h1>
            <div className="mx-auto mt-2 h-2 w-28 brass-trim border-2 border-maroon rounded-sm" aria-hidden />
          </div>
          <button className="btn btn-round" onClick={onSettings} aria-label="Settings">
            <Settings size={22} strokeWidth={2.5} />
          </button>
        </div>
      </div>

      {/* HUD pill, echoing the reference's tile / medallion / tile layout */}
      <div className="relative -mt-[72px] px-3">
        <div className="max-w-xl mx-auto relative">
          <div className="flex items-stretch h-[88px] rounded-full border-[3px] border-maroon bg-cream shadow-[0_4px_0_#4A1024]">
            <div className="flex-1 grid place-items-center pr-14 pl-4">
              <div className="text-center">
                <div className="font-pixel text-base sm:text-lg flex items-center justify-center gap-1.5">
                  <Coin size={20} /> {g.gold.toLocaleString()}
                </div>
                <div className="text-xs font-bold opacity-70 mt-1">Gold coins</div>
              </div>
            </div>
            <div className="flex-1 grid place-items-center pl-14 pr-4">
              <div className="text-center">
                <div className="font-pixel text-base sm:text-lg">Lv {g.level}</div>
                <div className="text-xs font-bold opacity-70 mt-1">{rankFor(g.level)}</div>
              </div>
            </div>
          </div>
          <div className="absolute left-1/2 -translate-x-1/2 -top-5 w-[104px] h-[104px] rounded-full bg-coral border-[3px] border-maroon shadow-[0_4px_0_#4A1024] grid place-items-center">
            <div className="w-[86px] h-[86px] rounded-full bg-cream border-[3px] border-maroon overflow-hidden grid place-items-center">
              <Avatar hero={g.hero} width={68} bust className="bob" />
            </div>
          </div>
        </div>
      </div>

      {/* Vitals */}
      <div className="px-3 mt-4">
        <div className="panel max-w-xl mx-auto p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <div className="font-bold text-lg leading-tight">{g.hero.name}</div>
              <div className="text-sm opacity-75">{rankFor(g.level)} · {CLASSES.find((c) => c.id === g.hero.cls)?.name}</div>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {shield && shield.enabled && (
                <button className="chip cursor-pointer" style={{ background: shield.lockedNow ? '#F59BB8' : '#A6DDB0' }} onClick={onShield}
                  title="Focus Shield status">
                  {shield.lockedNow ? <Lock size={13} strokeWidth={3} /> : <LockOpen size={13} strokeWidth={3} />}
                  {shield.lockedNow ? `Siege ${Math.min(shield.progress, shield.goal)}/${shield.goal}` : 'Siege lifted'}
                </button>
              )}
              <span className="chip" style={{ background: '#FFB27D' }} title="Streak. Missed days are forgiven, so it never snaps back to zero.">
                <Flame size={14} strokeWidth={3} /> {g.streak.count}-day streak
              </span>
              {g.hero.pet !== 'none' && <Pet id={g.hero.pet} width={40} className="bob-slow" />}
            </div>
          </div>
          <Bar label="Experience" icon={<Star size={16} strokeWidth={3} />} value={g.xp} max={need} color="#FFC24B" text={`${g.xp} / ${need} XP`} />
          <Bar label="Vigor" icon={<Heart size={16} strokeWidth={3} />} value={g.hp} max={100} color="#F59BB8" text={`${Math.round(g.hp)} / 100`} />
          {lowVigor && <p className="text-sm font-bold bg-parchment border-2 border-maroon rounded-lg px-3 py-2">{MESSAGES.lowVigor}</p>}
        </div>
      </div>
    </header>
  );
}
