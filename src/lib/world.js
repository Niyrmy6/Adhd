// Pixel-art builders for the Kingdom map. Every builder returns a pixel Map
// (see sprite.js) with its origin at the sprite's top-left; toRuns() adds the outline.
import { canvas, shade } from './sprite';

export const WORLD_W = 192;
export const WORLD_H = 128;

const GOLD = '#F2B934';
const CREAM = '#FFF5E1';
const WIN = '#FFE08A';
const DOOR = '#5A3A22';
const STONE = '#CFC8BC';
const STONE_D = '#ADA597';
const TIMBER = '#C98B4E';
const TIMBER_D = '#A86F3A';
const SLATE = '#5B6B8C';

/* ---------- Generic camp building, 4 evolution stages ---------- */
export function buildBuilding({ w, h, stage, roof, accent }) {
  const { m, p, r } = canvas();
  if (stage === 0) {
    // striped canvas tent
    for (let y = 0; y < h; y++) {
      const half = Math.max(1, Math.round(((y + 1) / h) * (w / 2)));
      for (let x = Math.floor(w / 2) - half; x < Math.ceil(w / 2) + half; x++) {
        p(x, y, Math.floor(x / 3) % 2 ? CREAM : accent);
      }
    }
    const dw = Math.max(3, Math.floor(w / 5));
    for (let y = Math.floor(h * 0.45); y < h; y++) {
      const half = Math.round(((y - h * 0.45) / (h * 0.55)) * (dw / 2)) + 1;
      for (let x = Math.floor(w / 2) - half; x < Math.ceil(w / 2) + half; x++) p(x, y, DOOR);
    }
    r(Math.floor(w / 2), -4, 1, 4, TIMBER_D);
    r(Math.floor(w / 2) + 1, -4, 3, 2, accent);
    return m;
  }

  const rh = Math.round(h * 0.42);
  const wall = stage === 1 ? TIMBER : STONE;
  const wallD = stage === 1 ? TIMBER_D : STONE_D;
  const roofC = stage === 1 ? roof : SLATE;
  // walls
  r(1, rh, w - 2, h - rh, wall);
  if (stage === 1) {
    for (let y = rh + 2; y < h; y += 3) r(1, y, w - 2, 1, wallD);
    r(1, rh, 1, h - rh, DOOR); r(w - 2, rh, 1, h - rh, DOOR);
  } else {
    for (let y = rh + 1; y < h; y += 2) {
      for (let x = 1 + ((y / 2) % 2 ? 0 : 2); x < w - 1; x += 4) p(x, y, wallD);
    }
  }
  // roof: pitched triangle over the walls
  for (let y = 0; y < rh; y++) {
    const half = Math.round(((y + 1) / rh) * (w / 2));
    for (let x = Math.floor(w / 2) - half; x < Math.ceil(w / 2) + half; x++) {
      p(x, y, (x + y) % 4 === 0 ? shade(roofC, -0.15) : roofC);
    }
  }
  if (stage >= 3) r(0, rh - 1, w, 1, GOLD);
  // door + windows
  const dw = Math.max(3, Math.floor(w / 6));
  const dx = Math.floor(w / 2 - dw / 2);
  r(dx, h - 5, dw, 5, DOOR);
  p(dx + dw - 2, h - 3, GOLD);
  const wy = rh + 2;
  [Math.floor(w * 0.2), Math.floor(w * 0.72)].forEach((wx) => {
    r(wx, wy, 3, 3, WIN);
    p(wx + 1, wy + 1, shade(WIN, -0.25));
  });
  // flag (stone+) and banners (citadel)
  if (stage >= 2) {
    r(Math.floor(w / 2), -6, 1, 6, '#3A2418');
    r(Math.floor(w / 2) + 1, -6, 4, 3, accent);
  }
  if (stage >= 3) {
    r(2, rh + 1, 2, 5, accent); p(2, rh + 6, accent);
    r(w - 4, rh + 1, 2, 5, accent); p(w - 3, rh + 6, accent);
    p(Math.floor(w / 2), -7, GOLD);
  }
  return m;
}

/* ---------- Watchtower ---------- */
export function buildTower({ stage, accent }) {
  const { m, p, r } = canvas();
  const w = 14;
  const h = 36;
  if (stage === 0) {
    // wooden lookout on stilts
    r(2, 4, 10, 7, TIMBER); r(2, 6, 10, 1, TIMBER_D);
    r(1, 0, 12, 4, accent); r(3, 7, 3, 2, WIN);
    r(3, 11, 1, h - 11, TIMBER_D); r(10, 11, 1, h - 11, TIMBER_D);
    for (let y = 14; y < h - 2; y += 6) { r(4, y, 6, 1, TIMBER_D); }
    return m;
  }
  const wall = stage === 1 ? TIMBER : STONE;
  const wallD = stage === 1 ? TIMBER_D : STONE_D;
  r(2, 8, w - 4, h - 8, wall);
  for (let y = 10; y < h; y += 3) {
    for (let x = 2 + (y % 2); x < w - 2; x += 4) p(x, y, wallD);
  }
  if (stage === 1) {
    for (let y = 0; y < 8; y++) {
      const half = Math.round(((y + 1) / 8) * (w / 2));
      for (let x = Math.floor(w / 2) - half; x < Math.ceil(w / 2) + half; x++) p(x, y, accent);
    }
  } else {
    r(1, 4, w - 2, 4, wall);
    for (let x = 1; x < w - 1; x += 3) r(x, 2, 2, 2, wall);
    r(Math.floor(w / 2), -6, 1, 8, '#3A2418');
    r(Math.floor(w / 2) + 1, -6, 4, 3, accent);
    if (stage >= 3) { r(1, 7, w - 2, 1, GOLD); p(Math.floor(w / 2), -7, GOLD); }
  }
  r(5, 12, 4, 4, WIN); p(6, 13, '#FFF7D1');
  r(5, h - 6, 4, 6, DOOR);
  return m;
}

/* ---------- Siege gate: closed (lockdown) or open ---------- */
export function buildGate({ stage, closed, accent }) {
  const { m, p, r } = canvas();
  const w = 30;
  const h = 22;
  const wall = stage <= 1 ? TIMBER : STONE;
  const wallD = stage <= 1 ? TIMBER_D : STONE_D;
  if (stage <= 1) {
    // wooden palisade with pointed stakes
    for (let x = 0; x < w; x += 2) {
      r(x, 4, 2, h - 4, x % 4 ? wall : wallD);
      p(x, 3, wall); p(x + 1, 3, wall); p(x, 2, wallD);
    }
  } else {
    r(0, 0, 7, h, wall); r(w - 7, 0, 7, h, wall); r(7, 5, w - 14, h - 5, wall);
    for (let x = 0; x < 7; x += 3) { r(x, -2, 2, 2, wall); r(w - 7 + x, -2, 2, 2, wall); }
    for (let y = 3; y < h; y += 3) { p(2, y, wallD); p(w - 3, y, wallD); p(10 + (y % 6), y, wallD); }
    if (stage >= 3) { r(0, 1, 7, 1, GOLD); r(w - 7, 1, 7, 1, GOLD); r(2, 4, 2, 5, accent); r(w - 4, 4, 2, 5, accent); }
  }
  // archway
  const ax = 10;
  const aw = 10;
  r(ax, 10, aw, h - 10, '#2A1A14');
  r(ax + 1, 9, aw - 2, 1, '#2A1A14');
  if (closed) {
    for (let x = ax; x < ax + aw; x += 2) r(x, 9, 1, h - 9, '#8794A6');
    for (let y = 11; y < h; y += 3) r(ax, y, aw, 1, '#8794A6');
    // padlock
    r(ax + 3, 13, 4, 4, GOLD); p(ax + 4, 12, GOLD); p(ax + 5, 12, GOLD); p(ax + 3, 11, GOLD); p(ax + 6, 11, GOLD);
    p(ax + 4, 11, GOLD); p(ax + 5, 11, GOLD); p(ax + 4, 15, '#4A1024');
  } else {
    for (let x = ax; x < ax + aw; x += 2) r(x, 9, 1, 2, '#8794A6');
    r(ax + 2, h - 1, aw - 4, 1, '#E2C28A');
  }
  return m;
}

/* ---------- Small sprites ---------- */
export function buildSoldier(coat = '#C0392B') {
  const { m, p, r } = canvas();
  r(1, 0, 3, 2, '#1D1D2B'); p(2, -1, GOLD);
  r(1, 2, 3, 2, '#F2BE96');
  r(0, 4, 5, 3, coat); p(2, 4, '#F4EFE6'); p(2, 5, '#F4EFE6');
  r(1, 7, 1, 2, '#E9E4D6'); r(3, 7, 1, 2, '#E9E4D6');
  r(5, -1, 1, 8, '#8794A6');
  return m;
}

export function buildTorch() {
  const { m, r } = canvas();
  r(1, 3, 1, 6, '#7A4A26');
  r(0, 2, 3, 1, '#3A2418');
  return m;
}

/* ---------- Territories ---------- */
export function buildShip() {
  const { m, p, r } = canvas();
  for (let x = 0; x < 18; x++) {
    const d = x < 2 || x > 15 ? 1 : 0;
    r(x, 12 + d, 1, 4 - d, x % 3 ? '#7A4A26' : '#5A3A22');
  }
  r(1, 12, 16, 1, GOLD);
  r(8, 0, 1, 12, '#3A2418');
  r(3, 2, 5, 8, CREAM); r(9, 3, 5, 7, CREAM); r(3, 5, 5, 1, '#E3D3B5'); r(9, 6, 5, 1, '#E3D3B5');
  r(9, -2, 3, 2, '#EE4D63');
  p(5, 13, '#FFE08A'); p(11, 13, '#FFE08A');
  return m;
}

export function buildLighthouse() {
  const { m, r } = canvas();
  for (let y = 6; y < 26; y++) {
    const inset = Math.floor((26 - y) / 8);
    r(inset, y, 8 - inset * 2, 1, Math.floor((y - 6) / 4) % 2 ? '#EE4D63' : CREAM);
  }
  r(1, 3, 6, 3, '#FFE08A'); r(0, 2, 8, 1, '#3A3A4A'); r(2, 0, 4, 2, '#3A3A4A');
  return m;
}

export function buildClockTower() {
  const { m, p, r } = canvas();
  r(1, 8, 12, 26, STONE);
  for (let y = 10; y < 34; y += 3) for (let x = 1 + (y % 2) * 2; x < 13; x += 4) p(x, y, STONE_D);
  for (let y = 0; y < 8; y++) {
    const half = Math.round(((y + 1) / 8) * 7);
    r(7 - half, y, half * 2, 1, SLATE);
  }
  r(3, 11, 8, 8, CREAM); r(4, 10, 6, 1, CREAM); r(4, 19, 6, 1, CREAM);
  r(7, 12, 1, 4, '#2A0C18'); r(7, 15, 3, 1, '#2A0C18');
  r(5, 28, 4, 6, DOOR); p(7, -1, GOLD);
  return m;
}

export function buildTownhouse(color) {
  const { m, p, r } = canvas();
  r(0, 5, 12, 13, color);
  r(0, 2, 12, 3, '#5B3A3A'); r(2, 0, 2, 2, '#5B3A3A'); r(8, 0, 2, 2, '#5B3A3A');
  [[2, 8], [7, 8]].forEach(([x, y]) => { r(x, y, 3, 3, WIN); p(x + 1, y + 1, shade(WIN, -0.3)); });
  r(5, 13, 3, 5, DOOR);
  return m;
}

export function buildPalace() {
  const { m, p, r } = canvas();
  r(0, 12, 44, 16, CREAM);
  for (let x = 2; x < 44; x += 5) r(x, 14, 2, 10, '#E8D8B8');
  r(14, 6, 16, 6, CREAM);
  for (let y = 0; y < 8; y++) {
    const half = Math.round(Math.sqrt(Math.max(0, 64 - (8 - y) * (8 - y))));
    r(22 - half, y - 2, half * 2, 1, GOLD);
  }
  r(21, -5, 2, 3, GOLD); r(21, -9, 1, 4, '#3A2418'); r(22, -9, 5, 3, '#EE4D63');
  r(0, 11, 44, 1, GOLD);
  [[4, 16], [11, 16], [30, 16], [37, 16]].forEach(([x, y]) => r(x, y, 3, 5, WIN));
  r(19, 20, 6, 8, DOOR); p(22, 23, GOLD);
  r(-3, 6, 3, 22, CREAM); r(44, 6, 3, 22, CREAM);
  r(-3, 3, 3, 3, '#EE4D63'); r(44, 3, 3, 3, '#EE4D63');
  return m;
}
