// Plays every sounding shaft with the scripted player and with a player who only holds Z.
// Usage: node tests/sound.test.ts
import { SHAFTS, build, pilot, startSnd, stepSnd, type SndIn } from '../src/game/sounding.ts';

let bad = 0;
const fail = (s: string): void => { bad++; console.log('FAIL: ' + s); };
const PAY: SndIn = { left: false, right: false, pay: true, reel: false, haul: false };

console.log('shaft      things  scripted: marks strands seconds   held Z: marks');
for (const id of Object.keys(SHAFTS)) {
  const sh = SHAFTS[id];
  if (sh.marks[2] !== sh.depth) fail(`${id}: the last mark is not the bottom`);
  const s = startSnd(sh);
  let n = 0;
  for (; n < 30000 && !s.done; n++) stepSnd(s, pilot(s));
  if (!s.done) fail(`${id}: the scripted player never finished`);
  // The first mark is the one the story can ask for, so the scripted player has to reach it.
  if (s.mark < 1) fail(`${id}: the scripted player missed the first mark`);
  const z = startSnd(sh);
  for (let k = 0; k < 30000 && !z.done; k++) stepSnd(z, PAY);
  // A player who only holds the key should not reach the bottom, or the shaft asks nothing.
  if (z.mark >= 3) fail(`${id}: holding the key reaches the bottom`);
  console.log(`${id.padEnd(10)}${String(build(sh).length).padStart(7)}${String(s.mark).padStart(17)}${String(s.strands).padStart(8)}${(n / 60).toFixed(0).padStart(8)}${String(z.mark).padStart(16)}`);
}
console.log(bad ? `sounding test failed: ${bad}` : 'sounding ok');
if (bad) process.exit(1);
