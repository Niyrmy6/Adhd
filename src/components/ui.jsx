import React, { useEffect } from 'react';
import { Zap, Flag, Skull, X } from 'lucide-react';
import { TIERS } from '../lib/data';
import { AVATAR_VIEW, BUST_VIEW, PET_VIEW, buildAvatar, buildPet, toRuns } from '../lib/sprite';

const TIER_ICONS = { Zap, Flag, Skull };

/* ---------- Pixel sprites ---------- */
export function PixelSvg({ map, view, width, className = '', label }) {
  const runs = React.useMemo(() => toRuns(map), [map]);
  const [vx, vy, vw, vh] = view.split(' ').map(Number);
  return (
    <svg
      className={`pixel ${className}`}
      viewBox={view}
      width={width}
      height={(width * vh) / vw}
      role="img"
      aria-label={label}
    >
      {runs.map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width={r.w} height={1} fill={r.c} />
      ))}
    </svg>
  );
}

export function Avatar({ hero, width = 120, bust = false, className = '', override }) {
  const cfg = { ...hero, ...override };
  const sig = JSON.stringify(cfg);
  const map = React.useMemo(() => buildAvatar(cfg), [sig]); // eslint-disable-line react-hooks/exhaustive-deps
  return <PixelSvg map={map} view={bust ? BUST_VIEW : AVATAR_VIEW} width={width} className={className} label={`${hero.name || 'Hero'} pixel portrait`} />;
}

export function Pet({ id, width = 56, className = '' }) {
  const map = React.useMemo(() => buildPet(id), [id]);
  if (id === 'none') return null;
  return <PixelSvg map={map} view={PET_VIEW} width={width} className={className} label={`${id} companion`} />;
}

/* ---------- Badges & bars ---------- */
export function EnergyPips({ level }) {
  return (
    <span className="inline-flex gap-0.5" aria-hidden>
      {[1, 2, 3].map((n) => (
        <span key={n} className="block w-2 h-3 border border-maroon" style={{ background: n <= level ? '#4A1024' : 'transparent' }} />
      ))}
    </span>
  );
}

export function TierBadge({ tier, onClick, compact }) {
  const t = TIERS[tier];
  const Icon = TIER_ICONS[t.icon];
  const inner = (
    <>
      <Icon size={14} strokeWidth={3} aria-hidden />
      <span>{t.name}</span>
      {!compact && <span className="opacity-70 font-normal hidden sm:inline">· {t.time}</span>}
      <EnergyPips level={t.energy} />
    </>
  );
  const cls = 'chip';
  return onClick ? (
    <button className={`${cls} cursor-pointer hover:brightness-105`} style={{ background: t.color }} onClick={onClick} title={`${t.energyLabel}. Tap to change difficulty.`}>
      {inner}
    </button>
  ) : (
    <span className={cls} style={{ background: t.color }} title={t.energyLabel}>{inner}</span>
  );
}

export function RewardChips({ xp, gold }) {
  return (
    <>
      <span className="chip" style={{ background: '#FFF0C2' }}>+{xp} XP</span>
      <span className="chip" style={{ background: '#FFE08A' }}>
        <Coin size={12} /> +{gold}
      </span>
    </>
  );
}

export function Coin({ size = 16 }) {
  return (
    <svg className="pixel inline-block" viewBox="0 0 8 8" width={size} height={size} aria-hidden>
      <path d="M2 0h4v1h1v1h1v4H7v1H6v1H2V7H1V6H0V2h1V1h1z" fill="#4A1024" />
      <path d="M2 1h4v1h1v4H6v1H2V6H1V2h1z" fill="#FFC24B" />
      <path d="M2 2h1v3H2zM3 1h2v1H3z" fill="#FFF0C2" />
      <path d="M5 2h1v4H5z" fill="#D9A441" />
    </svg>
  );
}

export function Bar({ value, max, color, icon, label, text }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className="flex items-center gap-2" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.round(value)}>
      <span className="w-8 h-8 shrink-0 grid place-items-center rounded-full border-[3px] border-maroon bg-cream">{icon}</span>
      <div className="flex-1">
        <div className="flex justify-between label-pixel text-[10px] mb-1">
          <span>{label}</span>
          <span>{text}</span>
        </div>
        <div className="relative h-5 rounded-full border-[3px] border-maroon bg-cream-deep overflow-hidden">
          <div className="absolute inset-y-0 left-0 transition-[width] duration-500 ease-out" style={{ width: `${pct}%`, background: color }} />
          <div className="absolute inset-0 bar-seg" />
        </div>
      </div>
    </div>
  );
}

/* ---------- Modal ---------- */
export function Modal({ title, onClose, children, wide, hideClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && !hideClose && onClose();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [onClose, hideClose]);
  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-3 bg-maroon/70" onMouseDown={(e) => e.target === e.currentTarget && !hideClose && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} className={`panel pop w-full ${wide ? 'max-w-3xl' : 'max-w-lg'} max-h-[92vh] overflow-y-auto`}>
        <div className="panel-title flex items-center justify-between gap-3 sticky top-0 z-10">
          <h2 className="font-pixel text-[11px] sm:text-sm leading-relaxed text-left">{title}</h2>
          {!hideClose && (
            <button className="btn btn-round btn-sm !w-10 !h-10" onClick={onClose} aria-label="Close">
              <X size={18} strokeWidth={3} />
            </button>
          )}
        </div>
        <div className="p-4 sm:p-6">{children}</div>
      </div>
    </div>
  );
}
