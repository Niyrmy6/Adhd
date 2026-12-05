import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, Castle, Eye, Shield as ShieldIcon, Swords, User } from 'lucide-react';
import { MESSAGES, TIERS, dayKey, pick, shieldStatus, uid } from './lib/data';
import { useGame } from './lib/useGame';
import { setSoundEnabled, sfx } from './lib/sound';
import Header from './components/Header';
import { QuickCapture, TaskList } from './components/Quests';
import FocusMode from './components/FocusMode';
import Armory from './components/Armory';
import Creator from './components/Creator';
import HeroTab from './components/HeroTab';
import WarRoom from './components/WarRoom';
import World from './components/World';
import ShieldTab, { SiegeOverlay } from './components/Shield';
import { ProofModal } from './components/Proof';
import { LevelUpModal, ReturnModal, SettingsModal } from './components/Modals';
import { Banner, FxLayer, makeBurst } from './components/Effects';
import { useAppBlocker } from './services/appBlocker/useAppBlocker';
import { useTabGuard } from './services/useTabGuard';
import AdvisorDrawer, { Astrolabe } from './components/Advisor';

const TABS = [
  { id: 'quests', label: 'QUESTS', icon: Swords },
  { id: 'world', label: 'WORLD', icon: Castle },
  { id: 'shield', label: 'SHIELD', icon: ShieldIcon },
  { id: 'hero', label: 'HERO', icon: User },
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
  const [focusRunning, setFocusRunning] = useState(false);
  const [energy, setEnergy] = useState('all');
  const [fx, setFx] = useState([]);
  const [banner, setBanner] = useState(null);
  const [levelUp, setLevelUp] = useState(null);
  const [armoryOpen, setArmoryOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [creatorOpen, setCreatorOpen] = useState(false);
  const [proofReq, setProofReq] = useState(null); // { task, pos }
  const [siege, setSiege] = useState(null); // { app } when the lockdown screen is open
  const [returnMs, setReturnMs] = useState(0);
  const [advisorOpen, setAdvisorOpen] = useState(false);
  const [advisorSeed, setAdvisorSeed] = useState(null); // { id, text } sent on open
  const [, forceTick] = useState(0);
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
        if (e.source === 'advisor') say(e.count > 1 ? `${e.count} quests added to the board` : 'Quest added to the board', 'Orders received from the Quartermaster.');
        else say(e.count > 1 ? `${e.count} quests logged` : 'Quest logged', 'Captured. Your brain can let it go now.');
        break;
      case 'needProof':
        sfx.click();
        setProofReq({ task: e.task, pos: e.pos });
        break;
      case 'complete': {
        const big = e.tier === 'boss';
        (big ? sfx.boss : sfx.complete)();
        setTimeout(sfx.coin, 280);
        celebrate(e.pos, { big, xp: e.xp, gold: e.gold });
        let sub = e.welcomeBack ? MESSAGES.welcome : `+${e.xp} XP · +${e.gold} gold`;
        if (e.proof) sub = e.photoSaved ? `Verified Victory sealed in the War Log · +${e.xp} XP` : 'Verified! (Storage is full, so the photo was not kept.)';
        say(pick(MESSAGES[e.tier]), sub);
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
      case 'pass':
        sfx.unlock();
        setSiege(null);
        say(`Parley granted: ${e.minutes} minutes`, 'Enjoy your break. The siege resumes afterwards.');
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

  /* ---------- Focus Shield state ---------- */
  const status = shieldStatus(g);
  const focusLock = g.shield.enabled && g.shield.lockDuringFocus && focusRunning;
  const lockedNow = status.locked || focusLock;

  // Re-render when a parley expires.
  useEffect(() => {
    if (!status.passActive) return undefined;
    const t = setTimeout(() => forceTick((n) => n + 1), status.passUntil - Date.now() + 50);
    return () => clearTimeout(t);
  }, [status.passActive, status.passUntil]);

  // Celebrate once per day when the unlock goal is reached.
  const today = dayKey();
  useEffect(() => {
    if (g.shield.enabled && status.met && g.shield.liftedDay !== today) {
      A.setShield({ liftedDay: today });
      setTimeout(() => {
        sfx.unlock();
        celebrate(null, { big: true });
        say('The siege is lifted!', 'Daily goal met. Your apps are unlocked until midnight.');
      }, 1200);
    }
  }, [status.met, g.shield.enabled, g.shield.liftedDay, today]); // eslint-disable-line react-hooks/exhaustive-deps

  const blocker = useAppBlocker({
    locked: lockedNow,
    apps: g.shield.apps,
    reason: focusLock ? 'focus' : 'goal',
    until: status.locked ? new Date(new Date().setHours(24, 0, 0, 0)).getTime() : 0, // stable within the day
    passUntil: status.passUntil,
    onBlockedAttempt: (e) => {
      sfx.lock();
      setSiege({ app: (e.app && e.app.name) || e.appName || null });
    },
  });

  useTabGuard(focusRunning && g.shield.tabGuard, (ms) => {
    A.logLeave(ms);
    sfx.nudge();
    setReturnMs(ms);
  });

  /* ---------- navigation ---------- */
  const go = (id) => {
    setTab(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const startFocus = (id) => { setFocusId(id); setFocusMode(true); go('quests'); };
  const worldAction = (action) => {
    if (action === 'quests') { setFocusMode(false); go('quests'); }
    if (action === 'focus') { setFocusId(null); setFocusMode(true); go('quests'); }
    if (action === 'armory') setArmoryOpen(true);
    if (action === 'war') go('war');
    if (action === 'shield') go('shield');
    if (action === 'log') {
      setTab('war');
      setTimeout(() => { const el = document.getElementById('war-log'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 80);
    }
  };

  const open = g.tasks.filter((t) => !t.done);
  const focusPool = energy === 'all' ? open : open.filter((t) => t.tier === energy);

  return (
    <div className={g.settings.calm ? 'calm' : ''}>
      <Header
        g={g}
        onSettings={() => setSettingsOpen(true)}
        onToggleSound={() => A.setSettings({ sound: !g.settings.sound })}
        shield={{ enabled: g.shield.enabled, lockedNow, progress: status.progress, goal: status.goal }}
        onShield={() => go('shield')}
      />

      <main className="px-3 mt-6 pb-40">
        <div className="max-w-xl lg:max-w-2xl mx-auto space-y-5">
          {tab === 'quests' && (
            <>
              <QuickCapture
                onAdd={A.addTasks}
                focusMode={focusMode}
                onSort={(text) => { setAdvisorSeed(text.trim() ? { id: uid(), text } : null); setAdvisorOpen(true); }}
              />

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

              {focusMode && focusLock && (
                <p className="text-sm font-bold bg-parchment border-2 border-maroon rounded-xl px-3 py-2 text-center">
                  <ShieldIcon size={14} strokeWidth={3} className="inline -mt-0.5 mr-1" />
                  Focus Shield is up{g.shield.tabGuard ? ' and the tab sentry is watching' : ''}.
                </p>
              )}

              {focusMode ? (
                <FocusMode
                  tasks={focusPool}
                  preferredId={focusId}
                  defaultMinutes={g.settings.focusMinutes}
                  onComplete={A.completeTask}
                  onStep={A.toggleStep}
                  onFocusDone={A.logFocus}
                  onRunningChange={setFocusRunning}
                  onTimerEnd={() => { sfx.timerDone(); say('Break over. Ready when you are, Commander.'); }}
                />
              ) : (
                <TaskList tasks={g.tasks} energy={energy} api={A} onComplete={A.completeTask} onStep={A.toggleStep} onFocus={startFocus} />
              )}
            </>
          )}
          {tab === 'world' && <World g={g} shield={{ locked: lockedNow }} calm={g.settings.calm} onAction={worldAction} onSay={say} />}
          {tab === 'shield' && (
            <ShieldTab
              g={g} status={status} focusLock={focusLock} api={A} blocker={blocker} onSay={say}
              onSiege={(app) => { sfx.lock(); setSiege({ app }); }}
            />
          )}
          {tab === 'hero' && <HeroTab g={g} onEdit={() => setCreatorOpen(true)} onArmory={() => setArmoryOpen(true)} onRest={A.rest} />}
          {tab === 'war' && <WarRoom g={g} onDeleteLog={A.deleteLog} />}
        </div>
      </main>

      {/* Bottom navigation, same pill shape as the reference */}
      <nav className="fixed bottom-3 inset-x-0 z-40 px-3" aria-label="Main">
        <div className="panel !rounded-full max-w-lg mx-auto grid grid-cols-5 gap-0.5 p-1.5">
          {TABS.map(({ id, label, icon: Icon }) => {
            const on = tab === id;
            return (
              <button
                key={id} onClick={() => { sfx.click(); go(id); }} aria-current={on ? 'page' : undefined}
                className={`relative rounded-full py-2 grid place-items-center gap-0.5 min-h-[56px] ${on ? 'bg-parchment' : ''}`}
              >
                <Icon size={22} strokeWidth={2.8} className={on ? 'text-coral' : ''} />
                <span className="font-silk text-[8px] sm:text-[10px] font-bold leading-none">{label}</span>
                {on && <span className="absolute -bottom-1 w-2 h-2 rounded-full bg-coral border-2 border-maroon" />}
                {id === 'shield' && lockedNow && !on && <span className="absolute top-1 right-3 w-2.5 h-2.5 rounded-full bg-coral border-2 border-maroon" aria-hidden />}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Quartermaster launcher */}
      {!advisorOpen && (
        <button
          className="qm-fab fixed z-30 right-4 bottom-[100px] h-14 pl-2 pr-4 rounded-full border-[3px] border-maroon bg-sun flex items-center gap-2 font-bold active:translate-y-0.5 transition-transform"
          onClick={() => { sfx.click(); setAdvisorSeed(null); setAdvisorOpen(true); }}
          aria-label="Open the Royal Quartermaster advisor"
        >
          <Astrolabe size={38} className="bob-slow" />
          <span className="hidden sm:inline">Quartermaster</span>
          <span className="sm:hidden font-silk text-[10px]">ADVISOR</span>
        </button>
      )}
      {advisorOpen && (
        <AdvisorDrawer
          g={g} A={A} seed={advisorSeed}
          onClose={() => setAdvisorOpen(false)}
          onFocusTask={(id) => { setAdvisorOpen(false); startFocus(id); }}
          onOpen={(target) => { setAdvisorOpen(false); go(target); }}
        />
      )}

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
      {proofReq && (
        <ProofModal
          task={proofReq.task}
          sfx={sfx}
          onCancel={() => setProofReq(null)}
          onConfirm={(image) => { const req = proofReq; setProofReq(null); A.completeTask(req.task.id, req.pos, { image }); }}
        />
      )}
      {siege && lockedNow && (
        <SiegeOverlay
          g={g} status={status} focusLock={focusLock} attempted={siege.app}
          onClose={() => setSiege(null)}
          onQuests={() => { setSiege(null); setFocusMode(false); go('quests'); }}
          onPass={A.buyPass}
        />
      )}
      {returnMs > 0 && <ReturnModal ms={returnMs} onClose={() => setReturnMs(0)} />}
      {levelUp && <LevelUpModal g={g} levels={levelUp} onClose={() => setLevelUp(null)} />}
    </div>
  );
}
