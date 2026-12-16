// Render helpers: draw sprites and text into the 240x240 canvas context.
import type { Sprite, Palette } from "./sprites.ts";

export const TILE = 8;
export const VIEW = 240; // logical square size: 30x30 tiles

export function drawSprite(
  ctx: CanvasRenderingContext2D,
  s: Sprite,
  pal: Palette,
  px: number,
  py: number,
  scale = 1,
) {
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const v = s[y * 8 + x];
      if (v < 0) continue;
      ctx.fillStyle = pal[v];
      ctx.fillRect(px + x * scale, py + y * scale, scale, scale);
    }
  }
}

// Pixel font: 4x6 glyphs on a 5x7 advance — readable at 240px while staying
// inside the pixel aesthetic. Each glyph: 6 rows of 4-bit masks (bit 3 = left).
const FONT: Record<string, number[]> = {
  A: [0b0110, 0b1001, 0b1001, 0b1111, 0b1001, 0b1001],
  B: [0b1110, 0b1001, 0b1110, 0b1001, 0b1001, 0b1110],
  C: [0b0110, 0b1001, 0b1000, 0b1000, 0b1001, 0b0110],
  D: [0b1110, 0b1001, 0b1001, 0b1001, 0b1001, 0b1110],
  E: [0b1111, 0b1000, 0b1110, 0b1000, 0b1000, 0b1111],
  F: [0b1111, 0b1000, 0b1110, 0b1000, 0b1000, 0b1000],
  G: [0b0110, 0b1001, 0b1000, 0b1011, 0b1001, 0b0110],
  H: [0b1001, 0b1001, 0b1111, 0b1001, 0b1001, 0b1001],
  I: [0b1110, 0b0100, 0b0100, 0b0100, 0b0100, 0b1110],
  J: [0b0011, 0b0001, 0b0001, 0b1001, 0b1001, 0b0110],
  K: [0b1001, 0b1010, 0b1100, 0b1010, 0b1001, 0b1001],
  L: [0b1000, 0b1000, 0b1000, 0b1000, 0b1000, 0b1111],
  M: [0b1001, 0b1111, 0b1111, 0b1001, 0b1001, 0b1001],
  N: [0b1001, 0b1101, 0b1111, 0b1011, 0b1001, 0b1001],
  O: [0b0110, 0b1001, 0b1001, 0b1001, 0b1001, 0b0110],
  P: [0b1110, 0b1001, 0b1001, 0b1110, 0b1000, 0b1000],
  Q: [0b0110, 0b1001, 0b1001, 0b1011, 0b0110, 0b0001],
  R: [0b1110, 0b1001, 0b1001, 0b1110, 0b1010, 0b1001],
  S: [0b0111, 0b1000, 0b0110, 0b0001, 0b1001, 0b0110],
  T: [0b1110, 0b0100, 0b0100, 0b0100, 0b0100, 0b0100],
  U: [0b1001, 0b1001, 0b1001, 0b1001, 0b1001, 0b0110],
  V: [0b1001, 0b1001, 0b1001, 0b1001, 0b0110, 0b0110],
  W: [0b1001, 0b1001, 0b1001, 0b1111, 0b1111, 0b1001],
  X: [0b1001, 0b1001, 0b0110, 0b0110, 0b1001, 0b1001],
  Y: [0b1001, 0b1001, 0b0110, 0b0100, 0b0100, 0b0100],
  Z: [0b1111, 0b0001, 0b0010, 0b0100, 0b1000, 0b1111],
  "0": [0b0110, 0b1001, 0b1011, 0b1101, 0b1001, 0b0110],
  "1": [0b0100, 0b1100, 0b0100, 0b0100, 0b0100, 0b1110],
  "2": [0b1110, 0b0001, 0b0010, 0b0100, 0b1000, 0b1111],
  "3": [0b1110, 0b0001, 0b0110, 0b0001, 0b1001, 0b0110],
  "4": [0b1001, 0b1001, 0b1111, 0b0001, 0b0001, 0b0001],
  "5": [0b1111, 0b1000, 0b1110, 0b0001, 0b1001, 0b0110],
  "6": [0b0110, 0b1000, 0b1110, 0b1001, 0b1001, 0b0110],
  "7": [0b1111, 0b0001, 0b0010, 0b0100, 0b0100, 0b0100],
  "8": [0b0110, 0b1001, 0b0110, 0b1001, 0b1001, 0b0110],
  "9": [0b0110, 0b1001, 0b1001, 0b0111, 0b0001, 0b0110],
  " ": [0, 0, 0, 0, 0, 0],
  ".": [0, 0, 0, 0, 0b0100, 0b0100],
  ",": [0, 0, 0, 0, 0b0100, 0b1000],
  "!": [0b0100, 0b0100, 0b0100, 0b0100, 0, 0b0100],
  "?": [0b1110, 0b0001, 0b0110, 0b0100, 0, 0b0100],
  "'": [0b0100, 0b0100, 0, 0, 0, 0],
  "-": [0, 0, 0b1110, 0, 0, 0],
  ":": [0, 0b0100, 0, 0, 0b0100, 0],
  "/": [0b0001, 0b0001, 0b0010, 0b0100, 0b1000, 0b1000],
  "+": [0, 0b0100, 0b1110, 0b0100, 0, 0],
  "%": [0b1001, 0b0001, 0b0010, 0b0100, 0b1000, 0b1001],
  "'s": [0, 0, 0, 0, 0, 0],
  "—": [0, 0, 0b1110, 0, 0, 0],
  "…": [0, 0, 0, 0, 0b1010, 0b1010],
};

export function textWidth(t: string, scale = 1): number {
  return t.length * 5 * scale - scale;
}

export function drawText(
  ctx: CanvasRenderingContext2D,
  t: string,
  px: number,
  py: number,
  color = "#e8e8f0",
  scale = 1,
) {
  ctx.fillStyle = color;
  const up = t.toUpperCase();
  for (let i = 0; i < up.length; i++) {
    const g = FONT[up[i]];
    if (!g) continue;
    for (let ry = 0; ry < 6; ry++) {
      for (let rx = 0; rx < 4; rx++) {
        if (g[ry] & (1 << (3 - rx))) {
          ctx.fillRect(px + i * 5 * scale + rx * scale, py + ry * scale, scale, scale);
        }
      }
    }
  }
}

export function wrapText(t: string, maxChars: number): string[] {
  const words = t.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    if (cur.length === 0) cur = w;
    else if (cur.length + 1 + w.length <= maxChars) cur += " " + w;
    else { lines.push(cur); cur = w; }
    while (cur.length > maxChars) { lines.push(cur.slice(0, maxChars)); cur = cur.slice(maxChars); }
  }
  if (cur) lines.push(cur);
  return lines;
}

export function drawBar(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number,
  frac: number, fg: string, bg = "#1a1a22",
) {
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fg;
  ctx.fillRect(x, y, Math.max(0, Math.round(w * Math.max(0, Math.min(1, frac)))), h);
}

// Dithered vignette: darkens the screen edges in checkerboard rings for an
// old-console fade-to-black. Integer pixels only (no alpha blending), per the
// no-mixel rule. `strength` 0..1 scales how many rings are drawn.
export function vignette(g: CanvasRenderingContext2D, strength = 1, color = "#050508") {
  const rings = strength >= 0.66 ? 3 : strength >= 0.33 ? 2 : 1;
  const mods = [2, 4, 8]; // checker density per ring (outer -> inner)
  const band = 6; // px wide per ring
  g.fillStyle = color;
  // checker(x, y, mod): draw a pixel when (x + y) % mod === 0
  const put = (x: number, y: number, mod: number) => { if ((x + y) % mod === 0) g.fillRect(x, y, 1, 1); };
  for (let r = 0; r < rings; r++) {
    const mod = mods[r];
    const inset = r * band;
    const far = 240 - inset - band; // inner edge of this band
    // top + bottom bands (full width between side insets)
    for (let x = inset; x < 240 - inset; x++) {
      for (let y = inset; y < inset + band; y++) put(x, y, mod);
      for (let y = far; y < 240 - inset; y++) put(x, y, mod);
    }
    // left + right bands (between the top/bottom bands)
    for (let y = inset + band; y < far; y++) {
      for (let x = inset; x < inset + band; x++) put(x, y, mod);
      for (let x = far; x < 240 - inset; x++) put(x, y, mod);
    }
  }
}

// Dithered full-screen mood tint: a sparse checkerboard of `color` over the whole
// square. `density` 0..1 picks the checker modulus (lower density = larger mod =
// fewer tinted pixels). Integer pixels only, honoring the no-mixel rule.
export function ditherTint(g: CanvasRenderingContext2D, color: string, density = 0.25) {
  const mod = density >= 0.5 ? 2 : density >= 0.25 ? 3 : 4;
  g.fillStyle = color;
  for (let y = 0; y < 240; y++) {
    for (let x = 0; x < 240; x++) {
      if ((x + y) % mod === 0) g.fillRect(x, y, 1, 1);
    }
  }
}