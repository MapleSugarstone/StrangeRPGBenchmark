// Tries draft puzzle rooms against the solver before they go into a chapter file.
// Usage: node tools/try-room.ts <rooms.json> [room id ...]   Set SHOW=1 to print the answers.
// The file holds a list of { id, rows, own?: number[], cap? }. In a draft, s is the start and g is the goal.
import fs from 'node:fs';
import { MAPS } from '../src/game/data/world.ts';
import { solve, describe } from './solve.ts';

/** One legend for every draft, so a layout can be tried before it gets a theme. */
export const DRAFT =
  '#:rock,3,2,s .:floor,28,13 ~:gap,13,3,s o:floor,28,13,/stone1 8:floor,28,13,/stone2 @:floor,28,13,/stone3 ' +
  '1:floor,28,13,/crate1 2:floor,28,13,/crate2 3:floor,28,13,/crate3 f:floor,28,13,/float ' +
  '_:plate,2,8,/plate11 =:gate,2,9,s/gate1 ;:plate,2,6,/plate22 +:gate,2,6,s/gate2 !:plate,2,8,/latch11 ' +
  '%:plank,7,20,/thin0 $:plank,7,20,/thin1 ^:windu,12,1,/wind2 v:windd,12,1,/wind2 <:windl,12,1,/wind2 >:windr,12,1,/wind2 ' +
  'a:pan,2,8,/pan3 G:gate,2,12,s/gate3 b:pan,2,8,/pan4 J:gate,2,12,s/gate4 T:terminal,2,8,s/loan13 U:terminal,2,6,s/loan22 *:crate,2,7,s/pile1 p:plate,2,6,/plate33';

const [file, ...only] = process.argv.slice(2);
const rooms = JSON.parse(fs.readFileSync(file, 'utf8')) as { id: string; rows: string[]; own?: number[]; cap?: number }[];
for (const r of rooms) {
  if (only.length && !only.includes(r.id)) continue;
  MAPS[r.id] = { id: r.id, name: r.id, base: '.', tiles: DRAFT, rows: r.rows, puzzle: 'g', chests: { x: 'grains:1' } };
  for (const own of r.own ?? [0]) {
    const t0 = Date.now();
    const a = solve(r.id, 's', own, r.cap ?? 1500000);
    console.log(`${r.id} own=${own}: ${a.moves ? describe(r.id, 's', a.moves, own) : a.capped ? 'CAPPED' : 'NO ANSWER'}; ${a.states} states, ${Date.now() - t0} ms`);
    if (a.moves && process.env.SHOW) console.log('  ' + a.moves.join(' '));
  }
}
