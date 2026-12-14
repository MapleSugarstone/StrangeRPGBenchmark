// Solves every puzzle room by search, replays the answer through the real game, and checks step back and start again.
// Usage: node tests/puzzle.test.ts [map id ...]
import '../src/game/data/index.ts';
import { MAPS } from '../src/game/data/world.ts';
import { Driver } from '../tools/driver.ts';
import { solve, describe } from '../tools/solve.ts';

/** Whether Tare has a weight of Tare's own in each room: 1 with the belt or the stone, 0 without. Act 2 rooms must work both ways. */
const OWN: Record<string, number[]> = { cache1: [1], cache2: [1], cache3: [1], cache4: [0], cache5: [0, 1], floatroom: [0], house12: [0], lastroom: [0] };
/** The fewest moves a room's answer may take. A shorter answer means the room has a way round its idea. */
const LEAST: Record<string, number> = { cache1: 28, cache2: 60, cache3: 24, cache4: 36, cache5: 44, floatroom: 30, house12: 30, lastroom: 30 };

let bad = 0;
const fail = (s: string): void => { bad++; console.log('FAIL: ' + s); };
const only = process.argv.slice(2);

for (const id of Object.keys(MAPS)) {
  const def = MAPS[id];
  if (!def.puzzle || (only.length && !only.includes(id))) continue;
  for (const own of OWN[id] ?? [0, 1]) {
    const t0 = Date.now();
    const ans = solve(id, 'a', own, 6000000);
    if (!ans.moves) { fail(`${id}: no answer with own weight ${own}${ans.capped ? ' (search stopped at its limit)' : ''}`); continue; }
    if (ans.moves.length < (LEAST[id] ?? 14)) fail(`${id}: answered in ${ans.moves.length} moves, under ${LEAST[id] ?? 14}`);
    // The same moves through the real field.
    const d = new Driver('shots');
    d.newGame();
    d.settle();
    const s = d.app.save;
    s.flags.tare_wt = own;
    s.flags[id + '_in'] = 1;
    d.f.enter(id, 'a');
    d.settle();
    const start = { x: d.f.me.x, y: d.f.me.y };
    d.play(ans.moves.slice(0, 3));
    const three = { x: d.f.me.x, y: d.f.me.y, n: d.f.carry.length };
    d.play(ans.moves.slice(3, 4));
    // One tap takes back one move.
    d.app.input.press('c'); d.step(3); d.app.input.release('c'); d.step(6); d.settle();
    if (d.f.me.x !== three.x || d.f.me.y !== three.y || d.f.carry.length !== three.n) fail(`${id}: step back did not undo one move`);
    d.play(ans.moves.slice(3));
    const goal = d.pt(def.puzzle);
    if (d.f.me.x !== goal.x || d.f.me.y !== goal.y) fail(`${id}: the answer ends at (${d.f.me.x},${d.f.me.y}) in the real game, not at the goal (${goal.x},${goal.y})`);
    // Start again puts Tare back at the door with empty hands, and the gate stays open.
    d.restart();
    if (d.f.me.x !== start.x || d.f.me.y !== start.y || d.f.carry.length) fail(`${id}: start again did not put the room back`);
    console.log(`${id} own ${own}: ${describe(id, 'a', ans.moves, own)}; ${ans.states} states searched, ${Date.now() - t0} ms`);
  }
}
console.log(bad ? `puzzle test failed: ${bad}` : 'puzzles ok');
if (bad) process.exit(1);
