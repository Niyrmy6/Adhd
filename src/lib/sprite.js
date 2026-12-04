// Procedural pixel-art sprites. Everything is built from 1x1 "pixels" in a Map,
// then outlined and merged into horizontal runs for compact SVG output.

const key = (x, y) => `${x},${y}`;
export const OUTLINE = '#2A0C18';

export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const ch = [n >> 16, (n >> 8) & 255, n & 255].map((c) =>
    Math.max(0, Math.min(255, Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt)))
  );
  return '#' + ch.map((v) => v.toString(16).padStart(2, '0')).join('');
}

export function canvas() {
  const m = new Map();
  return {
    m,
    p: (x, y, c) => m.set(key(x, y), c),
    r: (x, y, w, h, c) => {
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) m.set(key(x + i, y + j), c);
    },
    del: (x, y) => m.delete(key(x, y)),
  };
}

/** Outline + run-length merge -> [{x,y,w,c}] */
export function toRuns(m) {
  const ol = new Set();
  for (const k of m.keys()) {
    const [x, y] = k.split(',').map(Number);
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
      if (!m.has(key(x + dx, y + dy))) ol.add(key(x + dx, y + dy));
    });
  }
  const all = [];
  ol.forEach((k) => {
    const [x, y] = k.split(',').map(Number);
    all.push({ x, y, c: OUTLINE });
  });
  m.forEach((c, k) => {
    const [x, y] = k.split(',').map(Number);
    all.push({ x, y, c });
  });
  all.sort((a, b) => a.y - b.y || a.x - b.x);
  const runs = [];
  for (const px of all) {
    const last = runs[runs.length - 1];
    if (last && last.y === px.y && last.c === px.c && last.x + last.w === px.x) last.w += 1;
    else runs.push({ x: px.x, y: px.y, w: 1, c: px.c });
  }
  return runs;
}

const GOLD = '#F2B934', STEEL = '#CFD8E3', STEELD = '#8794A6', WOOD = '#7A4A26';
const LEATH = '#8A5A33', BRASS = '#D99A2B', WHITE = '#F4EFE6', DARK = '#2A0C18', BELT = '#3A2418';
const RED = '#C0392B';

export const AVATAR_VIEW = '-1 -5 18 26';
export const BUST_VIEW = '2 -5 12 15';

export function buildAvatar(a) {
  const { m, p, r, del } = canvas();
  const coat = a.coat, trim = a.trim, skin = a.skin, hair = a.hair;
  const pants = { tactician: '#34385A', engineer: '#5A4632', guard: '#E9E4D6', scout: '#2B2B38' }[a.cls] || '#34385A';

  // behind the body
  if (a.armor === 'cloak') r(3, 9, 10, 10, shade(coat, -0.45));
  if (a.cls === 'engineer') {
    r(1, 9, 2, 5, BRASS); p(0, 10, STEELD); p(0, 12, STEELD); p(1, 11, shade(BRASS, -0.35));
  }

  // legs + boots
  r(5, 15, 2, 4, pants); r(9, 15, 2, 4, pants);
  r(4, 19, 3, 1, '#2A1A14'); r(9, 19, 3, 1, '#2A1A14');

  // torso, arms, hands
  r(4, 9, 8, 6, coat);
  r(2, 9, 2, 5, coat); r(12, 9, 2, 5, coat);
  r(2, 13, 2, 1, trim); r(12, 13, 2, 1, trim);
  r(2, 14, 2, 1, skin); r(12, 14, 2, 1, skin);
  r(4, 14, 8, 1, shade(coat, -0.25));
  r(7, 9, 2, 4, WHITE); r(6, 10, 1, 3, trim); r(9, 10, 1, 3, trim);
  p(7, 10, RED);
  r(4, 13, 8, 1, BELT); r(7, 13, 2, 1, GOLD);

  // armor variants
  if (a.armor === 'tailcoat') { r(4, 15, 1, 2, coat); r(11, 15, 1, 2, coat); }
  if (a.armor === 'redcoat') {
    r(2, 8, 2, 1, GOLD); r(12, 8, 2, 1, GOLD);
    [[4, 9], [5, 10], [6, 11], [7, 12], [11, 9], [10, 10], [9, 11], [8, 12]].forEach(([x, y]) => p(x, y, WHITE));
  }
  if (a.armor === 'admiral') {
    r(2, 8, 3, 1, GOLD); r(11, 8, 3, 1, GOLD); r(2, 12, 2, 2, trim); r(12, 12, 2, 2, trim);
    [[6, 10], [6, 12], [9, 10], [9, 12]].forEach(([x, y]) => p(x, y, GOLD));
  }
  if (a.armor === 'cuirass') {
    r(5, 10, 6, 3, '#E4EBF3'); r(7, 10, 2, 3, shade(STEEL, -0.2)); p(5, 10, '#FFFFFF'); p(10, 12, STEELD);
    r(2, 8, 3, 2, STEEL); r(11, 8, 3, 2, STEEL); p(2, 8, '#FFFFFF');
  }
  if (a.armor === 'cloak') { r(4, 8, 8, 1, shade(coat, -0.45)); r(3, 8, 1, 3, shade(coat, -0.45)); r(12, 8, 1, 3, shade(coat, -0.45)); }

  // head
  r(5, 3, 6, 5, skin); r(7, 8, 2, 1, shade(skin, -0.12));
  p(6, 5, DARK); p(9, 5, DARK);

  // hair by base sprite
  if (a.base === 'gentleman') { r(5, 2, 6, 2, hair); r(4, 3, 1, 2, hair); r(11, 3, 1, 2, hair); }
  if (a.base === 'lady') {
    r(5, 2, 6, 2, hair); r(5, 3, 6, 1, hair); r(4, 3, 1, 7, hair); r(11, 3, 1, 7, hair); r(7, 0, 2, 2, hair);
  }
  if (a.base === 'dandy') {
    r(4, 2, 8, 2, hair); r(3, 3, 1, 3, hair); r(12, 3, 1, 3, hair); r(6, 7, 4, 1, shade(hair, -0.1));
  }

  // class flourishes
  if (a.cls === 'tactician') { p(5, 11, GOLD); p(5, 12, RED); p(10, 5, GOLD); p(10, 6, GOLD); p(9, 6, GOLD); }
  if (a.cls === 'guard') { [[4, 9], [5, 10], [6, 11], [7, 12]].forEach(([x, y]) => p(x, y, WHITE)); p(3, 9, GOLD); p(3, 10, GOLD); }
  if (a.cls === 'scout') { r(5, 6, 6, 2, '#1F1F2E'); r(4, 8, 8, 1, '#3D3D55'); }

  // headgear
  if (a.head === 'tophat') { r(3, 1, 10, 1, '#1D1D2B'); r(5, -3, 6, 4, '#1D1D2B'); r(5, 0, 6, 1, RED); }
  if (a.head === 'pith') { r(3, 2, 10, 1, '#E8D8A8'); r(4, 0, 8, 2, '#F2E4B8'); r(5, -1, 6, 1, '#F2E4B8'); r(4, 1, 8, 1, '#C4A262'); r(7, -2, 2, 1, GOLD); }
  if (a.head === 'goggles') { r(4, 1, 8, 2, LEATH); r(5, 1, 2, 2, BRASS); r(9, 1, 2, 2, BRASS); p(5, 1, '#9FE3F5'); p(9, 1, '#9FE3F5'); r(7, 2, 2, 1, '#5A3A22'); }
  if (a.head === 'bearskin') { r(4, -2, 8, 4, '#2B2B2B'); r(10, -3, 1, 2, RED); p(4, 4, GOLD); p(11, 4, GOLD); r(5, 1, 6, 1, shade('#2B2B2B', 0.15)); }
  if (a.head === 'crown') { r(5, 0, 6, 2, GOLD); p(5, -1, GOLD); p(7, -1, GOLD); p(10, -1, GOLD); p(7, 1, RED); p(9, 1, '#3AA0E0'); }

  // weapon in the right hand
  if (a.weapon === 'sabre') { r(14, 5, 1, 8, STEEL); p(14, 4, '#FFFFFF'); r(13, 13, 3, 1, GOLD); r(14, 14, 1, 2, BELT); }
  if (a.weapon === 'cane') { r(14, 9, 1, 9, WOOD); r(14, 8, 2, 1, GOLD); }
  if (a.weapon === 'musket') { r(14, 1, 1, 9, STEEL); r(14, 10, 1, 7, WOOD); p(14, 0, '#FFFFFF'); }
  if (a.weapon === 'wrench') { r(14, 8, 1, 8, STEEL); r(13, 5, 3, 3, STEEL); del(14, 5); }

  return m;
}

export function buildPet(id) {
  const { m, p, r } = canvas();
  if (id === 'raven') {
    r(2, 3, 6, 4, '#2B2B3D'); r(7, 1, 3, 3, '#2B2B3D'); p(10, 2, '#E0A030'); p(9, 2, '#FFFFFF');
    r(3, 4, 3, 2, '#454560'); r(0, 5, 2, 1, '#2B2B3D'); p(4, 7, '#E0A030'); p(6, 7, '#E0A030');
  }
  if (id === 'owl') {
    r(3, 2, 6, 6, BRASS); p(3, 1, BRASS); p(8, 1, BRASS);
    r(4, 3, 2, 2, '#FFFFFF'); r(7, 3, 2, 2, '#FFFFFF'); p(5, 4, DARK); p(7, 4, DARK);
    p(6, 5, RED); r(2, 4, 1, 3, shade(BRASS, -0.3)); r(9, 4, 1, 3, shade(BRASS, -0.3));
    r(4, 8, 1, 1, STEELD); r(7, 8, 1, 1, STEELD); p(5, 6, shade(BRASS, -0.2)); p(6, 6, shade(BRASS, 0.2));
  }
  if (id === 'bulldog') {
    r(1, 4, 7, 4, '#C89A65'); r(7, 2, 4, 4, '#C89A65'); r(7, 1, 1, 2, WOOD);
    r(10, 4, 2, 2, '#E0B88A'); p(11, 4, DARK); p(9, 3, DARK); r(7, 5, 1, 2, RED);
    r(2, 8, 1, 2, '#C89A65'); r(6, 8, 1, 2, '#C89A65'); p(0, 4, '#C89A65');
  }
  return m;
}
export const PET_VIEW = '-1 0 14 11';
