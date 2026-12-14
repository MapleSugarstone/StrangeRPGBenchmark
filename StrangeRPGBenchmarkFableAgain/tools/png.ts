import zlib from 'node:zlib';
import fs from 'node:fs';
import path from 'node:path';
import { RGB } from '../src/core/palette.ts';

function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(zlib.crc32(body) >>> 0);
  return Buffer.concat([len, body, crc]);
}

/** Writes an indexed framebuffer as a PNG, scaled up by a whole number. */
export function writePng(file: string, px: Uint8Array, w: number, h: number, scale = 3): void {
  const W2 = w * scale, H2 = h * scale;
  const raw = Buffer.alloc((W2 * 3 + 1) * H2);
  for (let y = 0; y < H2; y++) {
    const row = y * (W2 * 3 + 1);
    const sy = Math.floor(y / scale);
    for (let x = 0; x < W2; x++) {
      const c = RGB[px[sy * w + Math.floor(x / scale)]] ?? RGB[0];
      const o = row + 1 + x * 3;
      raw[o] = c[0]; raw[o + 1] = c[1]; raw[o + 2] = c[2];
    }
  }
  const head = Buffer.alloc(13);
  head.writeUInt32BE(W2, 0); head.writeUInt32BE(H2, 4);
  head[8] = 8; head[9] = 2;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0)),
  ]));
}
