// A quick look at volume two: plays the whole story a few times with each scripted player and prints chapters 7 to 9.
// Usage: node sim/act2.ts [seeds] [first chapter]
import '../src/game/data/index.ts';
import { ENC } from '../src/game/data/encounters.ts';
import { mkRecorder, runCampaign } from './campaign.ts';
import { PROFILES } from './profiles.ts';

const seeds = +(process.argv[2] ?? 6);
const from = +(process.argv[3] ?? 7);
const f1 = (n: number): string => n.toFixed(1);
const pct = (n: number): string => Math.round(n * 100) + '%';
const order = Object.keys(ENC);
const areas = ['verso1', 'verso2', 'heap1', 'heap2', 'founding'];

for (const p of PROFILES) {
  const rec = mkRecorder();
  const t0 = Date.now();
  let lv = 0, gr = 0;
  for (let k = 0; k < seeds; k++) { const s = runCampaign(p, k + 1, rec); lv += s.party.tare.lv; gr += s.grains; }
  console.log(`== ${p.name}: ${seeds} runs in ${((Date.now() - t0) / 1000).toFixed(0)} s. Tare ends at level ${f1(lv / seeds)} with ${Math.round(gr / seeds)} grains.`);
  const labels = [...rec.fights.keys()].filter((l) => {
    const m = /^c(\d)_/.exec(l);
    return m ? +m[1] >= from : from <= 7 && areas.includes(l);
  }).sort((a, b) => (order.indexOf(a) < 0 ? 999 : order.indexOf(a)) - (order.indexOf(b) < 0 ? 999 : order.indexOf(b)));
  for (const l of labels) {
    const rs = rec.fights.get(l) ?? [];
    const n = rs.length;
    const avg = (f: (r: (typeof rs)[number]) => number): number => rs.reduce((a, r) => a + f(r), 0) / n;
    const use: Record<string, number> = {};
    for (const r of rs) for (const k of Object.keys(r.use)) use[k] = (use[k] ?? 0) + r.use[k];
    const top = Object.entries(use).sort((a, b) => b[1] - a[1]).slice(0, 7).map(([k, v]) => k + ' ' + f1(v / n)).join(', ');
    console.log(`${l.padEnd(9)} n=${String(n).padStart(2)} win ${pct(avg((r) => +r.win)).padStart(4)} rounds ${f1(avg((r) => r.rounds)).padStart(4)} low ${pct(avg((r) => r.minHp)).padStart(4)} lost ${f1(avg((r) => r.lost))} stale ${avg((r) => +r.stale)} lvl ${f1((rec.levels.get(l) ?? [0]).reduce((a, b) => a + b, 0) / Math.max(1, (rec.levels.get(l) ?? [0]).length))} | ${top}`);
  }
}
