import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, ImagePlus, RefreshCw, RotateCcw, Stamp, Trash2, X } from 'lucide-react';
import { TIERS } from '../lib/data';
import { fileToDataUrl, videoFrameToDataUrl } from '../lib/image';
import { proofStore } from '../lib/proofStore';
import { canvas, toRuns } from '../lib/sprite';
import { Modal, RewardChips, TierBadge } from './ui';

/* ---------- Pixel wax seal ---------- */
function buildSeal() {
  const { m, p } = canvas();
  const cx = 12;
  const cy = 12;
  for (let y = 0; y < 25; y++) {
    for (let x = 0; x < 25; x++) {
      const d = Math.hypot(x - cx, y - cy);
      const a = Math.atan2(y - cy, x - cx);
      const edge = 10.6 + Math.sin(a * 7) * 0.9 + Math.cos(a * 3) * 0.5;
      if (d <= edge) {
        let c = '#B5273E';
        if (d > 7 && d < 8.3) c = '#8F1D2E';
        else if (d <= 7) c = '#C9334A';
        if (x < cx - 3 && y < cy - 3 && d > 8.3 && d < 10) c = '#E3594F';
        p(x, y, c);
      }
    }
  }
  // gold crown
  [[8, 9], [12, 8], [16, 9]].forEach(([x, y]) => { p(x, y, '#F2B934'); p(x, y + 1, '#F2B934'); });
  for (let x = 8; x <= 16; x++) { p(x, 11, '#F2B934'); p(x, 12, '#F2B934'); }
  p(10, 10, '#F2B934'); p(14, 10, '#F2B934');
  for (let x = 8; x <= 16; x++) p(x, 14, '#D9A441');
  p(12, 12, '#3AA0E0');
  return m;
}

export function WaxSeal({ size = 72, className = '' }) {
  const runs = useMemo(() => toRuns(buildSeal()), []);
  return (
    <svg className={`pixel ${className}`} viewBox="-2 -2 29 35" width={size} height={(size * 35) / 29} role="img" aria-label="Verified Victory wax seal">
      <path d="M4 22h6v10l-3-2-3 2zM15 22h6v10l-3-2-3 2z" fill="#8F1D2E" stroke="#2A0C18" strokeWidth="0.8" />
      {runs.map((r, i) => <rect key={i} x={r.x} y={r.y} width={r.w} height={1} fill={r.c} />)}
      <rect x="-1" y="17" width="27" height="6" fill="#FFF5E1" stroke="#2A0C18" strokeWidth="0.8" />
      <text x="12.5" y="21.6" textAnchor="middle" fontSize="3" fontFamily="'Press Start 2P', monospace" fill="#8F1D2E">VERIFIED</text>
    </svg>
  );
}

/* ---------- Capture / upload modal ---------- */
export function ProofModal({ task, onCancel, onConfirm, sfx }) {
  const [mode, setMode] = useState('choose'); // choose | camera | preview | sealing
  const [image, setImage] = useState(null);
  const [error, setError] = useState('');
  const [facing, setFacing] = useState('environment');
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const uploadRef = useRef(null);
  const captureRef = useRef(null);
  const tier = TIERS[task.tier];
  const hasCamera = typeof navigator !== 'undefined' && navigator.mediaDevices && navigator.mediaDevices.getUserMedia;

  const stopCamera = () => {
    if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  };
  useEffect(() => stopCamera, []);
  const [streamVersion, setStreamVersion] = useState(0);
  useEffect(() => {
    const v = videoRef.current;
    if (mode === 'camera' && v && streamRef.current) {
      v.srcObject = streamRef.current;
      v.play().catch(() => {});
    }
  }, [mode, streamVersion]);

  const startCamera = async (face = facing) => {
    setError('');
    stopCamera();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: face }, width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false,
      });
      streamRef.current = stream;
      setMode('camera');
      setStreamVersion((v) => v + 1);
    } catch (e) {
      setMode('choose');
      setError(
        e && e.name === 'NotAllowedError'
          ? 'Camera permission was declined. You can allow it in your browser settings, or upload a photo instead.'
          : 'No camera could be opened here. Try uploading a photo instead.'
      );
    }
  };

  const snap = () => {
    try {
      const data = videoFrameToDataUrl(videoRef.current);
      stopCamera();
      setImage(data);
      setMode('preview');
      sfx.click();
    } catch (e) {
      setError(e.message);
    }
  };

  const onFile = async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      setImage(await fileToDataUrl(file));
      setMode('preview');
      setError('');
    } catch (err) {
      setError(err.message);
    }
  };

  const seal = () => {
    setMode('sealing');
    sfx.seal();
    setTimeout(() => onConfirm(image), 1150);
  };

  return (
    <Modal title="QUEST PROOF" onClose={() => { stopCamera(); onCancel(); }} hideClose={mode === 'sealing'}>
      <div className="space-y-4">
        <div className="text-center">
          <p className="text-sm opacity-75">Present your evidence, Commander.</p>
          <h3 className="text-xl font-bold leading-snug mt-1 break-words">{task.title}</h3>
          <div className="flex flex-wrap justify-center gap-1.5 mt-2">
            <TierBadge tier={task.tier} compact />
            <RewardChips xp={tier.xp} gold={tier.gold} />
          </div>
        </div>

        <div className="relative rounded-2xl border-[3px] border-maroon bg-parchment p-2 shadow-[inset_0_0_0_2px_#D9A441]">
          <div className="relative aspect-[4/3] rounded-xl overflow-hidden bg-maroon/90 grid place-items-center">
            {mode === 'camera' && <video ref={videoRef} className="w-full h-full object-cover" playsInline muted autoPlay />}
            {(mode === 'preview' || mode === 'sealing') && image && <img src={image} alt="Your proof" className="w-full h-full object-cover" />}
            {mode === 'choose' && (
              <div className="text-cream text-center px-6">
                <Camera size={40} strokeWidth={2.5} className="mx-auto mb-2" />
                <p className="font-bold">Snap a quick photo of the finished deed.</p>
                <p className="text-sm opacity-80 mt-1">The tidy desk, the sent email, the cooked supper.</p>
              </div>
            )}
            {mode === 'sealing' && (
              <div className="absolute inset-0 grid place-items-center bg-maroon/25">
                <WaxSeal size={130} className="stamp" />
              </div>
            )}
          </div>
        </div>

        {error && <p className="text-sm font-bold bg-[#FFD9D9] border-2 border-maroon rounded-lg px-3 py-2" role="alert">{error}</p>}

        {mode === 'choose' && (
          <div className="grid sm:grid-cols-2 gap-3">
            {hasCamera ? (
              <button className="btn btn-coral !min-h-[52px]" onClick={() => startCamera()}><Camera size={20} strokeWidth={3} /> Open camera</button>
            ) : (
              <button className="btn btn-coral !min-h-[52px]" onClick={() => captureRef.current.click()}><Camera size={20} strokeWidth={3} /> Take a photo</button>
            )}
            <button className="btn btn-gold !min-h-[52px]" onClick={() => uploadRef.current.click()}><ImagePlus size={20} strokeWidth={3} /> Upload a snapshot</button>
          </div>
        )}
        {mode === 'camera' && (
          <div className="flex gap-3">
            <button className="btn btn-coral flex-1 !min-h-[56px] text-lg" onClick={snap}><Camera size={22} strokeWidth={3} /> Capture</button>
            <button className="btn" aria-label="Switch camera" onClick={() => { const f = facing === 'environment' ? 'user' : 'environment'; setFacing(f); startCamera(f); }}><RefreshCw size={20} strokeWidth={3} /></button>
            <button className="btn" aria-label="Cancel camera" onClick={() => { stopCamera(); setMode('choose'); }}><X size={20} strokeWidth={3} /></button>
          </div>
        )}
        {mode === 'preview' && (
          <div className="flex flex-col sm:flex-row gap-3">
            <button className="btn btn-mint flex-1 !min-h-[56px] text-lg" onClick={seal}><Stamp size={22} strokeWidth={3} /> Seal the victory</button>
            <button className="btn" onClick={() => { setImage(null); setMode('choose'); }}><RotateCcw size={18} strokeWidth={3} /> Retake</button>
          </div>
        )}
        {mode === 'sealing' && <p className="text-center font-pixel text-xs leading-relaxed">Verified Victory!</p>}

        <input ref={uploadRef} type="file" accept="image/*" className="hidden" onChange={onFile} />
        <input ref={captureRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={onFile} />
        <p className="text-xs opacity-60 text-center">Photos stay on this device, saved in your browser storage.</p>
      </div>
    </Modal>
  );
}

/* ---------- Victory Scroll / War Log ---------- */
const fmtWhen = (t) =>
  new Date(t).toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

function SampleArt() {
  return (
    <svg viewBox="0 0 40 30" className="pixel w-full h-full" aria-label="Sample illustration: sealed dispatches">
      <rect width="40" height="30" fill="#F5E6C8" />
      <rect x="0" y="22" width="40" height="8" fill="#C98B4E" />
      <rect x="0" y="22" width="40" height="1" fill="#A86F3A" />
      <rect x="8" y="12" width="16" height="10" fill="#FFF5E1" stroke="#4A1024" strokeWidth="0.6" />
      <path d="M8 12l8 6 8-6" fill="none" stroke="#4A1024" strokeWidth="0.6" />
      <rect x="14" y="16" width="4" height="4" fill="#B5273E" />
      <rect x="20" y="8" width="14" height="14" fill="#FFF5E1" stroke="#4A1024" strokeWidth="0.6" transform="rotate(8 27 15)" />
      <rect x="22" y="11" width="9" height="1" fill="#7A3347" transform="rotate(8 27 15)" />
      <rect x="22" y="14" width="7" height="1" fill="#7A3347" transform="rotate(8 27 15)" />
    </svg>
  );
}

function LogPhoto({ entry }) {
  const src = entry.hasImage ? proofStore.get(entry.id) : null;
  if (entry.sample) return <SampleArt />;
  if (!src) return <div className="w-full h-full grid place-items-center text-xs text-center px-3 bg-parchment">Photo cleared to save space</div>;
  return <img src={src} alt={`Proof for ${entry.title}`} className="w-full h-full object-cover" loading="lazy" />;
}

export function WarLog({ log, onDelete }) {
  const [open, setOpen] = useState(null);
  const [confirm, setConfirm] = useState(false);
  const entry = open && log.find((l) => l.id === open);

  return (
    <section className="panel overflow-hidden" id="war-log">
      <div className="panel-title">Victory Scroll</div>
      <div className="p-3 sm:p-4">
        {log.length === 0 ? (
          <p className="text-center opacity-80 py-4">No sealed victories yet. Turn on Photo Proof for a quest, finish it, and your evidence is kept here.</p>
        ) : (
          <ul className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {log.map((l) => (
              <li key={l.id}>
                <button className="w-full text-left rounded-xl border-[3px] border-maroon bg-cream shadow-[0_3px_0_#4A1024] overflow-hidden hover:brightness-105" onClick={() => { setOpen(l.id); setConfirm(false); }}>
                  <div className="relative aspect-[4/3] border-b-[3px] border-maroon bg-parchment">
                    <LogPhoto entry={l} />
                    <WaxSeal size={38} className="absolute -bottom-1 right-1 -rotate-12" />
                  </div>
                  <div className="p-2">
                    <div className="font-bold text-sm leading-tight line-clamp-2">{l.title}</div>
                    <div className="text-xs opacity-70 mt-1">{fmtWhen(l.t)}</div>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {entry && (
        <Modal title="VERIFIED VICTORY" onClose={() => setOpen(null)}>
          <div className="space-y-3">
            <div className="relative rounded-2xl border-[3px] border-maroon bg-parchment p-2">
              <div className="aspect-[4/3] rounded-xl overflow-hidden"><LogPhoto entry={entry} /></div>
              <WaxSeal size={84} className="absolute -bottom-4 -right-2 -rotate-12" />
            </div>
            <h3 className="text-xl font-bold leading-snug pt-2">{entry.title}</h3>
            <p className="text-sm opacity-75">{fmtWhen(entry.t)}{entry.sample ? ' · sample entry' : ''}</p>
            <div className="flex flex-wrap gap-1.5">
              <TierBadge tier={entry.tier} compact />
              <RewardChips xp={entry.xp} gold={entry.gold} />
            </div>
            {confirm ? (
              <div className="flex flex-wrap items-center gap-2 pt-2">
                <span className="font-bold">Remove this record?</span>
                <button className="btn btn-sm btn-coral" onClick={() => { onDelete(entry.id); setOpen(null); }}>Yes, remove</button>
                <button className="btn btn-sm" onClick={() => setConfirm(false)}>Keep it</button>
              </div>
            ) : (
              <button className="btn btn-sm" onClick={() => setConfirm(true)}><Trash2 size={16} strokeWidth={3} /> Strike from the record</button>
            )}
            <p className="text-xs opacity-60">Removing the record keeps the XP and gold you earned.</p>
          </div>
        </Modal>
      )}
    </section>
  );
}
