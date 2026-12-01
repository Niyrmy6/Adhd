import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, Eye, Store, Swords, User } from 'lucide-react';
import { MESSAGES, TIERS, pick, uid } from './lib/data';
import { useGame } from './lib/useGame';
import { setSoundEnabled, sfx } from './lib/sound';
import Header from './components/Header';
import { QuickCapture, TaskList } from './components/Quests';
import FocusMode from './components/FocusMode';
import Armory from './components/Armory';
import Creator from './components/Creator';
import HeroTab from './components/HeroTab';
import WarRoom from './components/WarRoom';
import { LevelUpModal, SettingsModal } from './components/Modals';
import { Banner, FxLayer, makeBurst } from './components/Effects';

const TABS = [
  { id: 'quests', label: 'QUESTS', icon: Swords },
  { id: 'hero', label: 'HERO', icon: User },
  { id: 'armory', label: 'ARMORY', icon: Store },
  { id: 'war', label: 'WAR ROOM', icon: BookOpen },
];
const ENERGY = [
  { id: 'all', label: 'Any energy' },
  { id: 'skirmish', label: 'Low' },
  { id: 'campaign', label: 'Medium' },
  { id: 'boss', label: 'High' },
];

export default function App() {
  const [tab, setTab] = useState('quests');
  const [focusMode, setFocusMode] = useState(false);
  const [focusId, setFocusId] = useState(null);
  const [energy, setEnergy] = useState('all');
  const [fx, setFx] = useState([]);
  const [banner, setBanner] = useState(null);
  const [levelUp, setLevelUp] = useState(null);
  const [armoryOpen, setArmoryOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [creatorOpen, setCreatorOpen] = useState(false);
  const bannerTimer = useRef();
  const calmRef = useRef(false);

  const fire = (item, ttl = 1700) => {
    const id = uid();
    setFx((f) => [...f, { ...item, id }]);
    setTimeout(() => setFx((f) => f.filter((x) => x.id !== id)), ttl);
  };
  const say = (title, sub, tone) => {
    setBanner({ id: uid(), title, sub, tone });
    clearTimeout(bannerTimer.current);
    bannerTimer.current = setTimeout(() => setBanner(null), 3800);
  };

  const celebrate = (pos, { big = false, xp = 0, gold = 0 } = {}) => {
    const p = pos || { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const calm = calmRef.current;
    fire(makeBurst(p.x, p.y, calm ? 8 : big ? 64 : 30, big), 1400);
    if (xp) fire({ type: 'float', x: p.x - 40, y: p.y - 10, text: `+${xp} XP` });
    if (gold) {
      fire({ type: 'float', x: p.x + 40, y: p.y - 30, text: `+${gold}`, coin: true });
      const n = calm ? 1 : Math.min(6, 2 + Math.floor(gold / 20));
      for (let i = 0; i < n; i++) {
        fire({ type: 'coin', x: p.x, y: p.y, tx: window.innerWidth / 2 - 90 - p.x, ty: 100 - p.y, delay: i * 90 }, 1200);
      }
    }
  };

  const onEvent = (e) => {
    switch (e.type) {
      case 'added':
        sfx.add();
        say(e.count > 1 ? `${e.count} quests logged` : 'Quest logged', 'Captured. Your brain can let it go now.');
        break;
      case 'complete': {
        const big = e.tier === 'boss';
        (big ? sfx.boss : sfx.complete)();
        setTimeout(sfx.coin, 280);
        celebrate(e.pos, { big, xp: e.xp, gold: e.gold });
        say(pick(MESSAGES[e.tier]), e.welcomeBack ? MESSAGES.welcome : `+${e.xp} XP · +${e.gold} gold`);
        break;
      }
      case 'step':
        sfx.step();
        celebrate(e.pos, { xp: e.xp, gold: e.gold });
        say(pick(MESSAGES.step), e.allDone ? 'Every step is done. Claim the victory!' : `+${e.xp} XP · +${e.gold} gold`);
        break;
      case 'focus':
        sfx.timerDone();
        celebrate(null, { xp: e.xp, gold: e.gold });
        say(pick(MESSAGES.focus), `${e.minutes} min of focus · +${e.xp} XP · +${e.gold} gold`);
        break;
      case 'buy':
        sfx.buy();
        say(`Acquired: ${e.item.name}`, 'Equipped automatically.');
        break;
      case 'redeem':
        sfx.buy();
        say(`Enjoy: ${e.reward.name}`, 'Well earned, Commander. Vigor restored a little.');
        break;
      case 'rest':
        sfx.click();
        say('Tea poured. Vigor restored a little.');
        break;
      case 'error':
        sfx.error();
        say(e.msg, null, 'error');
        break;
      default:
    }
    if (e.leveled && e.leveled.length) {
      setTimeout(() => { sfx.levelUp(); setLevelUp(e.leveled); }, 900);
    }
  };

  const { g, A } = useGame(onEvent);
  calmRef.current = g.settings.calm;
  useEffect(() => { setSoundEnabled(g.settings.sound); }, [g.settings.sound]);

  const startFocus = (id) => { setFocusId(id); setFocusMode(true); setTab('quests'); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const openTab = (id) => {
    sfx.click();
    if (id === 'armory') setArmoryOpen(true);
    else setTab(id);
  };

  const open = g.tasks.filter((t) => !t.done);
  const focusPool = energy === 'all' ? open : open.filter((t) => t.tier === energy);

  return (
    <div className={g.settings.calm ? 'calm' : ''}>
      <Header g={g} onSettings={() => setSettingsOpen(true)} onToggleSound={() => A.setSettings({ sound: !g.settings.sound })} />

      <main className="px-3 mt-6 pb-40">
        <div className="max-w-xl lg:max-w-2xl mx-auto space-y-5">
          {tab === 'quests' && (
            <>
              <QuickCapture onAdd={A.addTasks} focusMode={focusMode} />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  className={`btn ${focusMode ? 'btn-coral' : 'btn-gold'}`}
                  onClick={() => { sfx.click(); setFocusMode((f) => !f); setFocusId(null); }}
                  aria-pressed={focusMode}
                >
                  <Eye size={20} strokeWidth={3} /> Focus Mode: {focusMode ? 'ON' : 'OFF'}
                </button>
                <div className="flex flex-wrap items-center gap-1.5" role="radiogroup" aria-label="Filter by energy">
                  <span className="text-xs font-bold opacity-70 mr-1">My energy:</span>
                  {ENERGY.map((e) => (
                    <button
                      key={e.id} role="radio" aria-checked={energy === e.id} onClick={() => setEnergy(e.id)}
                      className="chip cursor-pointer"
                      style={{ background: energy === e.id ? (e.id === 'all' ? '#FFC24B' : TIERS[e.id].color) : 'transparent', opacity: energy === e.id ? 1 : 0.7 }}
                    >
                      {e.label}
                    </button>
                  ))}
                </div>
              </div>

              {focusMode ? (
                <FocusMode
                  tasks={focusPool}
                  preferredId={focusId}
                  defaultMinutes={g.settings.focusMinutes}
                  onComplete={A.completeTask}
                  onStep={A.toggleStep}
                  onFocusDone={A.logFocus}
                  onTimerEnd={() => { sfx.timerDone(); say('Break over. Ready when you are, Commander.'); }}
                />
              ) : (
                <TaskList tasks={g.tasks} energy={energy} api={A} onComplete={A.completeTask} onStep={A.toggleStep} onFocus={startFocus} />
              )}
            </>
          )}
          {tab === 'hero' && <HeroTab g={g} onEdit={() => setCreatorOpen(true)} onArmory={() => setArmoryOpen(true)} onRest={A.rest} />}
          {tab === 'war' && <WarRoom g={g} />}
        </div>
      </main>

      {/* Bottom navigation, same pill shape as the reference */}
      <nav className="fixed bottom-3 inset-x-0 z-40 px-3" aria-label="Main">
        <div className="panel !rounded-full max-w-md mx-auto grid grid-cols-4 gap-1 p-1.5">
          {TABS.map(({ id, label, icon: Icon }) => {
            const on = tab === id;
            return (
              <button
                key={id} onClick={() => openTab(id)} aria-current={on ? 'page' : undefined}
                className={`relative rounded-full py-2 grid place-items-center gap-0.5 min-h-[56px] ${on ? 'bg-parchment' : ''}`}
              >
                <Icon size={24} strokeWidth={2.8} className={on ? 'text-coral' : ''} />
                <span className="font-silk text-[9px] sm:text-[10px] font-bold">{label}</span>
                {on && <span className="absolute -bottom-1 w-2 h-2 rounded-full bg-coral border-2 border-maroon" />}
              </button>
            );
          })}
        </div>
      </nav>

      <Banner banner={banner} />
      <FxLayer items={fx} />

      {armoryOpen && <Armory g={g} api={A} onClose={() => setArmoryOpen(false)} />}
      {settingsOpen && <SettingsModal g={g} api={A} onClose={() => setSettingsOpen(false)} />}
      {(!g.onboarded || creatorOpen) && (
        <Creator
          g={g} firstRun={!g.onboarded}
          onClose={() => setCreatorOpen(false)}
          onSave={(patch) => { g.onboarded ? A.setHero(patch) : A.finishOnboarding(patch); setCreatorOpen(false); }}
        />
      )}
      {levelUp && <LevelUpModal g={g} levels={levelUp} onClose={() => setLevelUp(null)} />}
    </div>
  );
}
