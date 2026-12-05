// A 160 by 160 indexed frame buffer with a fixed palette, ordered dither, sprites, and text.
import { GLYPH_SRC } from './glyphs';

export const W = 160;
export const H = 160;

export const PAL = [
  '#0d0b12', // 0 K black
  '#f1ead8', // 1 W bone
  '#8e8a86', // 2 G stone gray
  '#4a4a58', // 3 D dark gray
  '#a8d8e8', // 4 I ice
  '#2f5d8c', // 5 B blue
  '#1b2340', // 6 N night
  '#5f8f3e', // 7 M moss
  '#c8d84a', // 8 L lichen
  '#2c5238', // 9 F forest
  '#c9973c', // 10 O ochre
  '#b5482a', // 11 R rust
  '#e8843a', // 12 E ember
  '#f6d55c', // 13 Y sun
  '#7d5a8c', // 14 P heather
  '#5a4032', // 15 T peat
  '#d9b98a', // 16 S sand
  '#46c2b8', // 17 C cyan
  '#c0509c', // 18 V violet
];
export const C = { K: 0, W: 1, G: 2, D: 3, I: 4, B: 5, N: 6, M: 7, L: 8, F: 9, O: 10, R: 11, E: 12, Y: 13, P: 14, T: 15, S: 16, C: 17, V: 18 } as const;

export let fb = new Uint8Array(W * H);
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** True when this pixel is lit at a dither level from 0 (never) to 16 (always). */
export const dith = (x: number, y: number, level: number): boolean => BAYER[((y & 3) << 2) | (x & 3)] < level;

export function cls(c = 0): void { fb.fill(c); }

export function px(x: number, y: number, c: number): void {
  if (x >= 0 && y >= 0 && x < W && y < H) fb[y * W + x] = c;
}

export function rect(x: number, y: number, w: number, h: number, c: number): void {
  const x0 = Math.max(0, x), y0 = Math.max(0, y), x1 = Math.min(W, x + w), y1 = Math.min(H, y + h);
  for (let j = y0; j < y1; j++) fb.fill(c, j * W + x0, j * W + x1);
}

export function box(x: number, y: number, w: number, h: number, c: number): void {
  rect(x, y, w, 1, c); rect(x, y + h - 1, w, 1, c); rect(x, y, 1, h, c); rect(x + w - 1, y, 1, h, c);
}

/** Fill a rectangle with one color through the dither pattern. */
export function rectD(x: number, y: number, w: number, h: number, c: number, level: number): void {
  const x0 = Math.max(0, x), y0 = Math.max(0, y), x1 = Math.min(W, x + w), y1 = Math.min(H, y + h);
  for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) if (dith(i, j, level)) fb[j * W + i] = c;
}

export type Sprite = Uint8Array;
/** Parse 8 rows of 8 characters split by "/". "." is clear, "a" and "b" are the two colors, "k" is black. */
export function S(rows: string): Sprite {
  const out = new Uint8Array(64);
  const r = rows.split('/');
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const ch = (r[y] ?? '')[x] ?? '.';
    out[y * 8 + x] = ch === 'a' ? 1 : ch === 'b' ? 2 : ch === 'k' ? 3 : 0;
  }
  return out;
}

export interface SprOpt { opaque?: boolean; flip?: boolean; level?: number; shift?: number }
/** Draw an 8 by 8 sprite in black and two colors. `level` draws it through the dither, which is how fast things look. */
export function spr(s: Sprite, x: number, y: number, c1: number, c2: number, o?: SprOpt): void {
  const level = o?.level ?? 16;
  for (let j = 0; j < 8; j++) {
    const yy = y + j;
    if (yy < 0 || yy >= H) continue;
    for (let i = 0; i < 8; i++) {
      const v = s[j * 8 + (o?.flip ? 7 - i : i)];
      const xx = x + i;
      if (xx < 0 || xx >= W) continue;
      if (v === 0) { if (o?.opaque) fb[yy * W + xx] = 0; continue; }
      if (level < 16 && !dith(xx + (o?.shift ?? 0), yy, level)) continue;
      fb[yy * W + xx] = v === 1 ? c1 : v === 2 ? c2 : 0;
    }
  }
}

interface Glyph { w: number; rows: number[] }
const GLYPHS: Record<string, Glyph> = {};
for (const ch of Object.keys(GLYPH_SRC)) {
  const rows = GLYPH_SRC[ch].split(' ');
  GLYPHS[ch] = { w: rows[0].length, rows: rows.map((r) => { let m = 0; for (let i = 0; i < r.length; i++) if (r[i] === '#') m |= 1 << i; return m; }) };
}
const glyph = (ch: string): Glyph => GLYPHS[ch] ?? GLYPHS['?'];

export interface TextOpt { bold?: boolean; gap?: number }
export function textW(s: string, o?: TextOpt): number {
  let w = 0;
  const gap = (o?.gap ?? 1) + (o?.bold ? 1 : 0);
  for (const ch of s) w += glyph(ch).w + gap;
  return Math.max(0, w - gap);
}

export function text(s: string, x: number, y: number, c: number, o?: TextOpt): number {
  // A playtest harness may collect the text on screen through this list.
  const boxes = (globalThis as { __textBoxes?: unknown[] }).__textBoxes;
  if (boxes && s.trim()) boxes.push({ text: s, x, y, w: textW(s, o), h: 8 });
  let cx = x;
  const gap = (o?.gap ?? 1) + (o?.bold ? 1 : 0);
  for (const ch of s) {
    const g = glyph(ch);
    for (let j = 0; j < 8; j++) {
      const m = g.rows[j];
      if (!m) continue;
      for (let i = 0; i < g.w; i++) if (m & (1 << i)) { px(cx + i, y + j, c); if (o?.bold) px(cx + i + 1, y + j, c); }
    }
    cx += g.w + gap;
  }
  return cx - x;
}

export const textC = (s: string, cx: number, y: number, c: number, o?: TextOpt): number => text(s, Math.round(cx - textW(s, o) / 2), y, c, o);
export const textR = (s: string, rx: number, y: number, c: number, o?: TextOpt): number => text(s, rx - textW(s, o), y, c, o);

/** Break a string into lines no wider than maxW pixels. */
export function wrap(s: string, maxW: number, o?: TextOpt): string[] {
  const out: string[] = [];
  let line = '';
  for (const word of s.split(' ')) {
    const t = line ? line + ' ' + word : word;
    if (textW(t, o) <= maxW || !line) line = t; else { out.push(line); line = word; }
  }
  if (line) out.push(line);
  return out;
}

export const grab = (): Uint8Array => fb.slice();
export function put(buf: Uint8Array): void { fb.set(buf); }

/** Show `to` through the dither at this level and `from` everywhere else. Level 16 is all `to`. */
export function dissolve(from: Uint8Array, to: Uint8Array, level: number): void {
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; fb[i] = dith(x, y, level) ? to[i] : from[i]; }
}

/** Darken a rectangle by replacing pixels with black through the dither. */
export const dim = (x: number, y: number, w: number, h: number, level: number): void => rectD(x, y, w, h, 0, level);

const RGBA = new Uint32Array(PAL.length);
PAL.forEach((hex, i) => {
  const n = parseInt(hex.slice(1), 16);
  RGBA[i] = 0xff000000 | ((n & 0xff) << 16) | (n & 0xff00) | ((n >> 16) & 0xff);
});

let image: ImageData | null = null;
let out32: Uint32Array | null = null;
export function present(ctx: CanvasRenderingContext2D): void {
  if (!image) { image = ctx.createImageData(W, H); out32 = new Uint32Array(image.data.buffer); }
  for (let i = 0; i < fb.length; i++) out32![i] = RGBA[fb[i]];
  ctx.putImageData(image, 0, 0);
}
