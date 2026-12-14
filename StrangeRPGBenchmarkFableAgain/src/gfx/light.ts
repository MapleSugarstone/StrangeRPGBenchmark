import { BAYER, W, H, type FB } from '../core/fb.ts';

// Light is counted per tile and darkness is dithered per pixel. A tile is glaring, lit, dim, or dark, and each
// level swaps the tile's two colors for others on the same ramps, so a tile never shows more than black and two colors.

/** A light source. Position and radius are in tiles, and x and y name the center of the source. */
export interface Light { x: number; y: number; r: number; s: number }

/** Light below this starts to dither toward black. */
const DARK = 0.42;

export class LightMap {
  w: number;
  h: number;
  amb: number;
  /** 0 dims along each ramp, 1 is night. */
  tint: number;
  cur: Float32Array;
  private base: Float32Array;
  private opaque: Uint8Array;
  private fixed: Light[];
  private dynKey = '';

  constructor(w: number, h: number, opaque: Uint8Array, amb: number, tint: number, fixed: Light[]) {
    this.w = w; this.h = h; this.opaque = opaque; this.amb = amb; this.tint = tint; this.fixed = fixed;
    this.base = new Float32Array(w * h);
    this.cur = new Float32Array(w * h);
    this.rebuild();
  }

  setAmbient(amb: number, tint: number): void {
    if (amb === this.amb && tint === this.tint) return;
    this.amb = amb; this.tint = tint;
    this.rebuild();
  }

  private rebuild(): void {
    this.base.fill(this.amb);
    for (const l of this.fixed) this.add(this.base, l);
    this.cur.set(this.base);
    this.dynKey = '';
  }

  /** True when nothing solid stands between the light and the middle of a tile. */
  private sees(lx: number, ly: number, cx: number, cy: number): boolean {
    const tx = cx + 0.5, ty = cy + 0.5;
    const dx = tx - lx, dy = ty - ly;
    const n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) * 2);
    const sx = Math.floor(lx), sy = Math.floor(ly);
    for (let i = 1; i < n; i++) {
      const x = Math.floor(lx + (dx * i) / n), y = Math.floor(ly + (dy * i) / n);
      if ((x === cx && y === cy) || (x === sx && y === sy)) continue;
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) continue;
      if (this.opaque[y * this.w + x]) return false;
    }
    return true;
  }

  private add(to: Float32Array, l: Light): void {
    const r = Math.ceil(l.r);
    const x0 = Math.max(0, Math.floor(l.x) - r), x1 = Math.min(this.w - 1, Math.floor(l.x) + r);
    const y0 = Math.max(0, Math.floor(l.y) - r), y1 = Math.min(this.h - 1, Math.floor(l.y) + r);
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dx = x + 0.5 - l.x, dy = y + 0.5 - l.y;
        const q = (dx * dx + dy * dy) / (l.r * l.r);
        if (q >= 1 || !this.sees(l.x, l.y, x, y)) continue;
        to[y * this.w + x] += l.s * (1 - q) * (1 - q);
      }
    }
  }

  /** Lights that move. They are added again only when one of them has moved a quarter tile. */
  setMoving(lights: Light[]): void {
    let key = '';
    for (const l of lights) key += Math.round(l.x * 4) + ',' + Math.round(l.y * 4) + ',' + l.r + ',' + l.s + ';';
    if (key === this.dynKey) return;
    this.dynKey = key;
    this.cur.set(this.base);
    for (const l of lights) this.add(this.cur, l);
  }

  at(cx: number, cy: number): number {
    if (cx < 0 || cy < 0 || cx >= this.w || cy >= this.h) return this.amb;
    return this.cur[cy * this.w + cx];
  }

  /** Light level of a tile: 3 glare, 2 lit, 1 dim, 0 dark. */
  level(cx: number, cy: number): number {
    const l = this.at(cx, cy);
    return l >= 1.55 ? 3 : l >= 0.78 ? 2 : l >= 0.45 ? 1 : 0;
  }

  /** Dithers the screen toward black where light is low. The pattern is fixed to the map, so it does not crawl. */
  darken(fb: FB, camX: number, camY: number): void {
    const px = fb.px;
    for (let y = 0; y < H; y++) {
      const wy = y + camY;
      const gy = (wy - 4) / 8;
      const j0 = Math.floor(gy), ty = gy - j0;
      for (let x = 0; x < W; x++) {
        const wx = x + camX;
        const gx = (wx - 4) / 8;
        const i0 = Math.floor(gx), tx = gx - i0;
        const a = this.at(i0, j0), b = this.at(i0 + 1, j0), c = this.at(i0, j0 + 1), d = this.at(i0 + 1, j0 + 1);
        if (a >= DARK && b >= DARK && c >= DARK && d >= DARK) continue;
        const l = (a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + d * tx) * ty;
        if (l >= DARK) continue;
        if (BAYER[(wy & 3) * 4 + (wx & 3)] < ((DARK - l) / DARK) * 17) px[y * W + x] = 0;
      }
    }
  }
}
