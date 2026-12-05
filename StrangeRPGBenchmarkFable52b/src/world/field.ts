// The field: one century per exposure. Draws the land, steps the Stone, and runs each chapter's triggers.
import { G, fmt, keeperNo, againIn, countNow, AGAIN_PERIOD, save, type Flow } from '../game';
import { C, W, H, cls, rect, rectD, px, spr, text, textC, textR, textW, grab, put, dissolve, dith, fb, type Sprite } from '../gfx/screen';
import { art, tile, stoodSprite, lyingSprite, stoneLook, quickSprite, type Pair } from '../art/sprites';
import { hit, ok, back, dir, down, eat } from '../core/input';
import { sfx, music } from '../core/audio';
import { hooks, oneOf, playScene, hint, drawSay } from '../ui/dialogue';
import { SCENES } from '../story/script';
import { CH } from './chapters';

export interface Cell { g: string; o?: string; oc?: Pair; solid?: boolean; why?: string; gen?: 'stood' | 'lying'; seed?: number; light?: number }
export interface Actor {
  id: string; x: number; y: number; spr: string; col?: Pair; solid?: boolean; ghost?: boolean; gen?: 'stood' | 'quick'; seed?: number; era?: number; stage?: number;
  talk?: () => Flow; light?: number;
}
export interface MapDef { id: string; w: number; h: number; rows: string[] }
export interface Chapter {
  n: number; title: string; music: string; era: number; wake: boolean; mountain: number;
  startMap: string; start: [number, number];
  maps: Record<string, MapDef>;
  cell: (x: number, y: number, ch: string) => Cell;
  actors: () => Actor[];
  begin: () => Flow;
  after: (waited: boolean) => Flow;
  bump?: (x: number, y: number, why: string) => Flow;
  goal: () => string;
  waitYears?: () => number;
  fx?: (name: string, arg: string) => Flow<boolean>;
  sky?: () => void;
  noStone?: () => boolean;
}

export const V = {
  fog: 0, lean: null as null | { dx: number; dy: number; k: number }, slide: null as null | { dx: number; dy: number; k: number },
  toast: '', toastT: 0, pass: 0, quake: 0, begin: true, lastDir: [0, -1] as [number, number], card: 0, lattice: 0, white: 0, vista: 0, flick: 0,
};

export function toast(s: string): void { V.toast = s; V.toastT = 130; }

/** The Mountain seen whole. The gap in its shoulder has the outline of the Stone. */
export function drawMountain(cx: number, base: number, h: number): void {
  const halfAt = (j: number): number => Math.round(5 + j * 1.3);
  for (let j = 0; j < h; j++) {
    const half = halfAt(j);
    const y = base - h + j;
    for (let x = cx - half; x < cx + half; x++) {
      const edge = x === cx - half || x === cx + half - 1 || j === 0;
      const lit = x < cx - half * 0.25;
      px(x, y, edge ? C.G : lit ? (dith(x, y, 5) ? C.G : C.D) : dith(x + 1, y, 4) ? C.N : C.D);
    }
  }
  const j0 = Math.round(h * 0.36);
  const s = art('stone_j').s;
  const nx = cx - halfAt(j0) + 2, ny = base - h + j0 - 3;
  for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) if (s[j * 8 + i]) px(nx + i, ny + j, C.K);
}

const S = (): typeof G.s => G.s;
export const chapter = (): Chapter => CH[S().ch];
export const curMap = (): MapDef => chapter().maps[S().map] ?? chapter().maps[chapter().startMap];
export const quick = (): boolean => !!S().flags.quick;
const hash = (x: number, y: number): number => ((Math.imul(x + 11, 73856093) ^ Math.imul(y + 7, 19349663)) >>> 0) % 9973;

export function cellAt(x: number, y: number): Cell {
  const m = curMap();
  if (x < 0 || y < 0 || x >= m.w || y >= m.h) return { g: 'rock', solid: true };
  return chapter().cell(x, y, m.rows[y][x] ?? '#');
}

function actorAt(x: number, y: number): Actor | null {
  for (const a of chapter().actors()) if (a.x === x && a.y === y) return a;
  return null;
}

/** Why the Stone cannot enter a tile. Null means it can. An empty string blocks without a message. */
function blockReason(x: number, y: number): string | null {
  const c = cellAt(x, y);
  if (c.solid) return c.why ?? '';
  const a = actorAt(x, y);
  if (a && a.solid) return '';
  if (quick() && x === S().x && y === S().y) return '';
  return null;
}

const idx = (x: number, y: number): number => y * curMap().w + x;
const visited = (): Record<number, number> => (S().visited[S().map] ??= {});
const pathOf = (): number[] => (S().path[S().map] ??= []);

function camera(): [number, number] {
  const m = curMap();
  const s = S();
  const tx = quick() ? s.flags.ox ?? s.x : s.x;
  const ty = quick() ? s.flags.oy ?? s.y : s.y;
  const cx = m.w <= 20 ? Math.floor((m.w - 20) / 2) : Math.max(0, Math.min(m.w - 20, tx - 10));
  const cy = m.h <= 13 ? Math.floor((m.h - 13) / 2) : Math.max(0, Math.min(m.h - 12, ty - 6));
  return [cx, cy];
}

interface Light { x: number; y: number; r: number }
function glow(lights: Light[]): void {
  for (const L of lights.slice(0, 28)) {
    const r = L.r;
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const x = L.x + dx, y = L.y + dy;
      if (x < 0 || x >= W || y < 12 || y >= 148) continue;
      const d = Math.sqrt(dx * dx + dy * dy) / r;
      if (d > 1 || fb[y * W + x] !== 0) continue;
      const level = d < 0.35 ? 10 : d < 0.7 ? 5 : 2;
      if (dith(x, y, level)) fb[y * W + x] = d < 0.35 ? C.E : d < 0.7 ? C.R : C.T;
    }
  }
}

const WAKE_ART = ['w_camp', 'w_huts', 'w_village', 'w_town', 'w_ruin'];
const SEASONAL = ['meadow', 'heath', 'wood', 'stumps', 'crop', 'bog'];
const ERA_COL: Record<number, Pair> = { 1: [C.T, C.S], 2: [C.O, C.S], 3: [C.O, C.S], 4: [C.G, C.W], 5: [C.C, C.D], 6: [C.T, C.S] };
const wakeStage = (age: number): number => (age <= 1 ? 0 : age <= 5 ? 1 : age <= 13 ? 2 : age <= 27 ? 3 : age <= 45 ? 4 : 5);

function drawStone(sx: number, sy: number): void {
  const s = S();
  const look = stoneLook({ jagged: s.ch === 1 && !s.seen.c1_head, small: !!s.flags.small, lichen: s.us, cut: !!s.flags.cut, rust: !!s.flags.cut && !s.count, band: s.worn.indexOf('bands') >= 0 });
  let ox = 0, oy = 0;
  if (V.lean) { ox = Math.round(V.lean.dx * V.lean.k * 2); oy = Math.round(V.lean.dy * V.lean.k * 2); }
  spr(look.base.s, sx + ox, sy + oy, look.base.c[0], look.base.c[1]);
  for (const o of look.over) spr(o.s, sx + ox, sy + oy, o.c[0], o.c[1]);
}

function drawActor(a: Actor, sx: number, sy: number): void {
  if (a.gen === 'stood') { spr(stoodSprite(a.seed ?? 1, Math.floor(S().steps / 2) + (a.seed ?? 0)), sx, sy, a.col?.[0] ?? C.G, a.col?.[1] ?? C.W); return; }
  if (a.gen === 'quick') {
    spr(quickSprite(a.era ?? 3, a.stage ?? 1, a.seed ?? 0), sx, sy, a.col?.[0] ?? C.G, a.col?.[1] ?? C.S, a.ghost ? { level: 9 } : undefined);
    return;
  }
  const g = art(a.spr);
  spr(g.s, sx, sy, a.col?.[0] ?? g.c[0], a.col?.[1] ?? g.c[1], a.ghost ? { level: 9 } : undefined);
}

function sky(): void {
  const s = S();
  const c = chapter();
  rect(0, 0, W, 12, C.K);
  if (c.sky) { c.sky(); return; }
  if (quick()) {
    if (s.flags.night) { for (let i = 0; i < 26; i++) px((i * 37 + 11) % W, (i * 7 + 2) % 10, i % 5 === 0 ? C.W : C.D); } else {
      rectD(0, 0, W, 12, C.N, 5);
      rect(74, 3, 6, 6, C.Y); rect(75, 2, 4, 8, C.Y); rect(73, 4, 8, 4, C.Y);
    }
    return;
  }
  // Star arcs around the pole, then the band the sun draws in a hundred years.
  for (let r = 14; r <= 44; r += 10) for (let a = 0; a < 64; a++) {
    const x = Math.round(80 + Math.cos((a / 64) * Math.PI * 2) * r * 2.2), y = Math.round(-12 + Math.sin((a / 64) * Math.PI * 2) * r);
    if (y >= 0 && y < 12 && (a + r) % 3 !== 0) px(x, y, C.N);
  }
  rectD(0, 3, W, 5, C.Y, 5);
  rectD(0, 5, W, 2, C.Y, 10);
  if (c.mountain > 0) {
    const h = c.mountain;
    for (let j = 0; j < h; j++) { const half = Math.round(((j + 1) / h) * h * 1.6); rect(128 - half, 12 - h + j, half * 2, 1, C.D); }
    rect(128 - Math.round(h * 0.55) - 1, 12 - Math.round(h * 0.5) - 1, 2, 2, C.K);
  }
  if (V.pass > 0) {
    for (let i = 0; i < 46; i++) { const x = 50 + i, y = 1 + Math.floor(i / 5); if (i > 36) px(x, y, C.W); else if (dith(x, y, 3 + Math.floor(i / 5))) px(x, y, C.I); }
    rect(95, 9, 2, 2, C.W);
  }
}

function hud(): void {
  const s = S();
  rect(0, 148, W, 12, C.K);
  rect(0, 148, W, 1, C.D);
  text(`YEAR ${fmt(s.year)}`, 3, 150, C.W);
  if (s.lee0 >= 0 && (s.keeper || s.ch === 3)) text(`K ${fmt(keeperNo())}`, 68, 150, C.S);
  let rx = 157;
  if (s.again && s.ch !== 5) { const n = againIn(); rx -= textR(n === 0 ? 'AGAIN' : `A ${n}`, rx, 150, n <= 2 ? C.W : C.I) + 6; }
  if (s.count) textR(`C ${fmt(countNow())}`, rx, 150, C.Y);
  if (s.mass < 0.995) { rect(3, 145, 42, 3, C.K); rect(4, 146, Math.max(1, Math.round(40 * s.mass)), 1, s.mass < 0.3 ? C.R : C.G); }
  if (V.toastT > 0) {
    V.toastT--;
    const w = textW(V.toast) + 8;
    rect(80 - (w >> 1), 134, w, 12, C.K);
    textC(V.toast, 80, 136, C.W);
  }
}

export function drawField(): void {
  const s = S();
  const c = chapter();
  const m = curMap();
  cls(0);
  if (V.vista) {
    for (let r = 20; r <= 80; r += 12) for (let a = 0; a < 90; a++) {
      const x = Math.round(80 + Math.cos((a / 90) * Math.PI * 2) * r * 1.9), y = Math.round(4 + Math.sin((a / 90) * Math.PI * 2) * r);
      if (y >= 12 && y < 70 && (a + r) % 4 !== 0) px(x, y, C.N);
    }
    rectD(0, 20, W, 9, C.Y, 4);
    rectD(0, 23, W, 3, C.Y, 10);
    drawMountain(88, 110, 76);
    rectD(0, 110, W, 38, C.I, 6);
    hud();
    return;
  }
  if (s.flags.epi) { drawEpi(); return; }
  const [cx, cy] = camera();
  const lights: Light[] = [];
  const obj: boolean[] = [];
  for (let vy = 0; vy < 17; vy++) for (let vx = 0; vx < 20; vx++) {
    const x = cx + vx, y = cy + vy;
    const inside = x >= 0 && y >= 0 && x < m.w && y < m.h;
    const cell = inside ? c.cell(x, y, m.rows[y][x] ?? '#') : { g: quick() ? (S().flags.night ? 'dark' : 'plain') : 'rock' };
    const t = tile(cell.g, hash(x, y));
    const sx = vx * 8, sy = 12 + vy * 8;
    // During a step the growing things show one winter and then one summer, so nothing flashes more than twice a step.
    const season = V.flick > 0 && SEASONAL.indexOf(cell.g) >= 0;
    spr(t.s, sx, sy, season ? (V.flick <= 3 ? C.W : C.M) : t.c[0], season ? (V.flick <= 3 ? C.I : C.F) : t.c[1], { opaque: true });
    if (cell.o || cell.gen) {
      obj[vy * 20 + vx] = true;
      if (cell.gen === 'stood') spr(stoodSprite(cell.seed ?? hash(x, y), Math.floor(s.steps / 2) + x), sx, sy, cell.oc?.[0] ?? C.G, cell.oc?.[1] ?? C.W);
      else if (cell.gen === 'lying') spr(lyingSprite(cell.seed ?? hash(x, y)), sx, sy, C.G, C.W);
      else { const g = art(cell.o!); spr(g.s, sx, sy, cell.oc?.[0] ?? g.c[0], cell.oc?.[1] ?? g.c[1]); }
    }
    if (cell.light) lights.push({ x: sx + 4, y: sy + 4, r: cell.light });
  }
  const actors = c.actors();
  const at = (x: number, y: number): boolean => actors.some((a) => a.x === x && a.y === y);
  if (c.wake && !quick()) {
    const vis = visited();
    const path = pathOf();
    const order = new Map<number, number>();
    path.forEach((p, i) => order.set(p, i));
    const washed = s.flags.washed ?? -1;
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1], b = path[i];
      const ay = Math.floor(a / m.w), ax = a % m.w, by = Math.floor(b / m.w), bx = b % m.w;
      const age = (s.year - (vis[b] ?? s.year)) / 100;
      if ((vis[b] ?? 0) < washed || age < 2 || age > 40) continue;
      const level = age < 6 ? 5 : age < 28 ? 12 : 4;
      for (let k = 0; k < 8; k++) {
        const x = (ax - cx) * 8 + 4 + Math.round(((bx - ax) * 8 * k) / 8), y = 12 + (ay - cy) * 8 + 4 + Math.round(((by - ay) * 8 * k) / 8);
        if (y >= 12 && y < 148 && dith(x, y, level)) px(x, y, C.S);
      }
    }
    for (const key of Object.keys(vis)) {
      const p = Number(key);
      const x = p % m.w, y = Math.floor(p / m.w);
      const vx = x - cx, vy = y - cy;
      if (vx < 0 || vy < 0 || vx >= 20 || vy >= 17 || (x === s.x && y === s.y) || obj[vy * 20 + vx] || at(x, y)) continue;
      const sx = vx * 8, sy = 12 + vy * 8;
      if (vis[p] < washed) { const t = tile('gravel', hash(x, y)); spr(t.s, sx, sy, t.c[0], t.c[1], { opaque: true }); continue; }
      const st = wakeStage((s.year - vis[p]) / 100);
      const odd = ((order.get(p) ?? 0) & 1) === 1;
      if (st === 5 || (odd && st >= 2)) {
        spr(stoodSprite(p, Math.floor(s.steps / 2) + p), sx, sy, C.G, C.W);
        if (st === 5 && dith(x, y, 8)) spr(art('o_lichen').s, sx, sy, C.L, C.M);
        continue;
      }
      const g = art(WAKE_ART[st]);
      const col = st === 4 ? g.c : s.ch === 5 && st >= 2 ? art('w_dome').c : ERA_COL[c.era] ?? g.c;
      spr(s.ch === 5 && st >= 2 && st < 4 ? art('w_dome').s : g.s, sx, sy, col[0], col[1]);
      if (st < 4) {
        lights.push({ x: sx + 5, y: sy + 5, r: st === 0 ? 6 : 8 });
        const n = st + 1;
        for (let k = 0; k < n; k++) {
          const h = hash(p + k * 17, s.year / 100 + k);
          const ox = (h % 15) - 7, oy = ((h >> 4) % 15) - 7, d = (h >> 8) & 1 ? 1 : -1;
          for (let q = 0; q < 3; q++) { const xx = sx + 4 + ox + q, yy = sy + 4 + oy + q * d; if (yy >= 12 && yy < 148 && dith(xx, yy, 9)) px(xx, yy, C.W); }
        }
      }
    }
    if (s.keeper && path.length) {
      const p = path[path.length - 1];
      const x = p % m.w, y = Math.floor(p / m.w);
      if (!(x === s.x && y === s.y) && !at(x, y)) spr(art('keeper').s, (x - cx) * 8, 12 + (y - cy) * 8 - 1, C.W, C.S, { level: 9, shift: Math.floor(s.year / 100) });
    }
  }
  for (const a of actors) {
    const vx = a.x - cx, vy = a.y - cy;
    if (vx < 0 || vy < 0 || vx >= 20 || vy >= 17) continue;
    drawActor(a, vx * 8, 12 + vy * 8);
    if (a.light) lights.push({ x: vx * 8 + 4, y: 12 + vy * 8 + 4, r: a.light });
  }
  if (!(c.noStone && c.noStone())) {
    if (quick() && s.flags.sledge) spr(art('sledge').s, (s.x - cx) * 8, 12 + (s.y - cy) * 8 + 3, C.T, C.S);
    drawStone((s.x - cx) * 8, 12 + (s.y - cy) * 8 - (quick() && s.flags.sledge ? 2 : 0));
  }
  if (s.count && !quick() && s.ch === 6) {
    const path = pathOf();
    const p = path[path.length - 2];
    if (p !== undefined) spr(art('count').s, ((p % m.w) - cx) * 8, 12 + (Math.floor(p / m.w) - cy) * 8, C.Y, C.D);
  }
  if (quick()) {
    let ox = (s.flags.ox - cx) * 8, oy = 12 + (s.flags.oy - cy) * 8;
    if (V.slide) { ox += Math.round(V.slide.dx * (V.slide.k - 1) * 8); oy += Math.round(V.slide.dy * (V.slide.k - 1) * 8); }
    spr(art('one').s, ox, oy, C.W, C.S);
    if (s.flags.night) lights.push({ x: ox + 4, y: oy + 4, r: 9 });
  }
  glow(lights);
  if (V.fog > 0) { rectD(0, 12, W, 60, C.W, Math.min(12, V.fog)); rectD(0, 72, W, 40, C.W, Math.min(8, V.fog >> 1)); }
  sky();
  if (V.fog > 0) rectD(0, 0, W, 12, C.W, Math.min(13, V.fog + 2));
  hud();
  if (V.quake > 0) { V.quake--; const b = grab(); cls(0); const d = (V.quake & 2) - 1; for (let y = 0; y < H; y++) { const yy = y + d; if (yy >= 0 && yy < H) fb.set(b.subarray(y * W, y * W + W), yy * W); } }
  if (V.lattice > 0) drawLattice();
  if (V.white > 0) rectD(0, 0, W, H, C.W, Math.min(16, V.white));
}

function drawLattice(): void {
  rect(16, 24, 128, 104, C.K);
  rect(16, 24, 128, 1, C.D); rect(16, 127, 128, 1, C.D); rect(16, 24, 1, 104, C.D); rect(143, 24, 1, 104, C.D);
  for (let y = 28; y < 124; y++) for (let x = 20; x < 140; x++) {
    const a = (x + y) % 14, b = (x - y + 400) % 18, c = (x + 2 * y) % 26;
    if (a < 2 || b < 2) px(x, y, C.G); else if (c < 2) px(x, y, C.W); else if (a < 4 && dith(x, y, 6)) px(x, y, C.D);
  }
}

/** The closing scenes use one composed picture: ground, the Stone, and a child once someone arrives. */
function drawEpi(): void {
  const s = S();
  const kind = s.flags.epi === 1 ? 'meadow' : s.flags.epi === 2 ? 'plain' : 'heath';
  for (let vy = 0; vy < 17; vy++) for (let vx = 0; vx < 20; vx++) {
    const ice = !!s.flags.epiice;
    const t = tile(ice ? 'ice' : kind, hash(vx, vy));
    spr(t.s, vx * 8, 12 + vy * 8, t.c[0], t.c[1], { opaque: true });
  }
  if (s.flags.epi === 1 && !s.flags.epiice) { const g = art('door_open'); spr(g.s, 80, 68, g.c[0], g.c[1]); }
  if (!s.flags.epiice) drawStone(72, 76);
  if (s.flags.epichild) spr(art('child').s, 62, 77, C.W, C.S);
  if (V.fog > 0) rectD(0, 12, W, 136, C.W, Math.min(12, V.fog));
  rect(0, 0, W, 12, C.K);
  rectD(0, 3, W, 5, C.Y, 5);
  rectD(0, 5, W, 2, C.Y, 10);
  hud();
  if (V.white > 0) rectD(0, 0, W, H, C.W, Math.min(16, V.white));
}

/** Change the world, then cross-fade to it through the dither. */
export function* shift(mut: () => void, frames = 10): Flow {
  drawField();
  const a = grab();
  mut();
  drawField();
  const b = grab();
  for (let f = 1; f <= frames; f++) { G.mode = 'busy'; dissolve(a, b, Math.round((f / frames) * 16)); yield; }
  put(b);
}

function checkPass(prev: number): void {
  const s = S();
  if (!s.again || s.againAt < 0 || s.year <= prev) return;
  const k0 = Math.floor((prev - s.againAt) / AGAIN_PERIOD), k1 = Math.floor((s.year - s.againAt) / AGAIN_PERIOD);
  if (k1 > k0 && prev >= s.againAt) { V.pass = 60; s.flags.passnow = 1; sfx('comet'); }
}

function* advance(mut: () => void, years: number): Flow {
  const s = S();
  const prev = s.year;
  s.flags.passnow = 0;
  sfx('step');
  for (let f = 1; f <= 6; f++) { V.flick = f; G.mode = 'busy'; drawField(); yield; }
  V.flick = 0;
  yield* shift(() => { mut(); s.year += years; V.lean = null; }, 9);
  sfx('expo');
  checkPass(prev);
  if (V.pass > 0) for (let i = 0; i < 24; i++) { G.mode = 'busy'; drawField(); yield; }
}

function* card(lines: string[]): Flow {
  eat();
  for (let f = 0; f < 150; f++) {
    G.mode = 'card';
    cls(0);
    lines.forEach((ln, i) => textC(ln, 80, 62 + i * 14, i === 1 ? C.W : C.G, i === 1 ? { bold: true, gap: 2 } : undefined));
    if (f > 30 && ok()) break;
    yield;
  }
  eat();
}

export function* enterChapter(n: number): Flow {
  const s = S();
  s.strata.push(s.chSteps);
  s.chSteps = 0;
  s.ch = n;
  const c = CH[n];
  s.map = c.startMap;
  s.x = c.start[0];
  s.y = c.start[1];
  s.flags.quick = 0;
  s.flags.night = 0;
  G.events.push('chapter');
  yield* card([`${n}`, c.title, `YEAR ${fmt(s.year)}`]);
  V.begin = true;
  G.dirty = true;
}

/** Generic effects named by the script. A chapter can handle a name first. */
export function* fxFlow(name: string, arg: string): Flow {
  const s = S();
  const c = chapter();
  G.mode = 'busy';
  if (c.fx && (yield* c.fx(name, arg))) return;
  switch (name) {
    case 'fog': V.fog = 12; break;
    case 'vista': yield* shift(() => { V.vista = 1; }, 30); break;
    case 'vistaoff': yield* shift(() => { V.vista = 0; }, 20); break;
    case 'fogclear': for (let f = 0; f < 70; f++) { V.fog = Math.max(0, 12 - Math.floor(f / 5)); drawField(); yield; } V.fog = 0; break;
    case 'years': yield* shift(() => { s.year += Number(arg); }, 12); sfx('expo'); break;
    case 'washout': yield* shift(() => { s.flags.washed = s.year; }, 24); break;
    case 'bridge': yield* shift(() => { s.flags.bridge = 1; }, 30); break;
    case 'collapse': sfx('quake'); V.quake = 50; for (let f = 0; f < 50; f++) { drawField(); yield; } yield* shift(() => { s.flags.collapsed = 1; }, 20); break;
    case 'cutface': yield* shift(() => { s.flags.cut = 1; }, 16); break;
    case 'small': yield* shift(() => { s.flags.small = 1; }, 30); break;
    case 'lattice': for (let f = 0; f < 200; f++) { G.mode = 'say'; V.lattice = 1; drawField(); if (f > 40 && ok()) break; yield; } V.lattice = 0; eat(); break;
    case 'falsehome': {
      eat();
      for (let f = 0; f < 260; f++) {
        G.mode = 'wait';
        cls(0);
        textC('HOME', 80, 56, C.W, { bold: true, gap: 3 });
        if (f > 70) textC('THE END', 80, 84, C.G);
        if (f > 130) textC('ERRATIC', 80, 150 - Math.min(40, (f - 130) >> 1), C.D);
        yield;
      }
      sfx('quake');
      V.quake = 40;
      break;
    }
    case 'white': for (let f = 0; f <= 48; f++) { V.white = Math.floor(f / 3); drawField(); yield; } break;
    case 'icecover': yield* shift(() => { s.flags.epi = 1; s.flags.epiice = 1; }, 40); break;
    case 'thaw': yield* shift(() => { s.flags.epiice = 0; }, 40); yield* shift(() => { s.flags.epichild = 1; }, 20); break;
    case 'montage':
      for (let i = 0; i < 4; i++) yield* shift(() => { s.flags.epi = 2; s.year += 1500; s.steps += 3; }, 14);
      yield* shift(() => { s.flags.epichild = 1; }, 20);
      break;
    case 'newdrop':
      s.flags.epi = 3; V.fog = 12; V.white = 0;
      for (let f = 0; f < 90; f++) { V.fog = Math.max(0, 12 - Math.floor(f / 7)); drawField(); yield; }
      V.fog = 0;
      yield* shift(() => { s.flags.epichild = 1; }, 20);
      break;
    default: break;
  }
}

function* interact(): Flow {
  const s = S();
  const px0 = quick() ? s.flags.ox : s.x, py0 = quick() ? s.flags.oy : s.y;
  const order: [number, number][] = [V.lastDir, [0, -1], [1, 0], [0, 1], [-1, 0]];
  for (const [dx, dy] of order) {
    const a = actorAt(px0 + dx, py0 + dy);
    if (a && a.talk) { yield* a.talk(); return; }
  }
  if (quick() || !chapter().wake) return;
  const vis = visited();
  for (const [dx, dy] of order) {
    const x = s.x + dx, y = s.y + dy;
    const t = vis[idx(x, y)];
    if (t === undefined || t < (s.flags.washed ?? -1)) continue;
    const st = wakeStage((s.year - t) / 100);
    const key = `talk_${s.map}_${idx(x, y)}_${st}`;
    if (st === 5 || st === 4) { yield* oneOf('stood_words'); return; }
    if (st >= 1 && SCENES[`wake_${chapter().era}`]) {
      yield* oneOf(`wake_${chapter().era}`);
      if (!s.flags[key]) { s.flags[key] = 1; s.offerings += 3; toast('OFFERINGS +3'); }
      return;
    }
  }
}

function* leanStep(d: [number, number]): Flow {
  const s = S();
  V.lastDir = d;
  const frames = 10;
  for (let f = 1; f <= frames; f++) {
    V.lean = { dx: d[0], dy: d[1], k: f / frames };
    drawField();
    yield;
  }
  const tx = s.x + d[0], ty = s.y + d[1];
  const why = blockReason(tx, ty);
  if (why !== null) {
    sfx('bump');
    V.lean = null;
    if (why) toast(why);
    const c = chapter();
    if (c.bump) yield* c.bump(tx, ty, why);
    for (let f = 0; f < 14; f++) { drawField(); yield; }
    return;
  }
  yield* advance(() => {
    visited()[idx(s.x, s.y)] = s.year;
    pathOf().push(idx(s.x, s.y));
    s.x = tx; s.y = ty; s.steps++; s.chSteps++;
    if (s.keeper) s.mass = Math.min(1, s.mass + 0.1);
  }, 100);
  yield* chapter().after(false);
  G.dirty = true;
}

function* doWait(): Flow {
  const s = S();
  const c = chapter();
  const years = c.waitYears ? c.waitYears() : 100;
  yield* advance(() => { s.waits++; s.chSteps++; if (s.keeper) s.mass = Math.min(1, s.mass + 0.1); }, years);
  yield* c.after(true);
  G.dirty = true;
}

function* quickStep(d: [number, number]): Flow {
  const s = S();
  V.lastDir = d;
  const tx = s.flags.ox + d[0], ty = s.flags.oy + d[1];
  if (blockReason(tx, ty) !== null) { for (let f = 0; f < 4; f++) { drawField(); yield; } return; }
  s.flags.ox = tx; s.flags.oy = ty;
  for (let f = 1; f <= 6; f++) { V.slide = { dx: d[0], dy: d[1], k: f / 6 }; drawField(); yield; }
  V.slide = null;
  if (s.steps++ % 2 === 0) sfx('blip');
  yield* chapter().after(false);
  G.dirty = true;
}

/** The chapter 3 farewell: the lines play on their own while the player holds the lean. */
export function* leanOut(scene: string, d: [number, number]): Flow {
  const nodes = (SCENES[scene] ?? []).filter((n) => n.t === 'say') as { who: string; text: string }[];
  const per = 150;
  let f = 0;
  eat();
  while (f < nodes.length * per) {
    G.mode = 'leanout';
    const now = dir();
    const holding = !!now && now[0] === d[0] && now[1] === d[1];
    if (holding) f++;
    V.lean = { dx: d[0], dy: d[1], k: Math.min(1, f / (nodes.length * per)) };
    drawField();
    const i = Math.min(nodes.length - 1, Math.floor(f / per));
    const n = nodes[i];
    const shown = Math.min(n.text.length, Math.floor(((f % per) / per) * n.text.length * 1.5) + 1);
    drawSay(n.who, n.text, f === 0 ? 0 : shown);
    if (!holding && f === 0) { rect(30, 96, 100, 12, C.K); textC('HOLD UP TO LEAN', 80, 98, (G.frame >> 4) & 1 ? C.W : C.G); }
    yield;
  }
  V.lean = null;
}

export function* fieldLoop(): Flow {
  G.backdrop = drawField;
  for (;;) {
    const s = S();
    const c = chapter();
    music(quick() ? 'c3' : c.music);
    if (s.flags.finished) return;
    if (V.begin) { V.begin = false; yield* c.begin(); continue; }
    if (V.pass > 0) V.pass--;
    G.mode = 'field';
    // Save only here, when no scene is running, so a saved game never resumes in the middle of one.
    if (G.dirty) { G.dirty = false; save(); }
    drawField();
    if (back()) { yield* hooks.menu(); eat(); continue; }
    if (hit('tab')) toast(c.goal());
    if (hit('a')) { yield* interact(); eat(); continue; }
    if (quick()) { const d = dir(); if (d) yield* quickStep(d); else yield; continue; }
    if (hit('wait')) { yield* doWait(); continue; }
    const d = dir();
    if (d) { yield* leanStep(d); continue; }
    yield;
  }
}

export { hint, playScene, down };
