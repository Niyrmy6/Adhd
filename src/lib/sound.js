// Tiny WebAudio chiptune effects. No audio files needed.
let ctx = null;
let enabled = true;

export const setSoundEnabled = (v) => { enabled = v; };

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, start, dur, type = 'square', vol = 0.05) {
  const c = ac();
  if (!c || !enabled) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.value = freq;
  const t0 = c.currentTime + start;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(c.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

const arp = (notes, step = 0.08, dur = 0.14, type = 'square') =>
  notes.forEach((n, i) => tone(n, i * step, dur, type));

export const sfx = {
  add: () => arp([523, 659], 0.06, 0.1, 'triangle'),
  step: () => arp([587, 784], 0.07, 0.1),
  complete: () => arp([523, 659, 784, 1047], 0.08),
  boss: () => arp([392, 523, 659, 784, 1047, 1319], 0.09, 0.2),
  coin: () => { tone(988, 0, 0.07); tone(1319, 0.07, 0.18); },
  levelUp: () => arp([523, 659, 784, 1047, 784, 1047, 1319], 0.1, 0.22),
  timerDone: () => arp([880, 660, 880, 660, 1047], 0.18, 0.2, 'triangle'),
  click: () => tone(440, 0, 0.05, 'square', 0.03),
  buy: () => { tone(784, 0, 0.08); tone(1047, 0.08, 0.08); tone(1568, 0.16, 0.2); },
  error: () => { tone(200, 0, 0.12, 'sawtooth', 0.04); },
  seal: () => { tone(110, 0, 0.18, 'triangle', 0.09); tone(880, 0.22, 0.12); tone(1175, 0.32, 0.25); },
  lock: () => arp([392, 330, 262, 196], 0.1, 0.18, 'triangle'),
  unlock: () => arp([392, 523, 659, 784, 1047], 0.09, 0.2),
  nudge: () => arp([660, 880], 0.12, 0.15, 'triangle'),
};
