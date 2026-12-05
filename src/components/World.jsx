import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Castle, Flame, Lock, MapPin, Users } from 'lucide-react';
import {
  MAX_ALLIES, MAX_TORCHES, STAGES, TERRITORIES, VICTORIES_PER_ALLY, stageFor, todayTotals,
} from '../lib/data';
import { AVATAR_VIEW, PET_VIEW, buildAvatar, buildPet, toRuns } from '../lib/sprite';
import {
  WORLD_H, WORLD_W, buildBuilding, buildClockTower, buildGate, buildLighthouse, buildPalace,
  buildShip, buildSoldier, buildTorch, buildTower, buildTownhouse,
} from '../lib/world';

/* Places on the map. `door` is where the hero walks to (feet position). */
const PLACES = [
  { id: 'barracks', name: 'The Barracks', action: 'quests', desc: 'Quest board', kind: 'building', x: 14, y: 54, w: 32, h: 22, accent: '#EE4D63', roof: '#B5273E', door: [30, 80] },
  { id: 'armory', name: 'The Armory', action: 'armory', desc: 'Gear and rewards', kind: 'building', x: 56, y: 56, w: 24, h: 20, accent: '#2F4B8C', roof: '#2F4B8C', door: [68, 80] },
  { id: 'office', name: 'War Office', action: 'war', desc: 'Stats and arcs', kind: 'building', x: 112, y: 54, w: 28, h: 22, accent: '#2E6B4A', roof: '#2E6B4A', door: [126, 80] },
  { id: 'tower', name: 'The Watchtower', action: 'focus', desc: 'Focus timer', kind: 'tower', x: 168, y: 42, w: 14, h: 36, accent: '#B5273E', door: [175, 80] },
  { id: 'archive', name: 'Victory Archive', action: 'log', desc: 'Photo proofs', kind: 'building', x: 20, y: 92, w: 24, h: 18, accent: '#5B3A8C', roof: '#5B3A8C', door: [32, 114] },
  { id: 'gate', name: 'Siege Gate', action: 'shield', desc: 'Focus Shield', kind: 'gate', x: 142, y: 96, w: 30, h: 22, accent: '#EE4D63', door: [157, 121] },
];
const HOME = [95, 104];
const WANDER = [[80, 96], [110, 100], [95, 112], [70, 106], [120, 110], [50, 80], [140, 80], [95, 92]];
const ALLY_SPOTS = [[68, 94], [84, 100], [106, 94], [118, 104], [72, 112], [112, 114]];
const TORCH_SPOTS = [[60, 86], [128, 86], [60, 116], [128, 116]];
const TERR_BOX = { harbour: [0, 0], clock: [64, 0], palace: [128, 0] };

function Runs({ map, x = 0, y = 0, className }) {
  const runs = useMemo(() => toRuns(map), [map]);
  return (
    <g transform={`translate(${x} ${y})`} className={className}>
      {runs.map((r, i) => <rect key={i} x={r.x} y={r.y} width={r.w} height={1} fill={r.c} />)}
    </g>
  );
}

function Plate({ x, y, text }) {
  const w = text.length * 3.3 + 5;
  return (
    <g pointerEvents="none">
      <rect x={x - w / 2} y={y} width={w} height={6.5} rx={1.5} fill="#FFF5E1" stroke="#4A1024" strokeWidth={0.7} />
      <text x={x} y={y + 4.8} textAnchor="middle" fontSize={4.2} fontFamily="Silkscreen, monospace" fill="#4A1024">{text.toUpperCase()}</text>
    </g>
  );
}

function Cloud({ x, y, cls }) {
  return (
    <g transform={`translate(${x} ${y})`} className={cls} pointerEvents="none">
      <rect x={2} y={0} width={8} height={2} fill="#FFFFFF" opacity={0.85} />
      <rect x={0} y={2} width={14} height={3} fill="#FFFFFF" opacity={0.85} />
      <rect x={4} y={-1} width={4} height={1} fill="#FFFFFF" opacity={0.85} />
    </g>
  );
}

function Fog({ t }) {
  const [x, y] = TERR_BOX[t.id];
  return (
    <g pointerEvents="none">
      <rect x={x} y={y} width={64} height={34} fill="#F5E6C8" opacity={0.96} />
      {[[6, 6], [30, 3], [44, 18], [10, 22]].map(([cx, cy], i) => (
        <g key={i} transform={`translate(${x + cx} ${y + cy})`} opacity={0.7}>
          <rect x={0} y={2} width={12} height={3} fill="#EADBBE" />
          <rect x={3} y={0} width={6} height={2} fill="#EADBBE" />
        </g>
      ))}
      <g transform={`translate(${x + 28} ${y + 7})`}>
        <rect x={1} y={3} width={6} height={5} fill="#D9A441" stroke="#4A1024" strokeWidth={0.6} />
        <path d="M2 3V1.5a2 2 0 0 1 4 0V3" fill="none" stroke="#4A1024" strokeWidth={0.9} />
      </g>
      <text x={x + 32} y={y + 22} textAnchor="middle" fontSize={4.2} fontFamily="Silkscreen, monospace" fill="#4A1024">{t.name.toUpperCase()}</text>
      <text x={x + 32} y={y + 28.5} textAnchor="middle" fontSize={4} fontFamily="Silkscreen, monospace" fill="#7A3347">
        {`UNLOCKS AT LV ${t.lvl}`}
      </text>
    </g>
  );
}

export default function World({ g, shield, calm, onAction, onSay }) {
  const stage = stageFor(g.level);
  const today = todayTotals(g.history);
  const torches = Math.min(MAX_TORCHES, today.quests);
  const allies = Math.min(MAX_ALLIES, Math.floor((g.stats.tasksDone || 0) / VICTORIES_PER_ALLY));
  const unlocked = TERRITORIES.filter((t) => g.level >= t.lvl);
  const nextStage = STAGES[stage + 1];
  const nextTerr = TERRITORIES.find((t) => g.level < t.lvl);
  const victoriesToAlly = VICTORIES_PER_ALLY - ((g.stats.tasksDone || 0) % VICTORIES_PER_ALLY);
  const gateClosed = shield.locked;

  const reduced = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const still = calm || reduced;

  /* ---------- sprite maps (memoised) ---------- */
  const heroSig = JSON.stringify(g.hero);
  const heroMap = useMemo(() => buildAvatar(g.hero), [heroSig]); // eslint-disable-line react-hooks/exhaustive-deps
  const petMap = useMemo(() => (g.hero.pet !== 'none' ? buildPet(g.hero.pet) : null), [g.hero.pet]);
  const maps = useMemo(() => {
    const out = {};
    PLACES.forEach((pl) => {
      if (pl.kind === 'building') out[pl.id] = buildBuilding({ w: pl.w, h: pl.h, stage, roof: pl.roof, accent: pl.accent });
      if (pl.kind === 'tower') out[pl.id] = buildTower({ stage, accent: pl.accent });
    });
    return out;
  }, [stage]);
  const gateMap = useMemo(() => buildGate({ stage, closed: gateClosed, accent: '#EE4D63' }), [stage, gateClosed]);
  const soldier = useMemo(() => buildSoldier(), []);
  const torch = useMemo(() => buildTorch(), []);
  const scenery = useMemo(() => ({
    ship: buildShip(), lighthouse: buildLighthouse(), clock: buildClockTower(),
    houseA: buildTownhouse('#F59BB8'), houseB: buildTownhouse('#8FD3F4'), palace: buildPalace(),
  }), []);

  /* ---------- hero movement ---------- */
  const [hero, setHero] = useState({ x: HOME[0], y: HOME[1], face: 1, dur: 0, moving: false, say: '' });
  const pos = useRef({ x: HOME[0], y: HOME[1] });
  const busy = useRef(false);
  const timer = useRef();

  const walkTo = (x, y, say, then) => {
    const dist = Math.hypot(x - pos.current.x, y - pos.current.y);
    const dur = still ? 0 : Math.round(Math.min(1300, Math.max(250, dist * 11)));
    const face = x < pos.current.x ? -1 : 1;
    pos.current = { x, y };
    busy.current = !!then;
    setHero({ x, y, face, dur, moving: dur > 0, say: say || '' });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setHero((h) => ({ ...h, moving: false, say: then ? h.say : '' }));
      busy.current = false;
      if (then) then();
    }, dur + (then ? 150 : 0));
  };

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (still) return undefined;
    const id = setInterval(() => {
      if (busy.current || document.visibilityState !== 'visible') return;
      const [x, y] = WANDER[Math.floor(Math.random() * WANDER.length)];
      walkTo(x, y);
    }, 6500);
    return () => clearInterval(id);
  }, [still]); // eslint-disable-line react-hooks/exhaustive-deps

  const visit = (pl) => {
    if (busy.current) return;
    walkTo(pl.door[0], pl.door[1], `To ${pl.name}!`, () => {
      setHero((h) => ({ ...h, say: '' }));
      onAction(pl.action);
    });
  };
  const visitTerritory = (t) => {
    if (g.level < t.lvl) onSay(`${t.name} is shrouded in fog`, `Reach level ${t.lvl} to explore it. You are level ${g.level}.`);
    else onSay(t.name, t.blurb);
  };
  const keyAct = (fn) => (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); }
  };

  return (
    <div className="space-y-5">
      <section className="panel p-2 sm:p-3">
        <div className="flex items-center justify-between px-2 pt-1 pb-2">
          <h2 className="font-bold text-lg">The Kingdom</h2>
          <span className="chip" style={{ background: '#FFE08A' }}><Castle size={14} strokeWidth={3} /> {STAGES[stage].name}</span>
        </div>
        <div className="rounded-xl border-[3px] border-maroon overflow-hidden bg-[#BFE5B4]">
          <svg viewBox={`0 0 ${WORLD_W} ${WORLD_H}`} className="pixel w-full block select-none" role="group" aria-label="Pixel map of your Victorian camp">
            {/* ground + roads */}
            <rect width={WORLD_W} height={WORLD_H} fill="#BFE5B4" />
            {Array.from({ length: 40 }, (_, i) => (
              <rect key={i} x={(i * 47) % WORLD_W} y={44 + ((i * 29) % 82)} width={2} height={1} fill="#9ED19A" />
            ))}
            <rect x={0} y={76} width={WORLD_W} height={5} fill="#F1D9A8" />
            <rect x={0} y={76} width={WORLD_W} height={1} fill="#E2C28A" />
            {[[30, 42, 34], [94, 42, 34], [158, 42, 34], [30, 81, 32], [155, 81, 38], [94, 81, 8]].map(([x, y, h], i) => (
              <rect key={i} x={x} y={y} width={5} height={h} fill="#F1D9A8" />
            ))}
            <rect x={58} y={88} width={74} height={34} rx={3} fill="#E9D3A4" stroke="#D6B985" strokeWidth={0.8} />

            {/* territories */}
            <rect x={0} y={0} width={64} height={14} fill="#8FD3F4" />
            <rect x={0} y={14} width={64} height={20} fill="#F1D9A8" />
            <rect x={14} y={14} width={22} height={3} fill="#A86F3A" />
            <rect x={64} y={0} width={64} height={34} fill="#E6DCCB" />
            {Array.from({ length: 24 }, (_, i) => (
              <rect key={i} x={66 + (i * 13) % 60} y={2 + ((i * 7) % 30)} width={2} height={1} fill="#D2C6B1" />
            ))}
            <rect x={128} y={0} width={64} height={34} fill="#A6DDB0" />
            <rect x={136} y={30} width={50} height={4} fill="#F1D9A8" />
            <Runs map={scenery.ship} x={10} y={2} className={still ? '' : 'bob-slow'} />
            <Runs map={scenery.lighthouse} x={48} y={4} />
            <Runs map={scenery.houseA} x={70} y={14} />
            <Runs map={scenery.clock} x={89} y={0} />
            <Runs map={scenery.houseB} x={108} y={14} />
            <Runs map={scenery.palace} x={142} y={6} />
            {TERRITORIES.map((t) => {
              const [x, y] = TERR_BOX[t.id];
              const open = g.level >= t.lvl;
              return (
                <g key={t.id} role="button" tabIndex={0} aria-label={open ? t.name : `${t.name}, locked until level ${t.lvl}`}
                  className="bld" onClick={() => visitTerritory(t)} onKeyDown={keyAct(() => visitTerritory(t))}>
                  <rect x={x} y={y} width={64} height={34} fill="transparent" />
                  {!open && <Fog t={t} />}
                  {open && <Plate x={x + 32} y={y + 26} text={t.name} />}
                </g>
              );
            })}

            {/* river + bridges */}
            <rect x={0} y={34} width={WORLD_W} height={8} fill="#8FD3F4" />
            {[12, 50, 80, 120, 140, 176].map((x, i) => (
              <rect key={x} x={x} y={36 + (i % 3) * 2} width={6} height={1} fill="#D7F1FC" className={still ? '' : 'shimmer'} style={{ animationDelay: `${i * 300}ms` }} />
            ))}
            {[28, 92, 156].map((x) => (
              <g key={x}>
                <rect x={x} y={33} width={9} height={10} fill="#C98B4E" />
                {[35, 37, 39, 41].map((y) => <rect key={y} x={x} y={y} width={9} height={0.6} fill="#A86F3A" />)}
                <rect x={x - 0.5} y={33} width={1} height={10} fill="#7A4A26" />
                <rect x={x + 8.5} y={33} width={1} height={10} fill="#7A4A26" />
              </g>
            ))}

            {/* torches: one lit per quest completed today */}
            {TORCH_SPOTS.map(([x, y], i) => (
              <g key={i} transform={`translate(${x} ${y})`}>
                <Runs map={torch} />
                {i < torches ? (
                  <g>
                    <rect x={0} y={-1} width={3} height={3} fill="#FFC24B" className={still ? '' : 'flameA'} />
                    <rect x={1} y={-3} width={1} height={2} fill="#EE4D63" className={still ? '' : 'flameA'} />
                    <rect x={0.5} y={-2} width={2} height={3} fill="#FFE08A" className={still ? 'hidden' : 'flameB'} />
                  </g>
                ) : (
                  <rect x={0.5} y={0.5} width={2} height={1.5} fill="#5B5B66" />
                )}
              </g>
            ))}

            {/* allied soldiers: one per 3 victories */}
            {ALLY_SPOTS.slice(0, allies).map(([x, y], i) => (
              <g key={i} transform={`translate(${x} ${y})`}>
                <g className={still ? '' : 'patrol'} style={{ animationDelay: `${i * 700}ms`, '--d': `${i % 2 ? -8 : 8}px` }}>
                  <Runs map={soldier} />
                </g>
              </g>
            ))}

            {/* buildings */}
            {PLACES.map((pl) => (
              <g key={pl.id} role="button" tabIndex={0} aria-label={`${pl.name}: ${pl.desc}`} className="bld"
                onClick={() => visit(pl)} onKeyDown={keyAct(() => visit(pl))}>
                <rect x={pl.x - 2} y={pl.y - 8} width={pl.w + 4} height={pl.h + 10} fill="transparent" />
                <Runs map={pl.kind === 'gate' ? gateMap : maps[pl.id]} x={pl.x} y={pl.y} />
                <Plate x={pl.x + pl.w / 2} y={pl.kind === 'gate' ? pl.y + pl.h + 0.5 : pl.y + pl.h + 0.5} text={pl.name.replace('The ', '')} />
              </g>
            ))}

            {/* clouds */}
            {!still && <Cloud x={-20} y={46} cls="drift" />}
            {!still && <Cloud x={-20} y={66} cls="drift drift-slow" />}

            {/* hero + companion */}
            {petMap && (
              <g style={{ transform: `translate(${hero.x - 11}px, ${hero.y - 6}px)`, transition: `transform ${hero.dur + 250}ms linear` }}>
                <svg x={0} y={0} width={8} height={6.3} viewBox={PET_VIEW} className={still ? '' : 'bob-slow'}>
                  <Runs map={petMap} />
                </svg>
              </g>
            )}
            <g style={{ transform: `translate(${hero.x}px, ${hero.y}px)`, transition: `transform ${hero.dur}ms linear` }} pointerEvents="none">
              <ellipse cx={0} cy={0} rx={4.5} ry={1.2} fill="#4A1024" opacity={0.2} />
              <g transform={hero.face < 0 ? 'scale(-1 1)' : undefined}>
                <svg x={-5.5} y={-16} width={11} height={16} viewBox={AVATAR_VIEW} className={hero.moving ? 'walk' : still ? '' : 'bob'}>
                  <Runs map={heroMap} />
                </svg>
              </g>
              {hero.say && (
                <g transform="translate(0 -21)">
                  <rect x={-hero.say.length * 1.65 - 3} y={-4} width={hero.say.length * 3.3 + 6} height={7} rx={1.5} fill="#FFFFFF" stroke="#4A1024" strokeWidth={0.7} />
                  <path d="M-1.5 3h3l-1.5 2z" fill="#FFFFFF" stroke="#4A1024" strokeWidth={0.5} />
                  <text x={0} y={1.4} textAnchor="middle" fontSize={4} fontFamily="Silkscreen, monospace" fill="#4A1024">{hero.say}</text>
                </g>
              )}
            </g>
          </svg>
        </div>
        <p className="text-sm opacity-75 text-center mt-2 px-2">Tap a building and your hero will march there.</p>
      </section>

      <section className="panel overflow-hidden">
        <div className="panel-title">Places</div>
        <ul className="grid sm:grid-cols-2 gap-2 p-3">
          {PLACES.map((pl) => (
            <li key={pl.id}>
              <button className="btn w-full !justify-start text-left" onClick={() => visit(pl)}>
                <MapPin size={18} strokeWidth={3} style={{ color: pl.accent }} />
                <span className="flex-1">
                  <span className="block leading-tight">{pl.name}</span>
                  <span className="block text-xs font-normal opacity-75">{pl.id === 'gate' ? (shield.locked ? 'Gate barred: lockdown active' : 'Gate open') : pl.desc}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="panel overflow-hidden">
        <div className="panel-title">How your camp grows</div>
        <ul className="divide-y-2 divide-maroon/20">
          <li className="px-4 py-3 flex items-center gap-3">
            <Castle size={20} strokeWidth={2.5} />
            <span className="flex-1"><b>{STAGES[stage].name}.</b> {nextStage ? `Becomes a ${nextStage.name} at level ${nextStage.lvl}.` : 'Fully upgraded. Magnificent!'}</span>
          </li>
          <li className="px-4 py-3 flex items-center gap-3">
            <Flame size={20} strokeWidth={2.5} />
            <span className="flex-1"><b>Torches {torches}/{MAX_TORCHES}.</b> Each quest finished today lights one. They go out at midnight, no harm done.</span>
          </li>
          <li className="px-4 py-3 flex items-center gap-3">
            <Users size={20} strokeWidth={2.5} />
            <span className="flex-1"><b>Allies {allies}/{MAX_ALLIES}.</b> {allies < MAX_ALLIES ? `${victoriesToAlly} more ${victoriesToAlly === 1 ? 'victory recruits' : 'victories recruit'} a soldier.` : 'Your regiment is complete.'}</span>
          </li>
          <li className="px-4 py-3 flex items-center gap-3">
            {nextTerr ? <Lock size={20} strokeWidth={2.5} /> : <MapPin size={20} strokeWidth={2.5} />}
            <span className="flex-1"><b>Territories {unlocked.length}/{TERRITORIES.length}.</b> {nextTerr ? `${nextTerr.name} clears at level ${nextTerr.lvl}.` : 'The whole realm is yours.'}</span>
          </li>
        </ul>
      </section>
    </div>
  );
}
