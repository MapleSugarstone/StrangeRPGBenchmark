import { BAYER, type Sprite } from '../core/fb.ts';
import { RNG } from '../core/rng.ts';
import { type Grid, grid, put, fill, at } from './sprites.ts';

// Tile generators. Each takes a seeded RNG and an animation frame and returns an 8 by 8 grid.
// Ground tiles are a thin dither of color a with marks in color b, so light and shadow have something to act on.

type Gen = (r: RNG, f: number) => Grid;

function all(v: number): Grid { const d = grid(); d.fill(v); return d; }

function each(d: Grid, f: (x: number, y: number) => number | undefined): Grid {
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const v = f(x, y); if (v !== undefined) d[y * 8 + x] = v; }
  return d;
}

/** An ordered dither of one color over the empty cells. Level 16 fills, and drop removes a share of the dots. */
function lat(d: Grid, v: number, lvl: number, r?: RNG, drop = 0): Grid {
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    if (d[y * 8 + x] || BAYER[(y & 3) * 4 + (x & 3)] >= lvl) continue;
    if (r && drop && r.chance(drop)) continue;
    d[y * 8 + x] = v;
  }
  return d;
}

function specks(d: Grid, r: RNG, n: number, v: number): Grid {
  for (let i = 0; i < n; i++) put(d, r.int(8), r.int(8), v);
  return d;
}

function chevron(d: Grid, cx: number, cy: number, dir: number, v: number): void {
  // dir: 0 down, 1 up, 2 left, 3 right
  const pts = dir === 1 ? [[0, 0], [-1, 1], [1, 1]] : dir === 0 ? [[0, 0], [-1, -1], [1, -1]] : dir === 2 ? [[0, 0], [1, -1], [1, 1]] : [[0, 0], [-1, -1], [-1, 1]];
  for (const [dx, dy] of pts) put(d, (cx + dx + 8) % 8, (cy + dy + 8) % 8, v);
}

function wind(dir: number): Gen {
  return (_r, f) => {
    const d = grid();
    const s = (f % 4) * 2;
    if (dir === 1) { chevron(d, 2, (9 - s) % 8, 1, 1); chevron(d, 5, (13 - s) % 8, 1, 2); }
    else if (dir === 0) { chevron(d, 2, (6 + s) % 8, 0, 1); chevron(d, 5, (2 + s) % 8, 0, 2); }
    else if (dir === 2) { chevron(d, (9 - s) % 8, 2, 2, 1); chevron(d, (13 - s) % 8, 5, 2, 2); }
    else { chevron(d, (6 + s) % 8, 2, 3, 1); chevron(d, (2 + s) % 8, 5, 3, 2); }
    return d;
  };
}

export const GENS: Record<string, Gen> = {
  void: () => grid(),
  sky: () => grid(),
  floor: (r) => specks(lat(grid(), 1, 3, r, 0.25), r, 2, 2),
  rough: (r) => { const d = lat(grid(), 1, 4, r, 0.2); specks(d, r, 3, 2); const x = r.int(7), y = r.int(7); put(d, x, y, 1); put(d, x + 1, y, 1); return d; },
  grass: (r) => {
    const d = lat(grid(), 1, 3, r, 0.45);
    const n = r.chance(0.6) ? 1 : 2;
    for (let i = 0; i < n; i++) { const x = 1 + r.int(6), y = 2 + r.int(5); put(d, x, y, 2); put(d, x - 1, y - 1, 2); put(d, x + 1, y - 1, 2); }
    return d;
  },
  path: (r) => { const d = lat(grid(), 1, 7, r, 0.15); specks(d, r, 3, 2); return d; },
  wall: (r) => {
    const d = each(all(1), (x, y) => (y === 3 || y === 7 || (y < 3 && x === 3) || (y > 3 && y < 7 && x === 7) ? 0 : undefined));
    for (let i = 0; i < 2; i++) { const x = r.int(8), y = r.int(8); if (at(d, x, y)) put(d, x, y, 2); }
    return d;
  },
  rock: (r) => {
    const d = all(1);
    for (let i = 0; i < 3; i++) { const x = r.int(7), y = 1 + r.int(6); put(d, x, y, 0); put(d, x + 1, y + (r.chance(0.5) ? 1 : 0), 0); }
    for (let i = 0; i < 3; i++) put(d, r.int(8), r.int(8), 2);
    return d;
  },
  hwall: () => each(all(1), (x, y) => (y === 0 ? 2 : x % 4 === 3 ? 0 : undefined)),
  roof: () => each(grid(), (x, y) => ((x + y) % 4 === 0 ? 2 : (x + y) % 4 === 2 ? 0 : 1)),
  window: (_r, f) => { const d = GENS.hwall(new RNG(1), 0); fill(d, 2, 2, 4, 4, 2); fill(d, 2, 4, 4, 1, 0); if (f % 2) put(d, 3, 3, 1); return d; },
  door: () => { const d = grid(); fill(d, 1, 0, 6, 8, 1); fill(d, 2, 1, 4, 7, 0); fill(d, 2, 7, 4, 1, 2); put(d, 5, 4, 2); return d; },
  plank: (r) => { const d = each(all(1), (_x, y) => (y % 4 === 3 ? 0 : undefined)); put(d, 1 + r.int(2), 1, 2); put(d, 5 + r.int(2), 5, 2); put(d, 3 + r.int(3), 0, 0); put(d, r.int(3), 4, 0); return d; },
  net: () => each(grid(), (x, y) => ((x + y) % 4 === 0 || (x - y + 8) % 4 === 0 ? 1 : (x + y) % 4 === 2 && (x - y + 8) % 4 === 2 ? 2 : undefined)),
  rope: () => each(grid(), (x, y) => (x === 3 + (y % 2) ? (y % 4 < 2 ? 1 : 2) : undefined)),
  ropeh: () => each(grid(), (x, y) => (y === 3 + (x % 2) ? (x % 4 < 2 ? 1 : 2) : undefined)),
  tether: (_r, f) => each(grid(), (x, y) => (x >= 2 && x <= 5 ? ((x + y + f) % 4 < 2 ? 1 : 2) : undefined)),
  cloud: (r) => { const d = lat(grid(), 1, 8, r, 0.1); const x = r.int(5), y = 1 + r.int(6); fill(d, x, y, 3, 1, 2); if (r.chance(0.5)) put(d, x + 1, y - 1, 2); return d; },
  cloudwall: (r) => {
    const d = all(1);
    for (const [x, y] of [[0, 0], [7, 0], [3, 0], [4, 0]]) if (r.chance(0.6)) put(d, x, y, 0);
    for (let x = 1; x < 7; x++) if (r.chance(0.6)) put(d, x, 1, 2);
    for (let i = 0; i < 3; i++) put(d, r.int(8), 3 + r.int(4), 2);
    return d;
  },
  gap: (_r, f) => { const d = grid(); for (const [x, y] of [[1, 1], [5, 3], [2, 5], [6, 7]]) put(d, x, (y + 8 - (f % 4) * 2) % 8, 1); return d; },
  windu: wind(1), windd: wind(0), windl: wind(2), windr: wind(3),
  plate: () => { const d = grid(); fill(d, 1, 1, 6, 6, 1); fill(d, 2, 2, 4, 4, 0); fill(d, 3, 3, 2, 2, 2); return d; },
  plateon: () => { const d = grid(); fill(d, 1, 1, 6, 6, 2); fill(d, 2, 2, 4, 4, 0); fill(d, 3, 3, 2, 2, 1); return d; },
  // A pan carries the Assessors' two-line mark. Its gate opens when every pan of the set weighs the same.
  pan: () => { const d = grid(); fill(d, 1, 1, 6, 6, 1); fill(d, 2, 2, 4, 4, 0); fill(d, 2, 2, 4, 1, 2); fill(d, 2, 4, 4, 1, 2); return d; },
  panon: () => { const d = grid(); fill(d, 1, 1, 6, 6, 2); fill(d, 2, 2, 4, 4, 0); fill(d, 2, 2, 4, 1, 1); fill(d, 2, 4, 4, 1, 1); return d; },
  gate: () => each(grid(), (x, y) => (y === 0 ? 2 : x % 2 === 0 ? 1 : undefined)),
  gateopen: () => { const d = grid(); fill(d, 0, 0, 1, 8, 1); fill(d, 7, 0, 1, 8, 1); put(d, 0, 0, 2); put(d, 7, 0, 2); return d; },
  post: () => { const d = grid(); fill(d, 3, 2, 2, 6, 1); fill(d, 2, 1, 4, 1, 2); return d; },
  well: () => { const d = grid(); fill(d, 1, 2, 6, 5, 1); fill(d, 2, 3, 4, 3, 0); put(d, 3, 4, 2); put(d, 4, 5, 2); fill(d, 0, 0, 1, 3, 1); fill(d, 7, 0, 1, 3, 1); fill(d, 0, 0, 8, 1, 2); return d; },
  seat: () => { const d = grid(); fill(d, 1, 3, 6, 5, 1); fill(d, 0, 5, 8, 3, 1); put(d, 3, 4, 2); put(d, 4, 5, 2); put(d, 2, 6, 2); return d; },
  stone: () => { const d = grid(); fill(d, 2, 2, 4, 5, 1); fill(d, 1, 3, 6, 3, 1); put(d, 2, 3, 2); put(d, 3, 2, 2); return d; },
  chest: () => { const d = grid(); fill(d, 1, 2, 6, 5, 1); fill(d, 1, 4, 6, 1, 0); fill(d, 3, 4, 2, 2, 2); return d; },
  chestopen: () => { const d = grid(); fill(d, 1, 4, 6, 3, 1); fill(d, 2, 4, 4, 1, 0); fill(d, 1, 1, 6, 1, 2); return d; },
  sign: () => { const d = grid(); fill(d, 1, 1, 6, 4, 1); fill(d, 2, 2, 4, 1, 2); fill(d, 2, 3, 3, 1, 0); fill(d, 3, 5, 2, 3, 1); return d; },
  bed: () => { const d = grid(); fill(d, 1, 1, 6, 6, 1); fill(d, 2, 1, 4, 2, 2); fill(d, 2, 4, 4, 1, 0); return d; },
  hammock: () => { const d = grid(); put(d, 0, 2, 2); put(d, 7, 2, 2); for (let x = 0; x < 8; x++) put(d, x, x < 2 || x > 5 ? 3 : 4, 1); for (let x = 1; x < 7; x += 2) put(d, x, 5, 1); return d; },
  pot: (_r, f) => { const d = grid(); fill(d, 1, 4, 6, 3, 1); fill(d, 2, 7, 4, 1, 1); fill(d, 2, 4, 4, 1, 2); put(d, 2 + (f % 2) * 2, 2, 2); put(d, 5 - (f % 2) * 2, 1, 2); return d; },
  table: () => { const d = grid(); fill(d, 0, 2, 8, 2, 1); fill(d, 1, 4, 1, 4, 1); fill(d, 6, 4, 1, 4, 1); put(d, 3, 1, 2); put(d, 4, 1, 2); return d; },
  desk: () => { const d = grid(); fill(d, 0, 2, 8, 5, 1); fill(d, 1, 4, 6, 1, 0); fill(d, 2, 0, 4, 2, 2); fill(d, 3, 5, 2, 1, 2); return d; },
  shelf: (r) => each(grid(), (x, y) => (y % 4 === 3 ? 1 : x === 0 || x === 7 ? 1 : r.chance(0.8) ? ((x + (y > 3 ? 1 : 0)) % 2 === 0 ? 2 : 1) : 0)),
  terminal: (_r, f) => { const d = grid(); fill(d, 1, 0, 6, 6, 1); fill(d, 2, 1, 4, 4, 0); fill(d, 2, 1 + (f % 4), 4, 1, 2); fill(d, 3, 6, 2, 2, 1); return d; },
  machine: (r) => { const d = all(1); fill(d, 1, 1, 6, 6, 0); fill(d, 2, 2, 4, 4, 1); put(d, 3, 3, 2); put(d, 4, 4, 2); if (r.chance(0.5)) put(d, 4, 3, 0); return d; },
  pipe: () => each(grid(), (_x, y) => (y === 2 || y === 5 ? 1 : y === 3 ? 2 : undefined)),
  pipev: () => each(grid(), (x) => (x === 2 || x === 5 ? 1 : x === 3 ? 2 : undefined)),
  crate: () => { const d = all(1); fill(d, 1, 1, 6, 6, 0); for (let i = 1; i < 7; i++) { put(d, i, i, 2); put(d, 7 - i, i, 2); } return d; },
  lamp: (_r, f) => { const d = grid(); fill(d, 3, 3, 2, 5, 1); fill(d, 2, 1, 4, 2, 2); if (f % 2) { put(d, 1, 0, 2); put(d, 6, 0, 2); } else { put(d, 1, 3, 2); put(d, 6, 3, 2); } return d; },
  statue: () => { const d = grid(); fill(d, 3, 0, 2, 2, 1); fill(d, 2, 2, 4, 4, 1); fill(d, 1, 6, 6, 2, 2); return d; },
  bell: () => { const d = grid(); fill(d, 3, 1, 2, 1, 2); fill(d, 2, 2, 4, 3, 1); fill(d, 1, 5, 6, 1, 1); put(d, 3, 6, 2); put(d, 4, 6, 2); return d; },
  cage: () => each(grid(), (x, y) => (y === 0 || y === 7 ? 1 : x === 0 || x === 7 ? 1 : x % 2 === 1 ? 2 : undefined)),
  counter: () => { const d = grid(); fill(d, 0, 2, 8, 2, 2); fill(d, 0, 4, 8, 4, 1); for (let x = 1; x < 8; x += 3) fill(d, x, 5, 1, 3, 0); return d; },
  barrel: () => { const d = grid(); fill(d, 2, 1, 4, 7, 1); fill(d, 1, 2, 6, 5, 1); fill(d, 1, 3, 6, 1, 2); fill(d, 1, 6, 6, 1, 2); return d; },
  oven: (_r, f) => { const d = grid(); fill(d, 1, 1, 6, 7, 1); fill(d, 2, 4, 4, 3, 0); put(d, 3 + (f % 2), 5, 2); put(d, 3, 6, 2); put(d, 4, 6, 2); fill(d, 3, 0, 2, 1, 2); return d; },
  chimney: () => { const d = grid(); fill(d, 2, 2, 4, 6, 1); fill(d, 1, 1, 6, 1, 2); put(d, 3, 4, 0); put(d, 4, 6, 0); return d; },
  streak: (r, f) => { const d = grid(); const x = r.int(8), y = r.int(8); for (let i = 0; i < 3; i++) put(d, x, (y + i + 8 - (f % 4) * 2) % 8, i === 0 ? 2 : 1); return d; },
  tile: (r) => { const d = each(grid(), (x, y) => (x === 0 || y === 0 ? 1 : x === 4 && y === 4 ? 2 : undefined)); if (r.chance(0.3)) { put(d, 2 + r.int(4), 2 + r.int(4), 1); } return d; },
  metal: (r) => { const d = each(grid(), (x, y) => ((x === 0 || x === 7) && (y === 0 || y === 7) ? 2 : undefined)); lat(d, 1, 2, r, 0.2); put(d, 3, 3, 2); put(d, 4, 4, 2); return d; },
  vault: (r) => { const d = grid(); fill(d, 0, 3, 8, 1, 1); fill(d, 0, 7, 8, 1, 1); for (let x = 1; x < 7; x += 2) { if (r.chance(0.8)) put(d, x, 2, 2); if (r.chance(0.8)) put(d, x + 1, 6, 2); } return d; },
  bead: (_r, f) => { const d = grid(); fill(d, 3, 3, 2, 2, 2); const k = f % 4; put(d, 3 - (k % 2), 3 - (k > 1 ? 1 : 0), 1); put(d, 4 + (k % 2), 4 + (k > 1 ? 1 : 0), 1); return d; },
  edge: () => each(grid(), (x, y) => (y === 0 ? 1 : y < 4 && (x + y) % 3 === 0 ? 2 : undefined)),
  flower: (r) => { const d = lat(grid(), 1, 2, r, 0.3); const x = 2 + r.int(4); fill(d, x, 4, 1, 4, 1); put(d, x, 3, 2); put(d, x - 1, 3, 2); put(d, x + 1, 3, 2); put(d, x, 2, 2); return d; },
  rail: () => each(grid(), (x, y) => (y === 3 || y === 4 ? 1 : x % 4 === 1 && (y === 2 || y === 5) ? 2 : undefined)),
  stairs: () => each(grid(), (x, y) => (y % 2 === 0 ? 1 : y % 2 === 1 && x % 3 === 0 ? 2 : undefined)),
  hole: () => { const d = grid(); fill(d, 1, 1, 6, 6, 1); fill(d, 2, 2, 4, 4, 0); put(d, 2, 2, 2); put(d, 5, 5, 2); return d; },
  lender: () => each(grid(), (x, y) => { const dx = x - 3.5, dy = y - 3.5; const q = dx * dx + dy * dy; return q < 14 ? (q > 8 ? 2 : y % 2 ? 1 : 0) : undefined; }),
  kite: () => { const d = grid(); for (let i = 0; i < 4; i++) { fill(d, 3 - i, i, 2 + i * 2 > 8 ? 8 : 2 + i * 2, 1, i % 2 ? 2 : 1); } fill(d, 2, 4, 4, 1, 1); fill(d, 3, 5, 2, 1, 2); put(d, 4, 6, 1); put(d, 5, 7, 1); return d; },
  // The underside of a floor that hangs over nothing.
  under: () => each(grid(), (x, y) => (y < 2 ? 1 : y === 2 ? ((x & 1) ? 1 : undefined) : y === 3 && x % 4 === 1 ? 2 : undefined)),
  // Small things that stand on a floor. They fill out rooms.
  rug: () => each(grid(), (x, y) => (x === 0 || x === 7 || y === 0 || y === 7 ? 2 : (x + y) % 2 ? 1 : undefined)),
  ledger: (_r, f) => { const d = grid(); fill(d, 1, 1, 6, 4, 1); fill(d, 4, 1, 1, 4, 0); for (let y = 2; y < 5; y++) { put(d, 2, y, 2); put(d, 6, y, 2); } put(d, 5, 2 + (f % 3), 0); fill(d, 3, 5, 2, 3, 2); return d; },
  notice: () => { const d = grid(); fill(d, 2, 1, 4, 5, 1); put(d, 3, 2, 2); put(d, 4, 2, 2); put(d, 3, 4, 2); put(d, 2, 6, 1); put(d, 5, 5, 0); return d; },
  weights: () => { const d = grid(); fill(d, 1, 5, 6, 3, 1); fill(d, 2, 3, 4, 2, 1); fill(d, 3, 1, 2, 2, 1); put(d, 3, 1, 2); put(d, 2, 3, 2); put(d, 1, 5, 2); return d; },
  crack: (r) => { const d = GENS.rock(r, 0); let x = 3 + r.int(2); for (let y = 0; y < 8; y++) { put(d, x, y, 0); if (y % 2) x += r.chance(0.5) ? 1 : -1; x = Math.max(1, Math.min(6, x)); } return d; },
  cog: (_r, f) => { const d = grid(); fill(d, 2, 2, 4, 4, 1); fill(d, 3, 3, 2, 2, 0); const k = f % 2; for (const [x, y] of k ? [[1, 1], [6, 1], [1, 6], [6, 6]] : [[3, 0], [4, 7], [0, 4], [7, 3]]) put(d, x, y, 2); return d; },
  laundry: (_r, f) => { const d = grid(); fill(d, 0, 1, 8, 1, 1); fill(d, 1, 2, 2, 3 + (f % 2), 2); fill(d, 5, 2, 2, 4 - (f % 2), 2); return d; },
  sack: () => { const d = grid(); fill(d, 2, 3, 4, 4, 1); fill(d, 1, 4, 6, 3, 1); fill(d, 3, 2, 2, 1, 2); put(d, 3, 5, 2); return d; },
  fence: () => each(grid(), (x, y) => (y === 3 || y === 5 ? 1 : x % 4 === 1 && y > 1 ? 2 : undefined)),
  candle: (_r, f) => { const d = grid(); fill(d, 3, 4, 2, 4, 1); put(d, 3 + (f % 2), 2, 2); put(d, 3, 3, 2); put(d, 4, 3, 2); return d; },
  stool: () => { const d = grid(); fill(d, 2, 3, 4, 2, 1); put(d, 2, 5, 2); put(d, 5, 5, 2); put(d, 2, 6, 2); put(d, 5, 6, 2); return d; },
  anchor: () => { const d = grid(); fill(d, 3, 1, 2, 6, 1); fill(d, 2, 2, 4, 1, 1); put(d, 1, 5, 2); put(d, 6, 5, 2); fill(d, 1, 6, 6, 1, 2); put(d, 3, 0, 2); put(d, 4, 0, 2); return d; },
  urn: () => { const d = grid(); fill(d, 2, 3, 4, 4, 1); fill(d, 3, 1, 2, 2, 1); fill(d, 2, 1, 4, 1, 2); fill(d, 3, 7, 2, 1, 2); put(d, 3, 4, 0); return d; },
  mirror: (_r, f) => { const d = grid(); fill(d, 2, 0, 4, 7, 1); fill(d, 3, 1, 2, 5, 0); put(d, 3, 1 + (f % 4), 2); put(d, 4, 2 + (f % 4), 2); fill(d, 3, 7, 2, 1, 1); return d; },
  bones: (r) => { const d = lat(grid(), 1, 2, r, 0.3); fill(d, 1, 3, 5, 1, 2); put(d, 0, 2, 2); put(d, 0, 4, 2); put(d, 6, 2, 2); put(d, 6, 4, 2); put(d, 3, 6, 2); put(d, 4, 5, 2); return d; },
  clock: (_r, f) => { const d = grid(); fill(d, 2, 0, 4, 8, 1); fill(d, 3, 1, 2, 2, 0); put(d, 3 + (f % 2), 5, 2); put(d, 3 + ((f + 1) % 2), 6, 2); put(d, 3, 1, 2); return d; },
  scale: (_r, f) => { const d = grid(); fill(d, 3, 1, 2, 6, 1); fill(d, 0, 1 + (f % 2), 3, 1, 1); fill(d, 5, 2 - (f % 2), 3, 1, 1); fill(d, 0, 3 + (f % 2), 3, 1, 2); fill(d, 5, 4 - (f % 2), 3, 1, 2); fill(d, 2, 7, 4, 1, 2); return d; },
  drawer: () => { const d = all(1); for (const y of [0, 3, 6]) fill(d, 0, y, 8, 1, 0); for (const y of [1, 4]) { put(d, 3, y + 1, 2); put(d, 4, y + 1, 2); } fill(d, 0, 7, 8, 1, 0); return d; },
  buoy: (_r, f) => { const d = grid(); fill(d, 3, 2 + (f % 2), 2, 4, 1); fill(d, 2, 3 + (f % 2), 4, 2, 1); put(d, 3, 1 + (f % 2), 2); fill(d, 2, 4 + (f % 2), 4, 1, 2); return d; },
  vent: (_r, f) => { const d = grid(); fill(d, 1, 5, 6, 2, 1); for (let x = 2; x < 6; x += 2) put(d, x, 3 - ((f + x) % 3), 2); return d; },
  mural: () => { const d = all(1); fill(d, 0, 1, 8, 1, 2); for (const x of [1, 4, 6]) { put(d, x, 3, 2); fill(d, x, 4, 1, 3, 2); } fill(d, 0, 7, 8, 1, 0); return d; },
  shrine: () => { const d = grid(); fill(d, 1, 6, 6, 2, 1); fill(d, 2, 2, 4, 4, 1); fill(d, 3, 3, 2, 3, 0); put(d, 3, 4, 2); put(d, 4, 4, 2); fill(d, 1, 1, 6, 1, 2); put(d, 3, 0, 2); put(d, 4, 0, 2); return d; },
};

/** Map tile types that animate, with their frame counts. */
export const ANIM: Record<string, number> = {
  windu: 4, windd: 4, windl: 4, windr: 4, gap: 4, pot: 2, terminal: 4, lamp: 2, oven: 2, streak: 4, bead: 4,
  ledger: 3, cog: 2, laundry: 2, candle: 2, mirror: 4, clock: 2, scale: 2, buoy: 2, vent: 3, tether: 4, window: 1,
};

/** Tiles that stand up from the floor. They block light, show a front face, and shade the floor below them. */
export const WALLS = new Set(['rock', 'wall', 'hwall', 'cloudwall', 'machine', 'shelf', 'crack', 'window', 'drawer']);

/** Ground textures. A wall above one leaves a shadow on its top rows. */
export const GROUND = new Set(['floor', 'rough', 'grass', 'path', 'plank', 'cloud', 'tile', 'metal', 'flower', 'bones']);

/** Tiles that give off light and keep their colors in the dark, with the radius and strength of the light. */
export const GLOW: Record<string, [number, number]> = {
  lamp: [4.6, 1.25], oven: [3.2, 1.0], candle: [2.6, 0.9], terminal: [2.4, 0.7], bead: [5.5, 1.3], pot: [1.8, 0.5],
  vault: [1.6, 0.35], shrine: [2.4, 0.7], mirror: [1.6, 0.4],
  // Puzzle parts catch a little light, so a room can be read in the dark.
  plate: [1.5, 0.55], plateon: [1.5, 0.55], gate: [1.5, 0.5], gateopen: [1.5, 0.5], pan: [1.5, 0.55], panon: [1.8, 0.7],
};

const cache = new Map<string, Sprite>();

/**
 * A generated tile. The variant seeds its texture so neighbors differ, and the frame picks the animation step.
 * nb says what stands around it: for a wall, 1 means a wall above and 2 a wall below. For ground, 1 means a wall above.
 */
export function tileSprite(gen: string, a: number, b: number, variant = 0, frame = 0, nb = 0): Sprite {
  const n = ANIM[gen] ?? 1;
  const f = frame % n;
  const key = gen + '|' + a + '|' + b + '|' + variant + '|' + f + '|' + nb;
  const hit = cache.get(key);
  if (hit) return hit;
  const g = GENS[gen] ?? GENS.floor;
  const d = g(new RNG(variant * 977 + gen.length * 131 + gen.charCodeAt(0)), f);
  if (WALLS.has(gen)) {
    // No wall above: a rim of color b. No wall below: the front face thins out toward the floor.
    if (!(nb & 1) && gen !== 'window') for (let x = 0; x < 8; x++) if (d[x]) d[x] = 2;
    if (!(nb & 2)) {
      for (let x = 0; x < 8; x++) {
        if ((x + 1) % 4 === 0) d[40 + x] = 0;
        if ((x & 1) === 0) d[48 + x] = 0;
        if (x % 4 !== 1) d[56 + x] = 0;
      }
    }
  } else if (GROUND.has(gen) && (nb & 1)) {
    for (let x = 0; x < 8; x++) { d[x] = 0; if (x & 1) d[8 + x] = 0; }
  }
  const s: Sprite = { d, a, b };
  cache.set(key, s);
  return s;
}
