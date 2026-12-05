import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle, Check, ChevronDown, ChevronUp, Crosshair, Eye, EyeOff, Feather, Hourglass, ListPlus, ListTree,
  Camera, Plus, Send, Settings, Sparkles, Trash2, X, ArrowLeft, Wand2,
} from 'lucide-react';
import { TIERS, TIER_ORDER } from '../lib/data';
import { DEFAULT_PROVIDER, PROVIDERS, apiKeyStore, askQuartermaster, isLlmReady, modelFor } from '../agent';
import { Avatar, RewardChips, TierBadge } from './ui';

export const STARTERS = [
  'Organize my messy brain dump',
  'Break down a hard Boss Battle',
  "I'm low energy—what should I do first?",
  'How does the Focus Shield & Quest Proof work?',
];

const QM_LOOK = {
  name: 'Quartermaster', base: 'dandy', cls: 'engineer', skin: '#F2BE96', hair: '#C9C9D1',
  coat: '#5B3A8C', trim: '#F2B934', head: 'goggles', armor: 'admiral', weapon: 'none', pet: 'none',
};
const FOCUS_CYCLE = [null, 15, 25, 50];

/* ---------- Pixel brass astrolabe ---------- */
export function Astrolabe({ size = 40, className = '' }) {
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} className={`pixel ${className}`} aria-hidden>
      <path d="M5 1h6v1h2v2h1v2h1v4h-1v2h-1v2h-2v1H5v-1H3v-2H2v-2H1V6h1V4h1V2h2z" fill="#4A1024" />
      <path d="M5 2h6v1h1v1h1v2h1v4h-1v2h-1v1h-1v1H5v-1H4v-1H3v-2H2V6h1V4h1V3h1z" fill="#D9A441" />
      <path d="M6 3h4v1h1v1h1v1h1v4h-1v1h-1v1h-1v1H6v-1H5v-1H4v-1H3V6h1V5h1V4h1z" fill="#FFF5E1" />
      <path d="M7 4h2v8H7zM4 7h8v2H4z" fill="#F2B934" />
      <path d="M7 7h2v2H7z" fill="#B5273E" />
      <path d="M10 4h1v1h-1zM5 11h1v1H5z" fill="#4A1024" />
    </svg>
  );
}

/* ---------- Tiny safe renderer: **bold** and "- " bullets, no HTML injection ---------- */
function Inline({ text }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((p, i) => (p.startsWith('**') && p.endsWith('**') ? <b key={i}>{p.slice(2, -2)}</b> : <React.Fragment key={i}>{p}</React.Fragment>));
}
function RichText({ text }) {
  const blocks = [];
  let list = null;
  text.split('\n').forEach((line, i) => {
    const bullet = line.match(/^\s*[-•]\s+(.*)$/);
    if (bullet) {
      if (!list) { list = []; blocks.push({ type: 'ul', items: list, key: i }); }
      list.push(bullet[1]);
    } else {
      list = null;
      if (line.trim()) blocks.push({ type: 'p', text: line, key: i });
    }
  });
  return blocks.map((b) => (b.type === 'ul' ? (
    <ul key={b.key} className="list-none space-y-1 my-1.5">
      {b.items.map((it, j) => (
        <li key={j} className="flex gap-2"><span className="mt-2 w-1.5 h-1.5 shrink-0 bg-coral border border-maroon" aria-hidden /><span><Inline text={it} /></span></li>
      ))}
    </ul>
  ) : <p key={b.key} className="my-1"><Inline text={b.text} /></p>));
}

/* ---------- One planned quest inside a plan card ---------- */
function PlannedQuest({ q, index, onChange, onAdd, onRemove }) {
  const [open, setOpen] = useState(q.tier === 'boss');
  const t = TIERS[q.tier];
  const added = !!q.addedId;
  const nextTier = TIER_ORDER[(TIER_ORDER.indexOf(q.tier) + 1) % TIER_ORDER.length];
  const nextFocus = FOCUS_CYCLE[(FOCUS_CYCLE.indexOf(q.focusMinutes || null) + 1) % FOCUS_CYCLE.length];

  return (
    <li className={`rounded-xl border-[3px] border-maroon bg-white/60 p-3 ${added ? 'opacity-75' : ''}`}>
      <div className="flex items-start gap-2.5">
        <span className="w-8 h-8 shrink-0 rounded-lg border-[3px] border-maroon grid place-items-center font-pixel text-[10px]" style={{ background: t.color }} aria-hidden>{index + 1}</span>
        <div className="flex-1 min-w-0">
          <p className="font-bold leading-snug break-words">{q.title}</p>
          <div className="flex flex-wrap gap-1.5 mt-1.5">
            <TierBadge tier={q.tier} compact onClick={added ? undefined : () => onChange({ tier: nextTier })} />
            <RewardChips xp={t.xp} gold={t.gold} />
          </div>
        </div>
        {!added && (
          <button className="p-1.5 opacity-50 hover:opacity-100" onClick={onRemove} aria-label={`Remove ${q.title} from the plan`}><X size={16} strokeWidth={3} /></button>
        )}
      </div>

      {q.reason && <p className="text-sm mt-2 opacity-80 italic">{q.reason}</p>}

      {q.steps.length > 0 && (
        <div className="mt-2">
          <button className="text-sm font-bold inline-flex items-center gap-1" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
            <ListTree size={14} strokeWidth={3} /> {q.steps.length} micro-steps {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
          {open && (
            <ol className="mt-1.5 space-y-1 text-sm">
              {q.steps.map((s, i) => (
                <li key={i} className="flex gap-2"><span className="font-pixel text-[9px] mt-1 opacity-60 w-4 shrink-0">{i + 1}</span><span>{s}</span></li>
              ))}
            </ol>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-1.5 mt-3">
        <button className="chip cursor-pointer" disabled={added} onClick={() => onChange({ proof: !q.proof })} aria-pressed={q.proof}
          style={{ background: q.proof ? '#E8DDF7' : 'transparent', opacity: q.proof ? 1 : 0.7 }} title="Require a photo before it pays out">
          <Camera size={12} strokeWidth={3} /> Proof {q.proof ? 'on' : 'off'}
        </button>
        <button className="chip cursor-pointer" disabled={added} onClick={() => onChange({ focusMinutes: nextFocus })}
          style={{ background: q.focusMinutes ? '#D9F0FF' : 'transparent', opacity: q.focusMinutes ? 1 : 0.7 }} title="Suggested Focus Mode session length">
          <Hourglass size={12} strokeWidth={3} /> {q.focusMinutes ? `Focus ${q.focusMinutes}m` : 'No focus timer'}
        </button>
        <span className="flex-1" />
        {added ? (
          <span className="chip" style={{ background: '#A6DDB0' }}><Check size={12} strokeWidth={4} /> On the board</span>
        ) : (
          <button className="btn btn-sm btn-gold" onClick={onAdd}><Plus size={16} strokeWidth={3} /> Add quest</button>
        )}
      </div>
    </li>
  );
}

/* ---------- Agent message ---------- */
function AgentBubble({ m, A, onFocusTask, onOpen, onSuggestion, isLast, busy }) {
  const [why, setWhy] = useState(true);
  const live = m.quests.filter((q) => !q.removed);
  const pending = live.filter((q) => !q.addedId);
  const update = (fn) => A.advisorUpdate(m.id, fn);

  const addQuests = (list) => {
    const ids = A.addPlannedQuests(list);
    update((old) => ({ ...old, quests: old.quests.map((q) => (ids[q.key] ? { ...q, addedId: ids[q.key] } : q)) }));
  };
  const patchQuest = (key, patch) => update((old) => ({ ...old, quests: old.quests.map((q) => (q.key === key ? { ...q, ...patch } : q)) }));
  const doAction = (a) => {
    if (a.type === 'addSteps') {
      A.addSteps(a.taskId, a.steps);
      update((old) => ({ ...old, actions: old.actions.map((x) => (x.key === a.key ? { ...x, done: true } : x)) }));
    }
    if (a.type === 'focus') onFocusTask(a.taskId);
    if (a.type === 'open') onOpen(a.target);
  };

  return (
    <div className="flex gap-2 items-start">
      <div className="w-10 h-10 shrink-0 rounded-full border-[3px] border-maroon bg-parchment overflow-hidden grid place-items-center" aria-hidden>
        <Avatar hero={QM_LOOK} width={34} bust />
      </div>
      <div className="flex-1 min-w-0 space-y-2">
        <div className="rounded-2xl rounded-tl-sm border-[3px] border-maroon bg-cream px-3.5 py-2.5 shadow-[0_3px_0_#4A1024]">
          {m.note && (
            <p className="text-xs font-bold bg-parchment border-2 border-maroon rounded-lg px-2 py-1.5 mb-2 flex gap-1.5">
              <AlertTriangle size={14} strokeWidth={3} className="shrink-0 mt-0.5" /> {m.note}
            </p>
          )}
          <div className="leading-relaxed"><RichText text={m.text} /></div>
          {m.source === 'llm' && <p className="label-pixel text-[9px] opacity-50 mt-1">AI advisor</p>}
        </div>

        {m.explanation.length > 0 && (
          <div className="rounded-xl border-2 border-maroon bg-parchment px-3 py-2">
            <button className="label-pixel text-[10px] flex items-center gap-1 w-full" onClick={() => setWhy((w) => !w)} aria-expanded={why}>
              <Wand2 size={12} strokeWidth={3} /> How I sorted it {why ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            </button>
            {why && (
              <ul className="mt-1.5 space-y-1 text-sm">
                {m.explanation.map((e, i) => (
                  <li key={i} className="flex gap-2"><span className="mt-1.5 w-1.5 h-1.5 shrink-0 bg-brass border border-maroon" aria-hidden /><span>{e}</span></li>
                ))}
              </ul>
            )}
          </div>
        )}

        {live.length > 0 && (
          <div className="rounded-2xl border-[3px] border-maroon bg-parchment p-2.5 shadow-[inset_0_0_0_2px_#D9A441]">
            <div className="flex items-center justify-between px-1 pb-2">
              <span className="label-pixel text-[10px]">Battle orders · {live.length} quest{live.length > 1 ? 's' : ''}</span>
              <span className="text-xs font-bold opacity-70">in suggested order</span>
            </div>
            <ol className="space-y-2">
              {live.map((q, i) => (
                <PlannedQuest key={q.key} q={q} index={i}
                  onChange={(patch) => patchQuest(q.key, patch)}
                  onRemove={() => patchQuest(q.key, { removed: true })}
                  onAdd={() => addQuests([q])}
                />
              ))}
            </ol>
            {pending.length > 1 ? (
              <button className="btn btn-coral w-full mt-3 !min-h-[52px]" onClick={() => addQuests(pending)}>
                <ListPlus size={20} strokeWidth={3} /> Add all {pending.length} quests to board
              </button>
            ) : pending.length === 0 ? (
              <p className="text-center text-sm font-bold mt-3"><Check size={14} strokeWidth={4} className="inline -mt-0.5" /> All on the board. Huzzah!</p>
            ) : null}
          </div>
        )}

        {m.actions.length > 0 && (
          <div className="space-y-2">
            {m.actions.map((a) => (
              <div key={a.key} className="rounded-xl border-[3px] border-maroon bg-white/60 p-3">
                {a.type === 'addSteps' && (
                  <>
                    <p className="font-bold">{a.taskTitle}</p>
                    <ol className="mt-1 space-y-0.5 text-sm">
                      {a.steps.map((s, i) => <li key={i} className="flex gap-2"><span className="font-pixel text-[9px] mt-1 opacity-60 w-4">{i + 1}</span>{s}</li>)}
                    </ol>
                    <button className={`btn btn-sm mt-2 ${a.done ? 'btn-mint' : 'btn-gold'}`} disabled={a.done} onClick={() => doAction(a)}>
                      {a.done ? <><Check size={14} strokeWidth={4} /> Steps added</> : <><ListPlus size={16} strokeWidth={3} /> Add {a.steps.length} steps to this quest</>}
                    </button>
                  </>
                )}
                {a.type === 'focus' && (
                  <div className="flex items-center gap-2">
                    <span className="flex-1 font-bold leading-snug">{a.taskTitle}</span>
                    <button className="btn btn-sm btn-gold" onClick={() => doAction(a)}><Crosshair size={16} strokeWidth={3} /> Focus on this</button>
                  </div>
                )}
                {a.type === 'open' && (
                  <button className="btn btn-sm w-full" onClick={() => doAction(a)}>{a.label}</button>
                )}
              </div>
            ))}
          </div>
        )}

        {isLast && m.suggestions.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {m.suggestions.map((s) => (
              <button key={s} className="chip cursor-pointer hover:brightness-105" style={{ background: '#FFF0C2' }} disabled={busy} onClick={() => onSuggestion(s)}>{s}</button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- AI settings ---------- */
function AdvisorSettings({ config, onSave, onBack }) {
  const [c, setC] = useState(config);
  const [key, setKey] = useState(apiKeyStore.get());
  const [show, setShow] = useState(false);
  const [test, setTest] = useState(null);
  const [advanced, setAdvanced] = useState(!!config.endpoint || (config.provider !== DEFAULT_PROVIDER));
  const p = PROVIDERS[c.provider] || PROVIDERS.openai;
  const set = (patch) => setC((old) => ({ ...old, ...patch }));

  const save = () => { apiKeyStore.set(key.trim()); onSave(c); };
  const runTest = async () => {
    apiKeyStore.set(key.trim());
    setTest({ state: 'busy' });
    const r = await askQuartermaster('Say hello in one sentence. Return an empty quests array.', { tasks: [] }, { ...c, mode: 'llm' }, []);
    setTest(r.note ? { state: 'fail', msg: r.note } : { state: 'ok', msg: r.text });
  };

  return (
    <div className="p-4 space-y-4">
      <button className="btn btn-sm" onClick={onBack}><ArrowLeft size={16} strokeWidth={3} /> Back to chat</button>
      <fieldset>
        <legend className="label-pixel text-[10px] mb-2">Brain</legend>
        <div className="grid grid-cols-2 gap-2">
          <button className={`btn btn-sm ${c.mode === 'local' ? 'btn-coral' : ''}`} aria-pressed={c.mode === 'local'} onClick={() => set({ mode: 'local' })}>Built-in rules</button>
          <button className={`btn btn-sm ${c.mode === 'llm' ? 'btn-coral' : ''}`} aria-pressed={c.mode === 'llm'} onClick={() => set({ mode: 'llm' })}>AI model</button>
        </div>
        <p className="text-sm opacity-75 mt-2">
          {c.mode === 'local'
            ? 'Works offline with no account. Good at splitting lists, tagging effort and suggesting steps.'
            : 'Uses an AI model for smarter sorting and free-form questions. If it fails, I fall back to built-in rules.'}
        </p>
      </fieldset>

      {c.mode === 'llm' && (
        <div className="space-y-3">
          {c.provider === 'groq' && (
            <div className="rounded-xl border-[3px] border-maroon bg-mint/60 p-3 space-y-2">
              <p className="font-bold flex items-center gap-1.5"><Sparkles size={16} strokeWidth={3} /> Free AI: Groq · {PROVIDERS.groq.model}</p>
              <p className="text-sm">A strong open model, very fast, and free: no card needed, about 1,000 requests a day. You only need a free key:</p>
              <ol className="text-sm space-y-1 list-decimal pl-5">
                <li>Open <a href={PROVIDERS.groq.keyUrl} target="_blank" rel="noopener noreferrer" className="font-bold underline">console.groq.com/keys</a> and sign in (Google, GitHub or email).</li>
                <li>Press <b>Create API Key</b> and copy it.</li>
                <li>Paste it below and press <b>Save settings</b>.</li>
              </ol>
              <p className="text-xs opacity-80">Your messages and quest titles are sent to Groq to get a reply. Avoid pasting private details.</p>
            </div>
          )}
          <label className="block text-sm font-bold">{c.provider === 'groq' ? 'Your free Groq API key' : 'API key'}
            <span className="mt-1 flex gap-2">
              <input type={show ? 'text' : 'password'} value={key} onChange={(e) => setKey(e.target.value)} placeholder={c.provider === 'groq' && !c.endpoint ? 'Paste your Groq key here' : 'Not needed for a proxy or local server'} className="flex-1 min-w-0 h-11 px-3 rounded-lg border-[3px] border-maroon bg-white/70 font-normal" autoComplete="off" spellCheck={false} />
              <button type="button" className="btn btn-sm !px-3" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide key' : 'Show key'}>{show ? <EyeOff size={16} /> : <Eye size={16} />}</button>
            </span>
          </label>
          <p className="text-xs bg-parchment border-2 border-maroon rounded-lg px-3 py-2">
            The key is stored only in this browser and sent only to {c.endpoint ? 'your endpoint' : PROVIDERS[c.provider] ? PROVIDERS[c.provider].label : 'the provider'}. Anyone using this device could read it.
            For shared use, put the key on a server-side proxy instead.
          </p>

          <button type="button" className="text-sm font-bold underline inline-flex items-center gap-1" onClick={() => setAdvanced((a) => !a)} aria-expanded={advanced}>
            Other providers & models {advanced ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
          {advanced && (
            <div className="space-y-3 rounded-xl border-2 border-maroon/50 p-3">
              <label className="block text-sm font-bold">Provider
                <select value={c.provider} onChange={(e) => set({ provider: e.target.value, model: '' })} className="mt-1 w-full h-11 px-3 rounded-lg border-[3px] border-maroon bg-white/70 font-normal">
                  {Object.entries(PROVIDERS).map(([id, pr]) => <option key={id} value={id}>{pr.label}{id === DEFAULT_PROVIDER ? ' (recommended)' : ''}</option>)}
                </select>
              </label>
              <label className="block text-sm font-bold">Model
                <input value={c.model} onChange={(e) => set({ model: e.target.value.trim() })} placeholder={p.model ? `${p.model} (default)` : p.modelHint} className="mt-1 w-full h-11 px-3 rounded-lg border-[3px] border-maroon bg-white/70 font-normal" autoComplete="off" spellCheck={false} />
              </label>
              <label className="block text-sm font-bold">Endpoint (optional)
                <input value={c.endpoint} onChange={(e) => set({ endpoint: e.target.value.trim() })} placeholder={p.endpoint} className="mt-1 w-full h-11 px-3 rounded-lg border-[3px] border-maroon bg-white/70 font-normal" autoComplete="off" spellCheck={false} />
                <span className="block text-xs font-normal opacity-70 mt-1">Leave empty for the provider default, or use a proxy URL, OpenRouter, or a local Ollama server.</span>
              </label>
            </div>
          )}
          <button className="btn btn-sm" onClick={runTest} disabled={!modelFor(c) || (test && test.state === 'busy')}>
            {test && test.state === 'busy' ? 'Testing…' : 'Test connection'}
          </button>
          {test && test.state !== 'busy' && (
            <p className={`text-sm font-bold rounded-lg px-3 py-2 border-2 border-maroon ${test.state === 'ok' ? 'bg-mint' : 'bg-[#FFD9D9]'}`} role="status">
              {test.state === 'ok' ? `Connected: “${test.msg.slice(0, 120)}”` : test.msg}
            </p>
          )}
        </div>
      )}
      <button className="btn btn-coral w-full" onClick={save}>Save settings</button>
    </div>
  );
}

/* ---------- Drawer ---------- */
export default function AdvisorDrawer({ g, A, onClose, onFocusTask, onOpen, seed }) {
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState('chat');
  const [confirmClear, setConfirmClear] = useState(false);
  const [settingsSeed, setSettingsSeed] = useState(null); // preset when opened from "Set up"
  const scrollRef = useRef(null);
  const inputRef = useRef(null);
  const msgs = g.advisor.messages;
  const cfg = g.advisor.config;
  const aiReady = isLlmReady(cfg);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [onClose]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [msgs.length, busy, view]);

  const send = async (text) => {
    const t = (text || '').trim();
    if (!t || busy) return;
    setInput('');
    const history = msgs;
    A.advisorPush({ id: `u${Date.now()}`, role: 'user', text: t, t: Date.now() });
    setBusy(true);
    try {
      const reply = await askQuartermaster(t, { tasks: g.tasks, level: g.level, gold: g.gold, hp: g.hp }, cfg, history);
      A.advisorPush(reply);
    } finally {
      setBusy(false);
      requestAnimationFrame(() => inputRef.current && inputRef.current.focus());
    }
  };

  // Text handed over from Quick Capture ("Sort it for me") is sent straight away.
  const seeded = useRef(null);
  useEffect(() => {
    if (seed && seed.id !== seeded.current) {
      seeded.current = seed.id;
      send(seed.text);
    }
  }, [seed]); // eslint-disable-line react-hooks/exhaustive-deps

  const lastAgent = [...msgs].reverse().find((m) => m.role === 'agent');

  return (
    <div className="fixed inset-0 z-[60] flex justify-end bg-maroon/60" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside role="dialog" aria-modal="true" aria-label="Royal Quartermaster"
        className="slide-left w-full sm:max-w-[460px] h-full flex flex-col bg-cream border-l-[3px] border-maroon shadow-[-6px_0_0_#4A1024]">
        {/* Header */}
        <header className="relative bg-coral border-b-[3px] border-maroon px-3 pt-3 pb-3 text-cream">
          <div className="flex items-center gap-3">
            <div className="relative w-14 h-14 shrink-0 rounded-full bg-cream border-[3px] border-maroon overflow-hidden grid place-items-center shadow-[0_3px_0_#4A1024]">
              <Avatar hero={QM_LOOK} width={50} bust className="bob" />
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="font-pixel text-[11px] sm:text-xs leading-relaxed" style={{ textShadow: '2px 2px 0 #4A1024' }}>ROYAL QUARTERMASTER</h2>
              <p className="text-sm font-bold opacity-95 flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full border border-maroon ${aiReady ? 'bg-mint' : 'bg-sun'}`} aria-hidden />
                {aiReady ? `AI advisor · ${modelFor(cfg)}` : 'Built-in advisor · works offline'}
              </p>
            </div>
            <button className="btn btn-round !w-10 !h-10 text-maroon" onClick={() => setView(view === 'settings' ? 'chat' : 'settings')} aria-label="Advisor settings"><Settings size={18} strokeWidth={2.8} /></button>
            <button className="btn btn-round !w-10 !h-10 text-maroon" onClick={onClose} aria-label="Close advisor"><X size={18} strokeWidth={3} /></button>
          </div>
          <Astrolabe size={44} className="absolute -bottom-6 right-4 drop-shadow-[2px_2px_0_#4A1024]" />
        </header>

        {view === 'settings' ? (
          <div className="flex-1 overflow-y-auto">
            <AdvisorSettings config={settingsSeed || cfg} onBack={() => { setSettingsSeed(null); setView('chat'); }}
              onSave={(c) => { A.setAdvisorConfig(c); setSettingsSeed(null); setView('chat'); }} />
          </div>
        ) : (
          <>
            {!aiReady && !cfg.hideAiTip && (
              <div className="flex items-center gap-2 bg-mint border-b-[3px] border-maroon pl-3 pr-1.5 py-2 pt-6">
                <Sparkles size={16} strokeWidth={3} className="shrink-0" />
                <p className="flex-1 text-sm font-bold leading-snug">Want smarter sorting? Turn on free AI (Groq).</p>
                <button className="btn btn-sm !min-h-[34px]" onClick={() => { setSettingsSeed({ ...cfg, mode: 'llm', provider: cfg.provider || DEFAULT_PROVIDER }); setView('settings'); }}>Set up</button>
                <button className="p-1.5 opacity-60 hover:opacity-100" onClick={() => A.setAdvisorConfig({ hideAiTip: true })} aria-label="Hide this tip"><X size={14} strokeWidth={3} /></button>
              </div>
            )}
            <div ref={scrollRef} className="flex-1 overflow-y-auto px-3 pt-7 pb-4 space-y-4 parchment-bg" aria-live="polite">
              {msgs.length === 0 && (
                <div className="flex gap-2 items-start">
                  <div className="w-10 h-10 shrink-0 rounded-full border-[3px] border-maroon bg-parchment overflow-hidden grid place-items-center" aria-hidden>
                    <Avatar hero={QM_LOOK} width={34} bust />
                  </div>
                  <div className="flex-1 rounded-2xl rounded-tl-sm border-[3px] border-maroon bg-cream px-3.5 py-2.5 shadow-[0_3px_0_#4A1024] leading-relaxed">
                    <p className="font-bold">Good day, Commander {g.hero.name.replace(/^Commander\s+/i, '')}!</p>
                    <p className="mt-1">Too much rattling around in your head? Pour it all out here, messy as you like. I'll sort it into quests with effort tags, small steps and a sensible order. Then you add them to your board with one tap.</p>
                    <p className="mt-1">I can also explain how anything here works.</p>
                  </div>
                </div>
              )}
              {msgs.map((m) => (m.role === 'user' ? (
                <div key={m.id} className="flex justify-end">
                  <div className="max-w-[85%] rounded-2xl rounded-tr-sm border-[3px] border-maroon bg-sun px-3.5 py-2 shadow-[0_3px_0_#4A1024] whitespace-pre-wrap break-words">{m.text}</div>
                </div>
              ) : (
                <AgentBubble key={m.id} m={m} A={A} busy={busy} isLast={m === lastAgent && !busy}
                  onFocusTask={onFocusTask} onOpen={onOpen} onSuggestion={send} />
              )))}
              {busy && (
                <div className="flex gap-2 items-center" role="status" aria-label="The Quartermaster is thinking">
                  <div className="w-10 h-10 shrink-0 rounded-full border-[3px] border-maroon bg-parchment overflow-hidden grid place-items-center"><Avatar hero={QM_LOOK} width={34} bust /></div>
                  <div className="rounded-2xl border-[3px] border-maroon bg-cream px-4 py-3 flex items-center gap-1.5">
                    <Feather size={16} strokeWidth={2.8} className="quill" />
                    <span className="typing-dot" /><span className="typing-dot" style={{ animationDelay: '150ms' }} /><span className="typing-dot" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              )}
            </div>

            {/* Composer */}
            <div className="border-t-[3px] border-maroon bg-parchment px-3 pt-2.5 pb-3 space-y-2">
              <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1" role="list" aria-label="Quick prompts">
                {STARTERS.map((s) => (
                  <button key={s} role="listitem" className="chip cursor-pointer whitespace-nowrap shrink-0" style={{ background: '#FFF5E1' }} disabled={busy} onClick={() => send(s)}>
                    <Sparkles size={12} strokeWidth={3} /> {s}
                  </button>
                ))}
              </div>
              <form className="flex gap-2 items-end" onSubmit={(e) => { e.preventDefault(); send(input); }}>
                <label htmlFor="qm-input" className="sr-only">Message the Quartermaster</label>
                <textarea
                  id="qm-input" ref={inputRef} value={input} rows={Math.min(5, Math.max(2, input.split('\n').length))}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(input); } }}
                  placeholder="Dump it all here: reply to email, fix bug, clean desk, so tired…"
                  className="flex-1 min-w-0 px-3 py-2 text-base rounded-xl border-[3px] border-maroon bg-white/80 resize-none placeholder:text-maroon/50 leading-snug"
                />
                <button type="submit" className="btn btn-coral !w-12 !h-12 !px-0 shrink-0" disabled={busy || !input.trim()} aria-label="Send"><Send size={20} strokeWidth={3} /></button>
              </form>
              <div className="flex items-center justify-between text-xs opacity-70">
                <span>Enter to send · Shift+Enter for a new line</span>
                {msgs.length > 0 && (confirmClear ? (
                  <span className="flex gap-2">
                    <button className="font-bold underline" onClick={() => { A.advisorClear(); setConfirmClear(false); }}>Clear chat</button>
                    <button className="underline" onClick={() => setConfirmClear(false)}>Keep</button>
                  </span>
                ) : (
                  <button className="inline-flex items-center gap-1 underline" onClick={() => setConfirmClear(true)}><Trash2 size={12} /> Clear</button>
                ))}
              </div>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
