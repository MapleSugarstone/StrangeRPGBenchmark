// Writes the cartridge art the benchmark's menu page shows: Tare at 8 by 8 on a clear background, and 160 by 160 screenshots.
// Usage: node tools/cart-art.ts <route shot dir> <out dir> <name=shot> ...   (the route's shots are 3 times size)
import zlib from 'node:zlib';
import fs from 'node:fs';
import path from 'node:path';
import '../src/game/data/index.ts';
import { RGB } from '../src/core/palette.ts';
import { sprite } from '../src/gfx/sprites.ts';

function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(zlib.crc32(body) >>> 0);
  return Buffer.concat([len, body, crc]);
}

/** Writes RGBA pixels as a PNG. */
function writeRgba(file: string, rgba: Uint8Array, w: number, h: number): void {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) Buffer.from(rgba.buffer, rgba.byteOffset + y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1);
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4);
  head[8] = 8; head[9] = 6;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}

/** Reads one of this project's own screenshots: 8-bit RGB, no row filters. */
function readShot(file: string): { w: number; h: number; rgb: Buffer } {
  const b = fs.readFileSync(file);
  const w = b.readUInt32BE(16), h = b.readUInt32BE(20);
  const parts: Buffer[] = [];
  for (let o = 8; o < b.length;) {
    const len = b.readUInt32BE(o);
    if (b.toString('ascii', o + 4, o + 8) === 'IDAT') parts.push(b.subarray(o + 8, o + 8 + len));
    o += 12 + len;
  }
  const raw = zlib.inflateSync(Buffer.concat(parts));
  const rgb = Buffer.alloc(w * h * 3);
  for (let y = 0; y < h; y++) raw.copy(rgb, y * w * 3, y * (w * 3 + 1) + 1, (y + 1) * (w * 3 + 1));
  return { w, h, rgb };
}

const [shots, out, ...picks] = process.argv.slice(2);
if (!shots || !out) { console.log('usage: node tools/cart-art.ts <route shot dir> <out dir> <name=shot> ...'); process.exit(1); }

// Tare three ways: with the belt, weightless (dotted), and with a weight of Tare's own (filled in). Cell 0 is clear.
const forms: [string, string, 'n' | 'd' | 's'][] = [['tare-hero', 'tare', 'n'], ['tare-hero-light', 'tare2', 'd'], ['tare-hero-heavy', 'tare2', 's']];
for (const [name, id, variant] of forms) {
  const s = sprite(id, variant, 0, 0);
  const rgba = new Uint8Array(8 * 8 * 4);
  for (let i = 0; i < 64; i++) {
    const c = s.d[i];
    if (!c) continue;
    const [r, g, bl] = RGB[c === 1 ? s.a : s.b];
    rgba.set([r, g, bl, 255], i * 4);
  }
  writeRgba(path.join(out, name + '.png'), rgba, 8, 8);
}

for (const p of picks) {
  const [name, shot] = p.split('=');
  const { w, h, rgb } = readShot(path.join(shots, shot + '.png'));
  const k = Math.round(w / 160);
  const rgba = new Uint8Array(160 * 160 * 4);
  for (let y = 0; y < 160; y++) for (let x = 0; x < 160; x++) {
    const o = ((y * k) * w + x * k) * 3;
    rgba.set([rgb[o], rgb[o + 1], rgb[o + 2], 255], (y * 160 + x) * 4);
  }
  if (h !== w) throw new Error(shot + ' is not square');
  writeRgba(path.join(out, name + '.png'), rgba, 160, 160);
}
console.log('wrote ' + (forms.length + picks.length) + ' files to ' + out);
