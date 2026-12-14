// Saves screenshots of moments the route passes through too fast to see: a choice, a tip, a long line, a note.
// Usage: node tools/peek.ts [shot dir]
import { Driver } from './driver.ts';
import { BattleScene } from '../src/game/ui/battle.ts';

const d = new Driver(process.argv[2] ?? 'shots');
d.newGame();
const want = new Set(['choice', 'tip', 'note', 'long']);
for (let i = 0; i < 60000 && want.size; i++) {
  const f = d.field;
  const top = d.app.top;
  if (top instanceof BattleScene) {
    if (top.phase === 'tips' && want.has('tip')) { d.step(2); d.shot('peek-tip'); want.delete('tip'); }
    if (top.phase === 'tips') d.tap('a');
    else if (top.phase === 'cmd') break;
    else d.step(1);
    continue;
  }
  if (!f) break;
  const a = f as unknown as { noteT: number; box: { pages: string[][]; page: number; shown: number } | null };
  if (f.choice) {
    if (want.has('choice')) { d.step(2); d.shot('peek-choice'); want.delete('choice'); }
    d.tap('a');
    continue;
  }
  if (a.box) {
    const lines = a.box.pages[a.box.page];
    if (want.has('long') && lines.length >= 3) { d.step(120); d.shot('peek-long'); want.delete('long'); }
    d.tap('a');
    continue;
  }
  if (a.noteT > 0 && want.has('note')) { d.shot('peek-note'); want.delete('note'); }
  if (d.idle()) {
    // Walk the chapter 1 opening far enough to reach the first tips.
    if (d.flag('p3') === 0) { d.toPt('x'); d.settle(); d.use('1'); d.use('2'); d.use('3'); }
    else if (f.m.def.id === 'settle') d.use('o');
    else if (f.m.def.id === 'sounding1') d.toPt('m');
    else break;
    continue;
  }
  d.step(1);
}
console.log('left: ' + [...want].join(',') + ' at ' + d.where());
