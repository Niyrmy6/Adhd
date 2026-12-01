import React from 'react';
import { Coin } from './ui';

const COLORS = ['#FFC24B', '#EE4D63', '#8FD3F4', '#A6DDB0', '#F59BB8', '#B9A0E0', '#FFB27D'];

/** Build the data for one burst so it stays stable across re-renders. */
export function makeBurst(x, y, count = 28, big = false) {
  return {
    type: 'burst', x, y,
    parts: Array.from({ length: count }, (_, i) => {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const d = (big ? 110 : 70) + Math.random() * (big ? 120 : 60);
      return {
        dx: Math.round(Math.cos(a) * d), dy: Math.round(Math.sin(a) * d - 20),
        c: COLORS[i % COLORS.length], size: Math.random() > 0.5 ? 8 : 6, delay: Math.round(Math.random() * 120),
      };
    }),
  };
}

export function FxLayer({ items }) {
  return (
    <div className="fixed inset-0 pointer-events-none z-[90] overflow-hidden" aria-hidden>
      {items.map((it) => {
        if (it.type === 'burst') {
          return (
            <div key={it.id} className="absolute" style={{ left: it.x, top: it.y }}>
              {it.parts.map((p, i) => (
                <span key={i} className="spark" style={{ '--dx': `${p.dx}px`, '--dy': `${p.dy}px`, background: p.c, width: p.size, height: p.size, animationDelay: `${p.delay}ms`, border: '1px solid #4A1024' }} />
              ))}
            </div>
          );
        }
        if (it.type === 'float') {
          return (
            <div key={it.id} className="absolute floatup font-pixel text-xs text-maroon flex items-center gap-1" style={{ left: it.x - 30, top: it.y - 10, textShadow: '1px 1px 0 #FFF5E1, -1px -1px 0 #FFF5E1, 1px -1px 0 #FFF5E1, -1px 1px 0 #FFF5E1' }}>
              {it.coin && <Coin size={16} />} {it.text}
            </div>
          );
        }
        if (it.type === 'coin') {
          return (
            <div key={it.id} className="absolute flyto" style={{ left: it.x, top: it.y, '--tx': `${it.tx}px`, '--ty': `${it.ty}px`, animationDelay: `${it.delay}ms` }}>
              <Coin size={22} />
            </div>
          );
        }
        return null;
      })}
    </div>
  );
}

export function Banner({ banner }) {
  if (!banner) return null;
  return (
    <div className="fixed top-3 inset-x-0 z-[80] flex justify-center px-3 pointer-events-none">
      <div key={banner.id} className="panel slidein max-w-md w-full px-4 py-3 text-center" role="status" aria-live="polite" style={{ background: banner.tone === 'error' ? '#FFD9D9' : '#FFF5E1' }}>
        <div className="font-bold text-base">{banner.title}</div>
        {banner.sub && <div className="text-sm font-bold mt-1 opacity-80">{banner.sub}</div>}
      </div>
    </div>
  );
}
