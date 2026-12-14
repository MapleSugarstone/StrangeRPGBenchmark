import { glyph } from './font.ts';

export const W = 160;
export const H = 160;

/** An 8 by 8 sprite: cells are 0 (black), 1 (color a), or 2 (color b). The mask is built on first use. */
export interface Sprite { d: Uint8Array; a: number; b: number; m?: Uint8Array }

export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/**
 * Which black cells of a sprite are part of it: 1 colored, 2 black that is drawn, 0 see-through.
 * Black is drawn inside a closed shape and beside every colored cell, so a figure keeps a dark edge on any floor.
 */
export function maskOf(s: Sprite): Uint8Array {
  if (s.m) return s.m;
  const d = s.d;
  const m = new Uint8Array(64);
  const ext = new Uint8Array(64);
  const q: number[] = [];
  for (let i = 0; i < 8; i++) for (const k of [i, 56 + i, i * 8, i * 8 + 7]) if (!d[k] && !ext[k]) { ext[k] = 1; q.push(k); }
  while (q.length) {
    const k = q.pop() as number;
    const x = k & 7, y = k >> 3;
    if (x > 0 && !d[k - 1] && !ext[k - 1]) { ext[k - 1] = 1; q.push(k - 1); }
    if (x < 7 && !d[k + 1] && !ext[k + 1]) { ext[k + 1] = 1; q.push(k + 1); }
    if (y > 0 && !d[k - 8] && !ext[k - 8]) { ext[k - 8] = 1; q.push(k - 8); }
    if (y < 7 && !d[k + 8] && !ext[k + 8]) { ext[k + 8] = 1; q.push(k + 8); }
  }
  for (let k = 0; k < 64; k++) {
    if (d[k]) { m[k] = 1; continue; }
    const x = k & 7, y = k >> 3;
    if (!ext[k] || (x > 0 && d[k - 1]) || (x < 7 && d[k + 1]) || (y > 0 && d[k - 8]) || (y < 7 && d[k + 8])) m[k] = 2;
  }
  s.m = m;
  return m;
}

/** Indexed framebuffer. Every pixel holds a palette index. */
export class FB {
  px = new Uint8Array(W * H);
  ox = 0;
  oy = 0;

  clear(c = 0): void { this.px.fill(c); }

  set(x: number, y: number, c: number): void {
    x += this.ox; y += this.oy;
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    this.px[y * W + x] = c;
  }

  get(x: number, y: number): number {
    x += this.ox; y += this.oy;
    return x < 0 || y < 0 || x >= W || y >= H ? 0 : this.px[y * W + x];
  }

  rect(x: number, y: number, w: number, h: number, c: number): void {
    x += this.ox; y += this.oy;
    const x0 = Math.max(0, x), y0 = Math.max(0, y), x1 = Math.min(W, x + w), y1 = Math.min(H, y + h);
    for (let yy = y0; yy < y1; yy++) this.px.fill(c, yy * W + x0, yy * W + Math.max(x0, x1));
  }

  frame(x: number, y: number, w: number, h: number, c: number): void {
    this.rect(x, y, w, 1, c); this.rect(x, y + h - 1, w, 1, c);
    this.rect(x, y, 1, h, c); this.rect(x + w - 1, y, 1, h, c);
  }

  /** A panel: black fill with a one pixel border. */
  box(x: number, y: number, w: number, h: number, border: number, fill = 0): void {
    this.rect(x, y, w, h, fill);
    this.frame(x, y, w, h, border);
  }

  /** Line. With dash > 0 it draws dash pixels on, then dash pixels off. */
  line(x0: number, y0: number, x1: number, y1: number, c: number, dash = 0, phase = 0): void {
    const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx - dy, i = phase;
    for (let n = 0; n < 400; n++) {
      if (!dash || Math.floor(i / dash) % 2 === 0) this.set(x0, y0, c);
      i++;
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 > -dy) { err -= dy; x0 += sx; }
      if (e2 < dx) { err += dx; y0 += sy; }
    }
  }

  /** Draws a sprite. Opaque sprites paint their black cells too. A shade table replaces both colors. */
  spr(s: Sprite, x: number, y: number, flip = false, opaque = true, shade?: number[]): void {
    const d = s.d;
    const a = shade ? shade[s.a] : s.a, b = shade ? shade[s.b] : s.b;
    for (let j = 0; j < 8; j++) {
      for (let i = 0; i < 8; i++) {
        const v = d[j * 8 + (flip ? 7 - i : i)];
        if (v === 0) { if (opaque) this.set(x + i, y + j, 0); } else this.set(x + i, y + j, v === 1 ? a : b);
      }
    }
  }

  /** Draws a figure over whatever is behind it: colored cells, plus the black cells its mask keeps. */
  fig(s: Sprite, x: number, y: number, flip = false, shade?: number[]): void {
    const d = s.d, m = maskOf(s);
    const a = shade ? shade[s.a] : s.a, b = shade ? shade[s.b] : s.b;
    for (let j = 0; j < 8; j++) {
      for (let i = 0; i < 8; i++) {
        const k = j * 8 + (flip ? 7 - i : i);
        if (m[k] === 1) this.set(x + i, y + j, d[k] === 1 ? a : b);
        else if (m[k] === 2) this.set(x + i, y + j, 0);
      }
    }
  }

  /** Draws text and returns the x just past it. */
  text(s: string, x: number, y: number, c: number): number {
    for (const ch of s) {
      const g = glyph(ch);
      for (let j = 0; j < 7; j++) {
        const bits = g.rows[j];
        if (!bits) continue;
        for (let i = 0; i < g.w; i++) if (bits & (1 << i)) this.set(x + i, y + j, c);
      }
      x += g.w + 1;
    }
    return x;
  }

  /** Ordered dither fill. Level 0 draws nothing and 16 fills the area. The pattern is fixed to the screen. */
  dith(x: number, y: number, w: number, h: number, c: number, lvl: number): void {
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const xx = x + i, yy = y + j;
        if (BAYER[(yy & 3) * 4 + (xx & 3)] < lvl) this.set(xx, yy, c);
      }
    }
  }
}
