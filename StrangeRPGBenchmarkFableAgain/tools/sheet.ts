// Renders check sheets of the font, the tiles, and every registered sprite. Usage: node tools/sheet.ts <out dir>
import { FB, W, H } from '../src/core/fb.ts';
import { GENS, tileSprite } from '../src/gfx/tiles.ts';
import { sprite, spriteIds } from '../src/gfx/sprites.ts';
import { writePng } from './png.ts';

const out = process.argv[2] ?? 'shots';
const fb = new FB();

fb.clear(0);
const lines = [
  'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz', '0123456789 .,!?\'":;-+/()[]%=*<>_&#',
  'Up. Rope check. Belt on, chick.', 'The stone is warm. You are late.', 'By the Ninth Schedule of Upwardness!!',
  'Sixteen. One a year. Quit wriggling.', 'Weight 12/30  HP 48/60  +3  -14', 'jumpy quick fog vex glyph brawl',
  'Item: one child, unweighed.', '▸ Shoulder  ▾ ▴ ♥ ¤ • °',
];
lines.forEach((s, i) => fb.text(s, 2, 2 + i * 9, i % 2 ? 1 : 12));
writePng(out + '/sheet-font.png', fb.px, W, H, 4);

fb.clear(0);
const gens = Object.keys(GENS);
gens.forEach((g, i) => {
  const cx = (i % 9) * 18, cy = Math.floor(i / 9) * 18;
  for (let k = 0; k < 4; k++) fb.spr(tileSprite(g, 2 + (i % 5) * 4, 8 + (i % 4) * 4, k, 0), cx + (k % 2) * 8, cy + Math.floor(k / 2) * 8);
});
writePng(out + '/sheet-tiles.png', fb.px, W, H, 4);

try { await import('../src/game/data/index.ts'); } catch (e) { console.log('no game data yet: ' + (e as Error).message.split('\n')[0]); }
const ids = spriteIds();
for (let i = 0; i < 24; i++) ids.push('folk:' + i);
let page = 0;
for (let start = 0; start < ids.length; start += 60) {
  fb.clear(0);
  ids.slice(start, start + 60).forEach((id, i) => {
    const cx = (i % 4) * 40, cy = Math.floor(i / 4) * 10;
    const person = id.startsWith('folk:');
    (['n', 'h', 'd', 's'] as const).forEach((v, k) => fb.spr(sprite(id, person && k > 0 ? 'n' : v, person ? k : 0), cx + k * 9, cy));
  });
  writePng(out + '/sheet-sprites' + page++ + '.png', fb.px, W, H, 4);
}
console.log('sheets written to ' + out + ', ' + ids.length + ' sprites');
