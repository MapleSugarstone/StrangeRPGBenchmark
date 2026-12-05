// Draws the cartridge art for the benchmark menu straight from the game's own drawing code.
// Usage: node dist-tools/art.js <output folder>
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { G, fresh } from '../game';
import { W, H, PAL, fb, cls } from '../gfx/screen';
import { stoneLook } from '../art/sprites';
import { drawField } from '../world/field';
import { CH } from '../world/chapters';
import { runBattle } from '../ui/battleview';
import { title } from '../ui/menus';

const out = path.resolve(process.argv[2] ?? 'shots');
fs.mkdirSync(out, { recursive: true });

const CRC = new Uint32Array(256);
for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; CRC[n] = c >>> 0; }
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function png(w: number, h: number, rgba: Uint8Array): Buffer {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) Buffer.from(rgba.buffer, rgba.byteOffset + y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1);
  const chunk = (type: string, data: Buffer): Buffer => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(body));
    return Buffer.concat([len, body, crc]);
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0);
  head.writeUInt32BE(h, 4);
  head[8] = 8;
  head[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

const rgb = (i: number): [number, number, number] => { const n = parseInt(PAL[i].slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };

function saveScreen(name: string): void {
  const px = new Uint8Array(W * H * 4);
  for (let i = 0; i < W * H; i++) { const [r, g, b] = rgb(fb[i]); px.set([r, g, b, 255], i * 4); }
  fs.writeFileSync(path.join(out, name), png(W, H, px));
  console.log(`wrote ${name}`);
}

/** One 8 by 8 form of the Stone on a clear background. */
function saveStone(name: string, look: Parameters<typeof stoneLook>[0]): void {
  const px = new Uint8Array(64 * 4);
  const { base, over } = stoneLook(look);
  for (const a of [base, ...over]) for (let i = 0; i < 64; i++) {
    const v = a.s[i];
    if (!v) continue;
    const [r, g, b] = v === 3 ? rgb(0) : rgb(a.c[v - 1]);
    px.set([r, g, b, 255], i * 4);
  }
  fs.writeFileSync(path.join(out, name), png(8, 8, px));
  console.log(`wrote ${name}`);
}

const plain = { jagged: false, small: false, lichen: false, cut: false, rust: false, band: false };
saveStone('erratic-hero.png', { ...plain, jagged: true });
saveStone('erratic-hero-worn.png', plain);
saveStone('erratic-hero-lichen.png', { ...plain, lichen: true, band: true });
saveStone('erratic-hero-cut.png', { ...plain, lichen: true, cut: true });
saveStone('erratic-hero-small.png', { ...plain, small: true });

/** Mark a walked path so the wake grows along it, one century a tile. */
function walk(tiles: [number, number][], startYear: number): number {
  const s = G.s;
  const m = CH[s.ch].maps[s.map];
  const vis = (s.visited[s.map] ??= {});
  const p = (s.path[s.map] ??= []);
  tiles.forEach(([x, y], i) => { vis[y * m.w + x] = startYear + i * 100; p.push(y * m.w + x); });
  return startYear + tiles.length * 100;
}

// The title.
G.s = fresh();
{ const t = title(); for (let i = 0; i < 3; i++) { G.frame++; t.next(); } }
saveScreen('erratic-title.png');

// Chapter 2: crossing the Wide on the bridge, with the wake along the bank.
G.s = fresh();
const s = G.s;
s.ch = 2; s.map = 'moor'; s.lee0 = 290; s.keeper = true; s.us = true;
s.names = ['warm', 'grandmother']; s.name = 'grandmother';
s.carvings = ['ring', 'cup', 'spiral']; s.slots = ['ring', 'cup', 'spiral']; s.acc = ['milk', 'raincup']; s.worn = ['milk', 'raincup'];
s.legend = 240; s.jar = 3; s.steps = 80;
s.seen.c2_council = 1; s.seen.c2_w1 = 1; s.seen.hint_topplers = 1; s.seen.hint_heir = 1;
const route: [number, number][] = [];
for (let y = 28; y >= 11; y--) route.push([15, y]);
for (let x = 15; x >= 10; x--) route.push([x, 10]);
s.year = walk(route, 5850) + 1900;
s.x = 9; s.y = 10;
drawField();
// A fight on the bank: let the scripted player take a few turns, then stop on the Stone's menu.
G.auto = 'competent';
const fight = runBattle('topplers');
let frames = 0;
while (frames++ < 5000) {
  G.frame++;
  if (fight.next().done) break;
  if (frames === 230) G.auto = '';
  if (frames > 230 && G.mode === 'bmenu') { G.frame++; fight.next(); break; }
}
saveScreen('erratic-fight.png');
G.auto = '';
s.flags.bridge = 1; s.flags.bank_x = 9;
s.year = walk([[9, 10], [9, 9]], s.year);
s.x = 9; s.y = 8;
G.frame = 0;
drawField();
saveScreen('erratic-bridge.png');

// Chapter 5: the long sit, with the warden's thorns and the ice on the heights.
G.s = fresh();
const t = G.s;
t.ch = 5; t.map = 'shoulder'; t.x = 10; t.y = 8; t.year = 112000; t.lee0 = 290;
t.us = true; t.count = true; t.countZero = 256000; t.steps = 400;
t.flags.sit = 13; t.flags.cut = 1; t.flags.icetop = 13;
cls(0);
drawField();
saveScreen('erratic-sit.png');
