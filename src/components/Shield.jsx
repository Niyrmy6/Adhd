import React, { useEffect, useState } from 'react';
import {
  Gamepad2, Globe, Lock, LockOpen, MessageCircle, Minus, Newspaper, Play, Plus, Shield as ShieldIcon,
  ShieldCheck, ShoppingCart, Smartphone, Swords, Trash2, Hourglass, Eye,
} from 'lucide-react';
import {
  APP_CATEGORIES, APP_PRESETS, PASS, SHIELD_GOALS, fmtAway, fmtDuration, msToMidnight, xpNeeded,
} from '../lib/data';
import { Bar, Coin } from './ui';

const CAT_ICONS = { social: MessageCircle, video: Play, games: Gamepad2, news: Newspaper, shopping: ShoppingCart, other: Globe };

export function useNow(ms = 1000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

export function AppTile({ app, locked, onClick, size = 'md' }) {
  const Icon = CAT_ICONS[app.category] || Globe;
  const cat = APP_CATEGORIES[app.category] || APP_CATEGORIES.other;
  const box = size === 'sm' ? 'w-12 h-12' : 'w-16 h-16';
  return (
    <button type="button" onClick={onClick} className="flex flex-col items-center gap-1.5 w-20 group" aria-label={`${app.name}${locked ? ', locked' : ', unlocked'}`}>
      <span className={`relative ${box} rounded-2xl border-[3px] border-maroon grid place-items-center shadow-[0_3px_0_#4A1024] group-active:translate-y-0.5 transition-transform`} style={{ background: cat.color, filter: locked ? 'saturate(0.55)' : 'none' }}>
        <Icon size={size === 'sm' ? 20 : 28} strokeWidth={2.6} className="text-maroon" />
        {locked && (
          <span className="absolute -bottom-2 -right-2 w-7 h-7 rounded-full bg-sun border-[3px] border-maroon grid place-items-center">
            <Lock size={13} strokeWidth={3.2} />
          </span>
        )}
      </span>
      <span className="text-xs font-bold leading-tight text-center line-clamp-2">{app.name}</span>
    </button>
  );
}

/* ---------- Royal Lockdown overlay ---------- */
export function SiegeOverlay({ g, status, focusLock, attempted, onClose, onQuests, onPass }) {
  const now = useNow(1000);
  const goal = SHIELD_GOALS[g.shield.goalType];
  const pct = Math.min(100, (status.progress / status.goal) * 100);
  const remaining = Math.max(0, status.goal - status.progress);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[70] overflow-y-auto siege-bg" role="dialog" aria-modal="true" aria-label="Royal Lockdown">
      <div className="portcullis" aria-hidden />
      <div className="relative min-h-full flex items-center justify-center p-3 py-8">
        <div className="panel pop w-full max-w-md text-center overflow-hidden">
          <div className="bg-coral border-b-[3px] border-maroon px-4 pt-5 pb-4 text-cream">
            <div className="mx-auto w-16 h-16 rounded-full bg-sun border-[3px] border-maroon grid place-items-center shadow-[0_3px_0_#4A1024] text-maroon">
              <Lock size={30} strokeWidth={3} />
            </div>
            <h2 className="font-pixel text-sm sm:text-base mt-3 leading-relaxed" style={{ textShadow: '2px 2px 0 #4A1024' }}>ROYAL LOCKDOWN</h2>
            <p className="label-pixel text-[10px] mt-1 opacity-90">Siege mode engaged</p>
          </div>

          <div className="p-4 sm:p-5 space-y-4">
            <p className="font-bold">
              {attempted ? <>“{attempted}” is under siege by order of the Crown.</> : 'These distractions are under siege by order of the Crown.'}
            </p>

            <div className="flex flex-wrap justify-center gap-2">
              {g.shield.apps.slice(0, 8).map((a) => <AppTile key={a.id} app={a} locked size="sm" onClick={() => {}} />)}
            </div>

            {focusLock && !status.locked ? (
              <div className="bg-parchment border-2 border-maroon rounded-xl p-3 text-sm font-bold">
                <Hourglass size={16} className="inline -mt-1 mr-1" strokeWidth={3} />
                The shield stays up while your focus hourglass runs. It lifts when the sands run out.
              </div>
            ) : (
              <div className="text-left space-y-3">
                <div>
                  <div className="flex justify-between label-pixel text-[10px] mb-1">
                    <span>{goal.label}</span>
                    <span>{Math.min(status.progress, status.goal)} / {status.goal} {goal.unit}</span>
                  </div>
                  <div className="relative h-6 rounded-full border-[3px] border-maroon bg-cream-deep overflow-hidden">
                    <div className="absolute inset-y-0 left-0 bg-mint transition-[width] duration-500" style={{ width: `${pct}%` }} />
                    <div className="absolute inset-0 bar-seg" />
                  </div>
                  <p className="text-sm mt-1.5 font-bold">{remaining} more {goal.unit} and the siege lifts for the day.</p>
                </div>
                <Bar label="Experience" icon={<Swords size={14} strokeWidth={3} />} value={g.xp} max={xpNeeded(g.level)} color="#FFC24B" text={`${g.xp} / ${xpNeeded(g.level)}`} />
                <div className="flex items-center justify-between bg-parchment border-2 border-maroon rounded-xl px-3 py-2">
                  <span className="text-sm font-bold">Siege resets at midnight in</span>
                  <span className="font-pixel text-xs">{fmtDuration(msToMidnight(now))}</span>
                </div>
              </div>
            )}

            <div className="flex flex-col gap-2 pt-1">
              <button className="btn btn-coral !min-h-[52px] text-lg" onClick={onQuests}><Swords size={20} strokeWidth={3} /> Return to the Barracks</button>
              {!focusLock && status.passesLeft > 0 && (
                <button className="btn btn-gold" onClick={onPass}>
                  Request a {PASS.minutes}-min parley · <Coin size={16} /> {PASS.cost} ({status.passesLeft} left)
                </button>
              )}
              <button className="btn btn-sm" onClick={onClose}>Close</button>
            </div>
            <p className="text-xs opacity-60">No shame in wanting a break. Finish a quick skirmish first and it will feel even better.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- Shield tab ---------- */
export default function ShieldTab({ g, status, focusLock, api, blocker, onSiege, onSay }) {
  const now = useNow(1000);
  const sh = g.shield;
  const goal = SHIELD_GOALS[sh.goalType];
  const [name, setName] = useState('');
  const [category, setCategory] = useState('social');
  const [target, setTarget] = useState('');
  const lockedNow = status.locked || focusLock;
  const pct = Math.min(100, (status.progress / status.goal) * 100);

  const tapApp = async (app) => {
    const { blocked } = await blocker.simulateLaunch(app); // blocked attempts reach App via the service listener
    if (blocked) return;
    if (lockedNow) onSiege(app.name);
    else onSay(`${app.name} is unlocked`, blocker.nativeBlocking ? 'Enjoy it, Commander.' : 'Enjoy! In the mobile app this tile would open it.');
  };
  const setGoalValue = (v) => api.setShield({ goalValue: Math.max(goal.min, Math.min(goal.max, v)) });
  const changeType = (type) => {
    const t = SHIELD_GOALS[type];
    const defaults = { quests: 3, gold: 100, xp: 150 };
    api.setShield({ goalType: type, goalValue: Math.max(t.min, Math.min(t.max, defaults[type])) });
  };
  const addApp = (e) => {
    e.preventDefault();
    api.addApp({ name, category, target });
    setName(''); setTarget('');
  };
  const presetsLeft = APP_PRESETS.filter((p) => !sh.apps.some((a) => a.name === p.name));

  let headline;
  let sub;
  if (!sh.enabled) { headline = 'Shield lowered'; sub = 'Raise it to keep distractions behind the gate until your goal is met.'; }
  else if (focusLock) { headline = 'Shield up for focus'; sub = 'Distractions are barred while your hourglass runs.'; }
  else if (status.passActive) { headline = 'Parley in progress'; sub = `Apps open for ${fmtDuration(status.passUntil - now)}. The siege resumes after.`; }
  else if (status.met) { headline = 'The siege is lifted!'; sub = 'Daily goal met. Your apps are free until midnight. Well fought!'; }
  else { headline = 'Siege mode active'; sub = `${status.goal - status.progress} more ${goal.unit} to unlock your apps today.`; }

  return (
    <div className="space-y-6">
      <section className="panel overflow-hidden">
        <div className={`px-4 py-5 text-center border-b-[3px] border-maroon ${lockedNow ? 'bg-coral text-cream' : 'bg-mint'}`}>
          <div className="mx-auto w-16 h-16 rounded-full bg-cream border-[3px] border-maroon grid place-items-center shadow-[0_3px_0_#4A1024] text-maroon">
            {lockedNow ? <ShieldIcon size={30} strokeWidth={2.8} /> : <ShieldCheck size={30} strokeWidth={2.8} />}
          </div>
          <h2 className="font-pixel text-xs sm:text-sm mt-3 leading-relaxed" style={lockedNow ? { textShadow: '2px 2px 0 #4A1024' } : undefined}>{headline.toUpperCase()}</h2>
          <p className="text-sm font-bold mt-2">{sub}</p>
        </div>
        <div className="p-4 space-y-4">
          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <span className="font-bold">Focus Shield</span>
            <span className="flex items-center gap-2">
              <span className="text-sm">{sh.enabled ? 'On' : 'Off'}</span>
              <input type="checkbox" checked={sh.enabled} onChange={(e) => api.setShield({ enabled: e.target.checked })} className="w-6 h-6 accent-[#EE4D63]" />
            </span>
          </label>
          <div>
            <div className="flex justify-between label-pixel text-[10px] mb-1">
              <span>Today's unlock goal</span>
              <span>{Math.min(status.progress, status.goal)} / {status.goal} {goal.unit}</span>
            </div>
            <div className="relative h-6 rounded-full border-[3px] border-maroon bg-cream-deep overflow-hidden">
              <div className="absolute inset-y-0 left-0 bg-mint transition-[width] duration-500" style={{ width: `${pct}%` }} />
              <div className="absolute inset-0 bar-seg" />
            </div>
          </div>
          <div className="flex items-center justify-between bg-parchment border-2 border-maroon rounded-xl px-3 py-2">
            <span className="text-sm font-bold">Resets at midnight in</span>
            <span className="font-pixel text-xs">{fmtDuration(msToMidnight(now))}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-sm btn-coral" onClick={() => onSiege(null)} disabled={!lockedNow}><Lock size={16} strokeWidth={3} /> View lockdown screen</button>
            {status.passActive ? (
              <button className="btn btn-sm" onClick={api.endPass}>End parley early</button>
            ) : (
              <button className="btn btn-sm btn-gold" onClick={api.buyPass} disabled={!status.locked || status.passesLeft === 0}>
                Parley {PASS.minutes} min · <Coin size={14} /> {PASS.cost} ({status.passesLeft} left)
              </button>
            )}
          </div>
        </div>
      </section>

      <section className="panel overflow-hidden">
        <div className="panel-title">Unlock condition</div>
        <div className="p-4 space-y-4">
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Goal type">
            {Object.entries(SHIELD_GOALS).map(([id, gl]) => (
              <button key={id} role="radio" aria-checked={sh.goalType === id} onClick={() => changeType(id)} className={`btn btn-sm ${sh.goalType === id ? 'btn-coral' : ''}`}>{gl.label}</button>
            ))}
          </div>
          <div className="flex items-center justify-center gap-4">
            <button className="btn btn-round !w-12 !h-12" onClick={() => setGoalValue(sh.goalValue - goal.step)} aria-label="Lower goal"><Minus size={20} strokeWidth={3} /></button>
            <div className="text-center min-w-[110px]">
              <div className="font-pixel text-2xl">{sh.goalValue}</div>
              <div className="text-sm font-bold opacity-75">{goal.unit} per day</div>
            </div>
            <button className="btn btn-round !w-12 !h-12" onClick={() => setGoalValue(sh.goalValue + goal.step)} aria-label="Raise goal"><Plus size={20} strokeWidth={3} /></button>
          </div>
          <p className="text-sm opacity-75 text-center">Start small. Three quick skirmishes is a fine day's work.</p>
        </div>
      </section>

      <section className="panel overflow-hidden">
        <div className="panel-title">Shielded apps</div>
        <div className="p-4 space-y-4">
          {sh.apps.length === 0 ? (
            <p className="text-center opacity-75">No apps on the list yet. Add your biggest time-sinks below.</p>
          ) : (
            <ul className="flex flex-wrap justify-center gap-x-2 gap-y-4">
              {sh.apps.map((a) => (
                <li key={a.id} className="relative">
                  <AppTile app={a} locked={lockedNow} onClick={() => tapApp(a)} />
                  <button className="absolute -top-2 right-0 w-7 h-7 rounded-full bg-cream border-2 border-maroon grid place-items-center" onClick={() => api.removeApp(a.id)} aria-label={`Remove ${a.name}`}>
                    <Trash2 size={12} strokeWidth={3} />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <p className="text-xs opacity-70 text-center">Tap a tile to try opening it. {lockedNow ? 'You will meet the lockdown screen.' : 'It is unlocked right now.'}</p>

          {presetsLeft.length > 0 && (
            <div>
              <div className="label-pixel text-[10px] mb-2">Quick add</div>
              <div className="flex flex-wrap gap-2">
                {presetsLeft.map((p) => (
                  <button key={p.name} className="chip cursor-pointer" style={{ background: APP_CATEGORIES[p.category].color }} onClick={() => api.addApp(p)}>
                    <Plus size={12} strokeWidth={3} /> {p.name}
                  </button>
                ))}
              </div>
            </div>
          )}
          <form onSubmit={addApp} className="panel panel-flat p-3 grid sm:grid-cols-2 gap-2">
            <label className="text-sm font-bold">App or site name
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Pinterest" className="mt-1 w-full h-11 px-3 rounded-lg border-[3px] border-maroon bg-white/70 font-normal" />
            </label>
            <label className="text-sm font-bold">Package or domain (optional)
              <input value={target} onChange={(e) => setTarget(e.target.value)} placeholder="pinterest.com" className="mt-1 w-full h-11 px-3 rounded-lg border-[3px] border-maroon bg-white/70 font-normal" />
            </label>
            <label className="text-sm font-bold">Category
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="mt-1 w-full h-11 px-3 rounded-lg border-[3px] border-maroon bg-white/70 font-normal">
                {Object.entries(APP_CATEGORIES).map(([id, c]) => <option key={id} value={id}>{c.label}</option>)}
              </select>
            </label>
            <div className="flex items-end"><button className="btn btn-coral w-full" type="submit"><Plus size={18} strokeWidth={3} /> Add to the list</button></div>
          </form>
        </div>
      </section>

      <section className="panel overflow-hidden">
        <div className="panel-title">Sentries</div>
        <div className="p-4 space-y-4">
          <label className="flex items-start gap-3 cursor-pointer">
            <input type="checkbox" checked={sh.lockDuringFocus} onChange={(e) => api.setShield({ lockDuringFocus: e.target.checked })} className="mt-1 w-6 h-6 accent-[#EE4D63]" />
            <span><span className="font-bold block">Raise the shield during focus</span><span className="text-sm opacity-75">Locks the list while a Focus Mode hourglass runs, even after your goal is met.</span></span>
          </label>
          <label className="flex items-start gap-3 cursor-pointer">
            <input type="checkbox" checked={sh.tabGuard} onChange={(e) => api.setShield({ tabGuard: e.target.checked })} className="mt-1 w-6 h-6 accent-[#EE4D63]" />
            <span><span className="font-bold block">Tab sentry</span><span className="text-sm opacity-75">If you leave this tab while the hourglass runs, you get a friendly nudge when you return.</span></span>
          </label>
          <div className="flex items-center gap-3 bg-parchment border-2 border-maroon rounded-xl px-3 py-2">
            <Eye size={18} strokeWidth={2.8} />
            <span className="text-sm font-bold flex-1">Stepped away during focus today</span>
            <span className="font-pixel text-[10px]">{status.leavesToday}× · {fmtAway(status.awayMs)}</span>
          </div>
        </div>
      </section>

      <section className="panel overflow-hidden">
        <div className="panel-title">Device blocking</div>
        <div className="p-4 space-y-3">
          <div className="flex items-center gap-3">
            <Smartphone size={22} strokeWidth={2.6} />
            <div className="flex-1">
              <div className="font-bold">{blocker.nativeBlocking ? `Native blocker (${blocker.platform})` : 'Browser mode (simulation)'}</div>
              <div className="text-sm opacity-75">Permission: {blocker.permission}</div>
            </div>
            <button className="btn btn-sm" onClick={blocker.requestPermissions}>{blocker.permission === 'granted' || blocker.permission === 'simulated' ? 'Re-check' : 'Grant access'}</button>
          </div>
          {!blocker.nativeBlocking && (
            <p className="text-sm bg-parchment border-2 border-maroon rounded-xl px-3 py-2">
              Web pages can't block other apps; browsers don't allow it. Here the shield tracks your goal, shows the lockdown screen and watches this tab.
              Wrapped as an Android or iOS app, the same settings drive real blocking through the AppBlocker plugin.
            </p>
          )}
          <div className="flex items-center gap-2 text-sm">
            {lockedNow ? <Lock size={16} strokeWidth={3} /> : <LockOpen size={16} strokeWidth={3} />}
            <span>Shield sent to blocker: <b>{lockedNow ? 'applied' : 'lifted'}</b></span>
          </div>
        </div>
      </section>
    </div>
  );
}
