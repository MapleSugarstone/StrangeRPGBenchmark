// Renders maps into one picture, four to a sheet, without playing to them.
// Usage: node tools/look.ts <out.png> <map[:point][@night][+ch]> ...   (night is 0 to 8, ch sets the chapter)
import { App } from '../src/app.ts';
import { memoryPlatform } from '../src/core/platform.ts';
import { W, H } from '../src/core/fb.ts';
import '../src/game/data/index.ts';
import { MAPS } from '../src/game/data/world.ts';
import { newSave } from '../src/game/party.ts';
import { Field } from '../src/game/world/field.ts';
import { loadMap } from '../src/game/world/map.ts';
import { writePng } from './png.ts';

const [out, ...specs] = process.argv.slice(2);
const cols = specs.length > 1 ? 2 : 1, rows = Math.ceil(specs.length / cols);
const sheet = new Uint8Array(W * cols * H * rows);
specs.forEach((spec, k) => {
  const m = /^([a-z0-9]+)(?::([^@+]+))?(?:@(\d+))?(?:\+(\d))?$/i.exec(spec);
  if (!m || !MAPS[m[1]]) throw new Error('unknown map in ' + spec);
  const app = new App(memoryPlatform());
  app.save = newSave();
  app.save.ch = +(m[4] ?? 1);
  const f = new Field(app);
  app.push(f);
  const lm = loadMap(MAPS[m[1]]);
  let at: string | { x: number; y: number } = m[2] ?? '';
  if (/^\d+,\d+$/.test(String(at))) { const [x, y] = String(at).split(',').map(Number); at = { x, y }; }
  if (!at) at = Object.keys(lm.pts)[0] ?? { x: 1, y: 1 };
  const fa = f as unknown as { enter(map: string, at: unknown, dir?: number, first?: boolean): void; frames: unknown[]; dark: number; relight(): void; bannerT: number };
  fa.enter(m[1], at, 0, true);
  fa.frames.length = 0;
  fa.bannerT = 0;
  if (m[3]) { fa.dark = +m[3]; fa.relight(); }
  for (let i = 0; i < 40; i++) app.tick();
  app.draw();
  const ox = (k % cols) * W, oy = Math.floor(k / cols) * H;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) sheet[(oy + y) * W * cols + ox + x] = app.fb.px[y * W + x];
});
writePng(out, sheet, W * cols, H * rows, 2);
console.log('wrote ' + out);
