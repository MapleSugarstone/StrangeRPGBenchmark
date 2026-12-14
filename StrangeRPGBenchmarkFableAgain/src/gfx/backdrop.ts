import { BAYER, W, H, type FB } from '../core/fb.ts';
import { DOWN } from '../core/palette.ts';
import { sprite } from './sprites.ts';

// What shows where a map has no tile: stars, the Lender, dust that rises, and the people it has called.
// Everything is drawn pixel for pixel on the game's own grid. Far things move less than the camera does.

function h32(n: number): number {
  n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d);
  n = Math.imul(n ^ (n >>> 12), 0x297a2d39);
  return (n ^ (n >>> 15)) >>> 0;
}

const STAR_COLORS = [24, 3, 3, 21, 21, 2, 23];

/** Radius of the Lender in the sky, by chapter. It is closer every chapter, and chapter 5 is inside it. */
const LENDER_R = [6, 6, 9, 14, 21, 0, 11];

/**
 * The Lender: a dark disc ruled like a ledger page. The second color is its rim.
 * The pattern is fixed to the disc, so it does not crawl when the camera moves.
 */
export function drawLender(fb: FB, cx: number, cy: number, r: number, rim = 17, body = 30): void {
  for (let y = -r; y <= r; y++) {
    if ((y & 3) === 3) continue;
    for (let x = -r; x <= r; x++) {
      const q = x * x + y * y;
      if (q > r * r) continue;
      if (q > (r - 1.5) * (r - 1.5)) { fb.set(cx + x, cy + y, rim); continue; }
      const lvl = 7 + Math.round((6 * (y + r)) / (2 * r));
      if (BAYER[(y & 3) * 4 + (x & 3)] < lvl) fb.set(cx + x, cy + y, body);
    }
  }
}

function stars(fb: FB, camX: number, camY: number, frame: number, n: number): void {
  const ox = camX >> 2, oy = camY >> 2;
  for (let i = 0; i < n; i++) {
    const h = h32(i * 7919 + 11);
    const x = (((h & 255) - ox) % 256 + 256) % 256;
    const y = ((((h >> 8) & 255) - oy) % 256 + 256) % 256;
    if (x >= W || y >= H) continue;
    const blink = ((frame + (h >> 16)) >> 5) % 9 === 0;
    const c = STAR_COLORS[(h >> 20) % STAR_COLORS.length];
    fb.set(x, y, blink ? DOWN[c] : c);
  }
}

/** Dust does not settle in this world. It goes up. */
function motes(fb: FB, frame: number, n: number, color: number): void {
  for (let i = 0; i < n; i++) {
    const h = h32(i * 131 + 5);
    const sp = 5 + (h & 7);
    const x = (h >> 4) % W;
    const y = H + 8 - (((frame / sp) | 0) + (h >> 12)) % (H + 16);
    fb.set(x, y, color);
  }
}

/** Two steps down every ramp: the color of a thing that is all weight. */
const SINK = DOWN.map((c) => DOWN[c]);

/** The Called: dotted people who rise through the sky, far off. */
function called(fb: FB, frame: number, n: number, camX: number): void {
  for (let k = 0; k < n; k++) {
    const period = 1500 + k * 370;
    const t = (frame + k * 613) % period;
    if (t > 700) continue;
    const cycle = Math.floor((frame + k * 613) / period);
    const h = h32(k * 977 + cycle * 31 + 3);
    const x = (((12 + (h % 136)) - (camX >> 3)) % W + W) % W;
    const y = H + 4 - (t >> 2);
    const sway = ((t >> 5) & 3) === 1 ? 1 : ((t >> 5) & 3) === 3 ? -1 : 0;
    fb.spr(sprite('folk:' + (h % 40), 'd', (h >> 8) & 3), x + sway, y, false, false, DOWN);
  }
}

/** What the Lender pays out: dark solid copies of the Called, coming down. */
function paidOut(fb: FB, frame: number, n: number, camX: number): void {
  for (let k = 0; k < n; k++) {
    const period = 1300 + k * 410;
    const t = (frame + k * 517) % period;
    if (t > 760) continue;
    const cycle = Math.floor((frame + k * 517) / period);
    const h = h32(k * 613 + cycle * 29 + 7);
    const x = (((10 + (h % 140)) - (camX >> 3)) % W + W) % W;
    fb.spr(sprite('folk:' + (h % 40), 's', (h >> 8) & 3), x, -10 + (t >> 2), false, false, SINK);
  }
}

function wisps(fb: FB, camX: number, camY: number, frame: number): void {
  for (let i = 0; i < 9; i++) {
    const h = h32(i * 53 + 9);
    const len = 18 + (h & 31);
    const x = ((((h >> 5) & 255) - (camX >> 1) - ((frame >> 5) % 256)) % 256 + 256) % 256 - 40;
    const y = ((((h >> 13) % 200) - (camY >> 1)) % 200 + 200) % 200 - 20;
    for (let j = 0; j < len; j++) {
      const edge = j < 4 || j > len - 5;
      if (!edge || (j & 1)) fb.set(x + j, y, 24);
      if (!edge && ((x + j) & 1)) fb.set(x + j, y + 1, 24);
      if (!edge && (j % 5 === 2)) fb.set(x + j, y - 1, 3);
    }
  }
}

function streaks(fb: FB, frame: number): void {
  for (let i = 0; i < 26; i++) {
    const h = h32(i * 211 + 1);
    const sp = 2 + (h & 3);
    const x = (h >> 3) % W;
    const y = H + 10 - ((frame * sp + (h >> 11)) % (H + 20));
    const len = 2 + ((h >> 20) & 3);
    for (let j = 0; j < len; j++) fb.set(x, y + j, j === 0 ? 2 : j < 2 ? 21 : 24);
  }
}

/**
 * Draws the sky for a map. kind: "sky" for open air, "drift" for the cloud layer, "fall" for the way down,
 * "deep" for inside the Lender. A chapter below zero leaves the Lender out.
 */
export function drawSky(fb: FB, kind: string, camX: number, camY: number, frame: number, ch: number, rim = 17): void {
  if (kind === 'deep') {
    motes(fb, frame, 30, 30);
    motes(fb, frame + 4000, 8, 17);
    return;
  }
  if (kind === 'heap') {
    // The far side. The Lender's back fills the top of the sky, and what it pays out comes down past the heap.
    stars(fb, camX, camY, frame, 36);
    drawLender(fb, 80 - (camX >> 4), -58 - (camY >> 4), 78, 9, 30);
    paidOut(fb, frame, 4, camX);
    motes(fb, frame, 10, 24);
    return;
  }
  if (kind === 'clear') {
    // After the page is struck there is no Lender to see and nothing is called up.
    stars(fb, camX, camY, frame, 90);
    motes(fb, frame, 14, 3);
    return;
  }
  if (kind === 'fall') {
    stars(fb, 0, -frame * 2, frame, 30);
    streaks(fb, frame);
    if (ch >= 0) drawLender(fb, 120, 18, LENDER_R[6], rim);
    return;
  }
  stars(fb, camX, camY, frame, kind === 'drift' ? 60 : 90);
  const r = ch < 0 ? 0 : LENDER_R[Math.min(6, ch)];
  if (r) drawLender(fb, 124 - (camX >> 4), 22 + r - (camY >> 4), r, rim);
  if (kind === 'drift') wisps(fb, camX, camY, frame);
  called(fb, frame, kind === 'drift' ? 5 : ch >= 2 ? 3 : 1, camX);
  motes(fb, frame, kind === 'drift' ? 26 : 14, 3);
}
