// Sounding: Tare lowers Killick's plumb down a shaft. This file is the whole rule set and draws nothing,
// so the screen, the tests, and the scripted player all step the same state.
import { RNG } from '../core/rng.ts';

/** Inside width of a shaft in pixels. The plumb is 8 wide. */
export const SW = 96;

export interface Shaft {
  id: string;
  name: string;
  /** Depth of the bottom in pixels. Eight pixels are one fathom. */
  depth: number;
  /** Depths of the three marks. The last is the bottom. */
  marks: number[];
  seed: number;
  /** What each of the three stretches is made of: l ledge, b sliding bar, m mote, w current. */
  mix: string[];
  /** What the first reach of each mark pays, as the field's grant strings. */
  pay: string[];
  /** Colors of the walls and of the things in the shaft. */
  wall: [number, number];
  thing: [number, number];
}

export type Ob =
  | { k: 'ledge'; y: number; x: number; w: number }
  | { k: 'bar'; y: number; gap: number; per: number; ph: number }
  | { k: 'mote'; y: number; x0: number; x1: number; per: number; ph: number }
  | { k: 'wind'; y: number; h: number; dx: number }
  | { k: 'grain'; y: number; x: number; n: number };

export interface Snd {
  shaft: Shaft;
  obs: Ob[];
  x: number;
  y: number;
  t: number;
  /** Strands left in the line. A snag costs one. */
  strands: number;
  /** Frames during which nothing can snag the line again. */
  safe: number;
  /** Marks reached this run. */
  mark: number;
  grains: number;
  got: boolean[];
  /** 0 while the plumb is down, 1 hauled up or on the bottom, 2 the line parted. */
  done: number;
  /** Set for one frame when a snag or a mark happens, for the screen's sounds. */
  hit: boolean;
  rang: boolean;
}

export interface SndIn { left: boolean; right: boolean; pay: boolean; reel: boolean; haul: boolean }

const tri = (t: number, per: number, ph: number): number => { const u = ((t + ph) % per) / per; return u < 0.5 ? u * 2 : 2 - u * 2; };

/** Where a sliding bar's gap starts at a time. */
export const gapAt = (o: { gap: number; per: number; ph: number }, t: number): number => Math.round(tri(t, o.per, o.ph) * (SW - o.gap));
/** Where a mote is at a time. */
export const moteAt = (o: { x0: number; x1: number; per: number; ph: number }, t: number): number => Math.round(o.x0 + tri(t, o.per, o.ph) * (o.x1 - o.x0));

/** Lays out a shaft from its seed. The same shaft is the same every time, so a player can learn it. */
export function build(sh: Shaft): Ob[] {
  const r = new RNG(sh.seed);
  const obs: Ob[] = [];
  let y = 56, side = r.int(2);
  while (y < sh.depth - 30) {
    const zone = y < sh.marks[0] ? 0 : y < sh.marks[1] ? 1 : 2;
    const kinds = sh.mix[zone];
    const k = kinds[r.int(kinds.length)];
    // Nothing sits on a mark line.
    if (sh.marks.some((m) => Math.abs(m - y) < 14)) { y += 14; continue; }
    if (k === 'l') {
      const w = 40 + r.int(20);
      obs.push({ k: 'ledge', y, x: side ? SW - w : 0, w });
      side ^= 1;
      y += 26 + r.int(8);
    } else if (k === 'b') {
      obs.push({ k: 'bar', y, gap: 30 - zone * 4, per: 230 - zone * 45 + r.int(50), ph: r.int(200) });
      y += 34 + r.int(10);
    } else if (k === 'm') {
      const x0 = r.int(24);
      obs.push({ k: 'mote', y, x0, x1: 64 + r.int(24), per: 170 - zone * 30 + r.int(40), ph: r.int(170) });
      y += 22 + r.int(8);
    } else {
      const h = 44 + r.int(16);
      const dx = r.chance(0.5) ? 1 : -1;
      obs.push({ k: 'wind', y, h, dx });
      // A ledge in the current sits on the side the current pushes toward.
      obs.push({ k: 'ledge', y: y + (h >> 1) - 4, x: dx > 0 ? SW - 44 : 0, w: 44 });
      y += h + 14;
    }
    if (r.chance(0.55)) obs.push({ k: 'grain', y: y - 13, x: 10 + r.int(SW - 28), n: 2 + zone * 2 });
  }
  return obs;
}

export function startSnd(sh: Shaft): Snd {
  const obs = build(sh);
  return { shaft: sh, obs, x: (SW >> 1) - 4, y: 8, t: 0, strands: 3, safe: 0, mark: 0, grains: 0, got: obs.map(() => false), done: 0, hit: false, rang: false };
}

/** A copy for looking ahead. */
export function cloneSnd(s: Snd): Snd { return { ...s, got: s.got.slice() }; }

/** The ledge or the bar that the plumb's box overlaps at a place, if any. A ledge stops the plumb. A bar snags the line. */
function touch(s: Snd, kind: 'ledge' | 'bar', x: number, y: number, t: number): Ob | null {
  for (const o of s.obs) {
    if (o.k !== kind) continue;
    if (y + 7 <= o.y || y + 1 >= o.y + 8) continue;
    if (o.k === 'ledge') { if (x + 7 > o.x && x + 1 < o.x + o.w) return o; }
    else if (o.k === 'bar') { const g = gapAt(o, t); if (x + 1 < g || x + 7 > g + o.gap) return o; }
  }
  return null;
}

/** One frame. Z pays out line, the arrows swing the plumb, Up reels in, and X hauls it all the way up. */
export function stepSnd(s: Snd, i: SndIn): void {
  s.hit = false; s.rang = false;
  if (s.done) return;
  s.t++;
  if (s.safe > 0) s.safe--;
  if (i.haul) { s.done = 1; return; }
  let dx = (i.right ? 1 : 0) - (i.left ? 1 : 0);
  const cy = s.y + 4;
  for (const o of s.obs) if (o.k === 'wind' && cy >= o.y && cy < o.y + o.h && s.t % 2 === 0) dx += o.dx;
  // The line pays out three pixels every two frames and reels in one every two.
  const dy = i.pay ? (s.t % 2 ? 2 : 1) : i.reel ? (s.t % 2 ? -1 : 0) : 0;
  const nx = Math.max(0, Math.min(SW - 8, s.x + dx));
  if (!touch(s, 'ledge', nx, s.y, s.t)) s.x = nx;
  for (let k = 0; k < Math.abs(dy); k++) {
    const ny = Math.max(8, s.y + Math.sign(dy));
    if (touch(s, 'ledge', s.x, ny, s.t)) break;
    s.y = ny;
  }
  // A sliding bar snags the line wherever it meets the plumb, and throws the plumb back above it.
  const bar = touch(s, 'bar', s.x, s.y, s.t);
  if (bar) {
    if (s.safe === 0) { s.strands--; s.safe = 50; s.hit = true; }
    s.y = Math.max(8, bar.y - 9);
  }
  for (let k = 0; k < s.obs.length; k++) {
    const o = s.obs[k];
    if (o.k === 'mote') {
      const mx = moteAt(o, s.t);
      if (s.safe === 0 && s.x + 7 > mx + 1 && s.x + 1 < mx + 7 && s.y + 7 > o.y + 1 && s.y + 1 < o.y + 7) { s.strands--; s.safe = 50; s.hit = true; }
    } else if (o.k === 'grain' && !s.got[k] && s.x + 8 > o.x && s.x < o.x + 6 && s.y + 8 > o.y && s.y < o.y + 6) { s.got[k] = true; s.grains += o.n; }
  }
  while (s.mark < s.shaft.marks.length && s.y + 8 >= s.shaft.marks[s.mark]) { s.mark++; s.rang = true; }
  if (s.strands <= 0) s.done = 2;
  else if (s.mark >= s.shaft.marks.length) s.done = 1;
}

/** Depth in fathoms, for the screen. */
export const fathoms = (y: number): number => Math.floor((y + 8) / 8);

const NONE: SndIn = { left: false, right: false, pay: false, reel: false, haul: false };
const PAY: SndIn = { ...NONE, pay: true };
const L: SndIn = { ...NONE, left: true }, R: SndIn = { ...NONE, right: true };
/** Plans the scripted player weighs: an input, and how many frames to hold it before paying out straight. */
const PLANS: [SndIn, number][] = [
  [PAY, 1], [{ ...PAY, left: true }, 8], [{ ...PAY, right: true }, 8], [{ ...PAY, left: true }, 24], [{ ...PAY, right: true }, 24],
  [L, 10], [R, 10], [L, 30], [R, 30], [L, 60], [R, 60], [L, 90], [R, 90],
  [NONE, 6], [NONE, 20], [NONE, 45], [NONE, 90], [{ ...NONE, reel: true }, 14],
];

/**
 * A scripted player. It tries each plan on a copy of the state and takes the first input of the plan that gets
 * deepest without a snag. The tests and the story route play the game with it.
 */
export function pilot(s: Snd, look = 44): SndIn {
  let best = NONE, bs = -1e9;
  for (const [a, hold] of PLANS) {
    const c = cloneSnd(s);
    let snag = 0;
    for (let k = 0; k < hold && !c.done && !snag; k++) { stepSnd(c, a); if (c.hit) snag = 1; }
    for (let k = 0; k < look && !c.done && !snag; k++) { stepSnd(c, PAY); if (c.hit) snag = 1; }
    // A plan that waits costs a little, so of two plans that reach the same depth the quicker one wins.
    const score = c.y - snag * 500 + c.mark * 60 + c.grains * 2 - hold * 0.05;
    if (score > bs) { bs = score; best = a; }
  }
  return best;
}

const P = (id: string, name: string, depth: number, marks: number[], seed: number, mix: string[], pay: string[], wall: [number, number], thing: [number, number]): Shaft =>
  ({ id, name, depth, marks, seed, mix, pay, wall, thing });

/** Every shaft in the game. Act 1 has four posts, open while Tare holds the plumb. Act 2 has three. */
export const SHAFTS: Record<string, Shaft> = {
  knot: P('knot', 'The slack well', 520, [180, 350, 520], 11, ['l', 'lb', 'bbm'], ['grains:25', 'item:bladder:1', 'gear:fathomline'], [9, 7], [6, 1]),
  gyre: P('gyre', "The Gyre's eye", 600, [200, 400, 600], 23, ['lw', 'wm', 'wmb'], ['grains:35', 'item:kite:1', 'item:tonic:1'], [2, 1], [12, 1]),
  stacks: P('stacks', 'The book drop', 640, [210, 420, 640], 37, ['b', 'bb', 'bbm'], ['grains:45', 'item:receipt:2', 'item:tonic:2'], [2, 17], [7, 1]),
  works: P('works', 'The vent', 700, [230, 460, 700], 41, ['lb', 'bw', 'bwm'], ['grains:60', 'item:tonic:2', 'gear:leadline'], [3, 21], [16, 1]),
  chute: P('chute', 'The chute', 720, [160, 440, 720], 53, ['l', 'bm', 'mmb'], ['grains:40', 'item:tonic:2', 'knot:butterfly'], [3, 13], [4, 9]),
  well: P('well', "The Settlement's well", 800, [260, 520, 800], 67, ['lb', 'bwm', 'mbw'], ['grains:80', 'item:tonic:2', 'gear:deepline'], [3, 2], [5, 4]),
  founding: P('founding', 'The Founding', 900, [300, 600, 900], 79, ['bl', 'bwm', 'bmw'], ['grains:100', 'item:tonic:3', 'grains:300'], [2, 8], [8, 1]),
};
