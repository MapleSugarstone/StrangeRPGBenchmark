import type { Sprite } from '../core/fb.ts';
import { RNG, hash } from '../core/rng.ts';

// Every sprite in the game is generated here from a short spec and a seed. Cells are 0 black, 1 color a, 2 color b.

export type Grid = Uint8Array;

export const grid = (): Grid => new Uint8Array(64);
export const at = (d: Grid, x: number, y: number): number => (x < 0 || y < 0 || x > 7 || y > 7 ? 0 : d[y * 8 + x]);
export const put = (d: Grid, x: number, y: number, v: number): void => { if (x >= 0 && y >= 0 && x < 8 && y < 8) d[y * 8 + x] = v; };
export function fill(d: Grid, x: number, y: number, w: number, h: number, v: number): void {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) put(d, i, j, v);
}
function mirror(d: Grid): Grid {
  for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) { const t = d[y * 8 + x]; d[y * 8 + x] = d[y * 8 + 7 - x]; d[y * 8 + 7 - x] = t; }
  return d;
}

/**
 * Builds a mirrored silhouette from eight row tokens. A token is "oi" or "oib": the row is filled from i to o pixels out
 * from the center line on both sides, in color a, or in color b with the suffix. The fx string adds seeded detail.
 */
export function shape(spec: string, r: RNG, fx = '', shut = false): Grid {
  const d = grid();
  const toks = spec.trim().split(/\s+/);
  const ops = fx ? fx.trim().split(/\s+/) : [];
  let jit = 0;
  for (const op of ops) if (op.startsWith('j.')) jit = parseFloat(op.slice(1));
  for (let y = 0; y < 8; y++) {
    const t = toks[y] ?? '00';
    let o = +t[0];
    const i = +t[1];
    const c = t[2] === 'b' ? 2 : 1;
    if (jit && o > 0 && r.chance(jit)) o = Math.max(i + 1, Math.min(4, o + (r.chance(0.5) ? 1 : -1)));
    for (let k = i; k < o; k++) { d[y * 8 + 3 - k] = c; d[y * 8 + 4 + k] = c; }
  }
  applyFx(d, shut ? ops.filter((op) => op[0] !== 'e') : ops, r);
  return d;
}

function isEdge(d: Grid, x: number, y: number): boolean {
  return !at(d, x - 1, y) || !at(d, x + 1, y) || !at(d, x, y - 1) || !at(d, x, y + 1);
}

/** Applies detail operations to a grid. Random operations stay mirrored. */
export function applyFx(d: Grid, ops: string[], r: RNG): void {
  for (const op of ops) {
    const n = parseInt(op.slice(1), 10);
    if (op === 'rim') {
      const e: number[] = [];
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (at(d, x, y) && isEdge(d, x, y)) e.push(y * 8 + x);
      for (const k of e) d[k] = 2;
    } else if (op === 'core') {
      for (const [x, y] of [[3, 3], [4, 3], [3, 4], [4, 4]]) if (at(d, x, y)) put(d, x, y, 2);
    } else if (op === 'alt') {
      for (let y = 1; y < 8; y += 2) for (let x = 0; x < 8; x++) if (at(d, x, y)) put(d, x, y, 2);
    } else if (op[0] === 'e' || op[0] === 'E') {
      const [row, k] = op.slice(1).split(':').map(Number);
      const v = op[0] === 'E' ? 2 : 0;
      put(d, 3 - k, row, v); put(d, 4 + k, row, v);
    } else if (op[0] === 's' && op[1] !== 'p') {
      for (let x = 0; x < 8; x++) if (at(d, x, n)) put(d, x, n, 2);
    } else if (op[0] === 'a' && op !== 'alt') {
      for (let x = 0; x < 8; x++) if (at(d, x, n)) put(d, x, n, 1);
    } else if (op[0] === 'c' && op !== 'core') {
      for (let y = 0; y < 8; y++) { if (at(d, 3 - n, y)) put(d, 3 - n, y, 2); if (at(d, 4 + n, y)) put(d, 4 + n, y, 2); }
    } else if (op.startsWith('sp.') || op.startsWith('ho.')) {
      const p = parseFloat(op.slice(2));
      const v = op.startsWith('sp') ? 2 : 0;
      for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) {
        if (at(d, x, y) && (v === 2 || !isEdge(d, x, y)) && r.chance(p)) { put(d, x, y, v); if (at(d, 7 - x, y)) put(d, 7 - x, y, v); }
      }
    } else if (op[0] === '+') {
      const [x, y, v] = op.slice(1).split(',').map(Number);
      put(d, x, y, v);
    } else if (op === 'flipv') {
      for (let y = 0; y < 4; y++) for (let x = 0; x < 8; x++) { const t = d[y * 8 + x]; d[y * 8 + x] = d[(7 - y) * 8 + x]; d[(7 - y) * 8 + x] = t; }
    }
  }
}

export interface PersonOpt {
  /** 0 or false bald, 1 or true full, 2 parted, 3 a tuft, 4 long. */
  hair?: number | boolean;
  /** 1 cap, 2 wide brim, 3 tall, 4 hood. */
  hat?: number;
  /** 0 two eyes, 1 a slot, 2 shut, 3 one eye. */
  eyes?: number;
  wide?: boolean;
  thin?: boolean;
  robe?: boolean;
  child?: boolean;
  belt?: boolean;
  mark?: boolean;
  coil?: boolean;
  scarf?: boolean;
  /** 1 staff, 2 hook, 3 ladle, 4 paper. */
  tool?: number;
  /** A hand one finger wider than anyone else's. */
  hand?: boolean;
}

/**
 * A small figure: a wide head with eyes in color a, a body in color b, and legs.
 * dir is 0 down, 1 up, 2 left, 3 right. frame is 0 standing, 1 and 2 walking, 3 eyes shut.
 */
export function person(o: PersonOpt, dir = 0, frame = 0): Grid {
  const d = grid();
  const step = frame === 1 || frame === 2 ? frame : 0;
  const hair = o.hair === true ? 1 : o.hair || 0;
  const hy = (o.child ? 2 : 0) + (o.hat === 3 ? 1 : 0);
  const covered = hair === 1 || hair === 2 || hair === 4 || !!o.hat;
  fill(d, 1, hy, 6, 1, covered ? 2 : 1);
  fill(d, 1, hy + 1, 6, 1, 1);
  fill(d, 2, hy + 2, 4, 1, 1);
  if (hair === 2 && dir !== 1 && !o.hat) fill(d, 3, hy, 2, 1, 1);
  if (hair === 3 && !o.hat) fill(d, 3, hy, 2, 1, 2);
  const back = hair === 1 || hair === 2 || hair === 4 || o.hat === 4;
  const long = hair === 4 || o.hat === 4;
  if (dir === 1) {
    if (back) { fill(d, 1, hy + 1, 6, 1, 2); if (long) fill(d, 2, hy + 2, 4, 1, 2); }
  } else {
    const eyes = o.eyes ?? 0;
    if (frame !== 3 && eyes !== 2) {
      if (eyes === 1) fill(d, 2, hy + 1, 4, 1, 0);
      else if (eyes === 3) fill(d, dir === 2 ? 2 : dir === 3 ? 4 : 3, hy + 1, 2, 1, 0);
      else if (dir === 0) { put(d, 2, hy + 1, 0); put(d, 5, hy + 1, 0); }
      else if (dir === 2) { put(d, 2, hy + 1, 0); put(d, 4, hy + 1, 0); }
      else { put(d, 3, hy + 1, 0); put(d, 5, hy + 1, 0); }
    }
    if (back && dir === 2) put(d, 6, hy + 1, 2);
    if (back && dir === 3) put(d, 1, hy + 1, 2);
    if (long && dir === 0) { put(d, 1, hy + 1, 2); put(d, 6, hy + 1, 2); }
  }
  if (o.hat === 1 && dir >= 2) put(d, dir === 2 ? 0 : 7, hy, 2);
  if (o.hat === 2) fill(d, 0, hy, 8, 1, 2);
  if (o.hat === 3) fill(d, 2, hy - 1, 4, 1, 2);

  const by = hy + 3;
  const tb = o.child ? 6 : 5;
  const w = o.wide ? 6 : o.thin ? 2 : 4;
  const x = 4 - w / 2;
  for (let y = by; y <= tb; y++) fill(d, x, y, w, 1, 2);
  const ay = Math.min(tb, by + 1);
  put(d, x - 1, ay, 2); put(d, x + w, ay, 2);
  if (o.robe) {
    for (let y = tb + 1; y <= 7; y++) fill(d, x, y, w, 1, 2);
    put(d, x - 1, 7, 2); put(d, x + w, 7, 2);
    if (step) put(d, step === 1 ? x - 1 : x + w, 7, 0);
  } else {
    const lx = x, rx = x + w - 1;
    for (let y = tb + 1; y <= 7; y++) {
      if (dir >= 2 && step === 2) { put(d, 3, y, 1); put(d, 4, y, 1); } else { put(d, lx, y, 1); put(d, rx, y, 1); }
    }
    if (dir < 2 && step === 1) put(d, lx, 7, 0);
    if (dir < 2 && step === 2) put(d, rx, 7, 0);
  }
  if (o.belt) for (let i = x; i < x + w; i++) put(d, i, tb, i & 1 ? 1 : 2);
  if (o.mark) { put(d, 3, by, 1); put(d, 4, by, 1); }
  if (o.coil) { put(d, x, by, 1); put(d, x + 1, Math.min(tb, by + 1), 1); put(d, x + 2, Math.min(tb, by + 2), 1); }
  if (o.scarf) { const sx = dir === 3 ? x - 1 : x + w; put(d, sx, by, 1); put(d, sx + (dir === 3 ? -1 : 1), by + (step ? 0 : 1), 1); }
  if (o.tool === 1) fill(d, 7, Math.max(0, by - 1), 1, 8, 1);
  if (o.tool === 2) { fill(d, 0, by, 1, 8, 1); put(d, 0, by - 1, 2); }
  if (o.tool === 3) { fill(d, 7, by, 1, 3, 1); put(d, 7, by - 1, 2); put(d, 6, by - 1, 2); }
  if (o.tool === 4) fill(d, 3, ay, 2, 1, 1);
  if (o.hand) { const hx = dir === 3 ? x + w + 1 : x - 2; put(d, hx, ay, 1); put(d, hx, ay - 1, 1); }
  return d;
}

/** A cat. It sits to face the viewer and walks in profile. */
function cat(_r: RNG, dir: number, frame: number): Grid {
  const d = grid();
  const step = frame === 1 || frame === 2 ? frame : 0;
  if (dir < 2) {
    put(d, 1, 0, 1); put(d, 6, 0, 1);
    fill(d, 1, 1, 2, 1, 1); fill(d, 5, 1, 2, 1, 1);
    fill(d, 1, 2, 6, 2, 1);
    fill(d, 2, 4, 4, 3, 1);
    if (dir === 0) { if (frame !== 3) { put(d, 2, 3, 0); put(d, 5, 3, 0); } put(d, 3, 4, 2); put(d, 4, 4, 2); }
    put(d, 2, 7, 1); put(d, 5, 7, 1);
    put(d, 6, 6, 2); put(d, 7, 5 - (step ? 1 : 0), 2);
    return d;
  }
  put(d, 0, 1, 1); put(d, 2, 1, 1);
  fill(d, 0, 2, 3, 2, 1);
  if (frame !== 3) put(d, 1, 2, 0);
  fill(d, 1, 4, 6, 3, 1);
  put(d, 7, 4, 2); put(d, 7, 3, 2); put(d, 7, 2 - (step === 1 ? 1 : 0), 2);
  if (step === 2) { put(d, 2, 7, 1); put(d, 5, 7, 1); } else { put(d, 1, 7, 1); put(d, 3, 7, 1); put(d, 4, 7, 1); put(d, 6, 7, 1); }
  return dir === 3 ? mirror(d) : d;
}

/** A balance on a post. The beam rocks as it moves. */
function balance(_r: RNG, _dir: number, frame: number): Grid {
  const d = grid();
  const tilt = frame === 1 ? 1 : frame === 2 ? -1 : 0;
  fill(d, 3, 0, 2, 1, 2);
  fill(d, 1, 1, 6, 1, 1);
  const ly = tilt > 0 ? 2 : tilt < 0 ? 0 : 1, ry = tilt < 0 ? 2 : tilt > 0 ? 0 : 1;
  put(d, 0, ly, 1); put(d, 7, ry, 1);
  for (let y = ly + 1; y < ly + 3; y++) put(d, 0, y, 1);
  for (let y = ry + 1; y < ry + 3; y++) put(d, 7, y, 1);
  fill(d, 0, ly + 3, 2, 1, 2); fill(d, 6, ry + 3, 2, 1, 2);
  fill(d, 3, 2, 2, 4, 1);
  if (frame !== 3) put(d, 3, 3, 2);
  fill(d, 2, 6, 4, 1, 1);
  fill(d, 1, 7, 6, 1, 2);
  return d;
}

/** Light things are outlines: keeps only cells that touch black or the border. */
export function hollow(d: Grid): Grid {
  const o = grid();
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (at(d, x, y) && isEdge(d, x, y)) o[y * 8 + x] = d[y * 8 + x];
  return o;
}

/** Weightless things are dotted: the outline with every other cell removed. */
export function dotted(d: Grid): Grid {
  const o = hollow(d);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if ((x + y) % 2 === 1) o[y * 8 + x] = 0;
  return o;
}

/** The lowest filled row spreads by one pixel on each side, as if the thing presses into the floor. */
function spread(o: Grid): Grid {
  let low = 7;
  while (low > 0 && !o.subarray(low * 8, low * 8 + 8).some((v) => v)) low--;
  const row = o.slice(low * 8, low * 8 + 8);
  for (let x = 0; x < 8; x++) {
    if (row[x]) continue;
    const n = (x > 0 ? row[x - 1] : 0) || (x < 7 ? row[x + 1] : 0);
    if (n) o[low * 8 + x] = n;
  }
  return o;
}

/** Heavy things are filled in: every enclosed black cell takes color a, and the bottom row spreads. */
export function solid(d: Grid): Grid {
  const o = Uint8Array.from(d);
  const seen = new Uint8Array(64);
  const q: number[] = [];
  for (let i = 0; i < 8; i++) for (const k of [i, 56 + i, i * 8, i * 8 + 7]) if (!o[k] && !seen[k]) { seen[k] = 1; q.push(k); }
  while (q.length) {
    const k = q.pop() as number;
    const x = k % 8, y = (k - x) / 8;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx > 7 || ny > 7) continue;
      const nk = ny * 8 + nx;
      if (!o[nk] && !seen[nk]) { seen[nk] = 1; q.push(nk); }
    }
  }
  for (let k = 0; k < 64; k++) if (!o[k] && !seen[k]) o[k] = 1;
  return spread(o);
}

export type Spec =
  | { k: 's'; s: string; fx?: string; a: number; b: number; seed?: number }
  | { k: 'p'; o: PersonOpt; a: number; b: number }
  | { k: 'f'; f: (r: RNG, dir: number, frame: number) => Grid; a: number; b: number; dirs?: boolean };

/** Shape spec shorthand. */
export const S = (s: string, a: number, b: number, fx = ''): Spec => ({ k: 's', s, fx, a, b });
/** Person spec shorthand. */
export const P = (a: number, b: number, o: PersonOpt = {}): Spec => ({ k: 'p', o, a, b });
/** The cat. */
export const CAT = (a: number, b: number): Spec => ({ k: 'f', f: cat, a, b, dirs: true });
/** The balance. */
export const BALANCE = (a: number, b: number): Spec => ({ k: 'f', f: balance, a, b, dirs: true });

const SPECS: Record<string, Spec> = {};
const cache = new Map<string, Sprite>();

export function registerSprites(specs: Record<string, Spec>): void {
  for (const id of Object.keys(specs)) SPECS[id] = specs[id];
}

export function hasSprite(id: string): boolean { return id in SPECS; }

function specOf(id: string): Spec | undefined {
  const base = id.split('#')[0];
  let spec = SPECS[base];
  if (!spec && base.startsWith('folk:')) spec = townsfolk(parseInt(base.slice(5), 10) * 7919 + 13);
  return spec;
}

/** True when the sprite draws its own four facings and walk frames. Other shapes are mirrored to face left. */
export function isPerson(id: string): boolean {
  const s = specOf(id);
  return !!s && (s.k === 'p' || (s.k === 'f' && !!s.dirs));
}
export function spriteIds(): string[] { return Object.keys(SPECS); }

/** A townsperson generated from a seed: hat, hair, build, and two colors. */
export function townsfolk(seed: number): Spec {
  const r = new RNG(seed);
  const skins = [20, 1, 2, 22, 23, 18, 6];
  const cloth = [4, 6, 8, 10, 12, 14, 16, 18, 21, 9, 13, 19, 11, 7, 5, 15, 17];
  const a = r.pick(skins);
  let b = r.pick(cloth);
  if (b === a) b = 21;
  const hat = r.chance(0.3) ? 1 + r.int(2) : 0;
  return P(a, b, { hat, hair: hat ? 1 : r.int(5), wide: r.chance(0.18), thin: r.chance(0.15), robe: r.chance(0.3), tool: r.chance(0.1) ? 1 : 0 });
}

/** Density variant from weight: 0 dotted, 1 to 3 outline, 4 to 11 normal, 12 and up solid. */
export function densityOf(wt: number): 'd' | 'h' | 'n' | 's' {
  return wt <= 0 ? 'd' : wt <= 3 ? 'h' : wt <= 11 ? 'n' : 's';
}

/**
 * Returns a generated sprite. variant: n normal, h outline, d dotted, s solid. dir and the walk frames matter for
 * figures only. Frame 3 shuts the eyes. An id of the form "folk:N" makes townsperson N, and a suffix after "#"
 * reseeds a shape so individuals differ.
 */
export function sprite(id: string, variant: 'n' | 'h' | 'd' | 's' = 'n', dir = 0, frame = 0): Sprite {
  let spec = specOf(id);
  if (!spec) spec = S('00 20 31 31 31 31 20 00', 4, 8, 'rim');
  const figure = spec.k === 'p' || (spec.k === 'f' && !!spec.dirs);
  if (!figure) { dir = 0; if (frame !== 3) frame = 0; }
  const key = id + '|' + variant + '|' + dir + '|' + frame;
  const hit = cache.get(key);
  if (hit) return hit;
  let d: Grid;
  if (spec.k === 'p') d = person(spec.o, dir, frame);
  else if (spec.k === 's') d = shape(spec.s, new RNG(hash(id) ^ (spec.seed ?? 0)), spec.fx, frame === 3);
  else d = spec.f(new RNG(hash(id)), dir, frame);
  if (variant === 'h') d = hollow(d);
  else if (variant === 'd') d = dotted(d);
  else if (variant === 's') d = figure ? spread(Uint8Array.from(d)) : solid(d);
  const s: Sprite = { d, a: spec.a, b: spec.b };
  cache.set(key, s);
  return s;
}
