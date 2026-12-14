// Replays one boss from saved parties and compares players.
// Usage: node sim/lab.ts <encounter> [campaign seeds, comma list] [fights] [--until N] [--from boss] [--add member]
// --from takes the party as it stood at another boss. --add puts one more member on the line.
import '../src/game/data/index.ts';
import { addMember, partyInits } from '../src/game/party.ts';
import type { Save } from '../src/game/types.ts';
import { mkRecorder, runCampaign, simFight, type Profile, type Result } from './campaign.ts';
import { basic, competent, expert, novice, searcher, type Policy } from './policy.ts';
import { MECH, PROFILES } from './profiles.ts';

const args = process.argv.slice(2);
const enc = args[0];
const seeds = (args[1] && !args[1].startsWith('--') ? args[1] : '1,2,3').split(',').map(Number);
const fights = +(args[2] && !args[2].startsWith('--') ? args[2] : 6);
const ui = args.indexOf('--until');
const until = ui >= 0 ? +args[ui + 1] : 9;
const ch = +(/^c(\d)_/.exec(enc)?.[1] ?? 7);
const ai = args.indexOf('--add');
const extra = ai >= 0 ? args[ai + 1] : '';
const fi = args.indexOf('--from');
const from = fi >= 0 ? args[fi + 1] : enc;
const f1 = (n: number): string => n.toFixed(1);
const pct = (n: number): string => Math.round(n * 100) + '%';
const mean = (a: number[]): number => (a.length ? a.reduce((p, q) => p + q, 0) / a.length : 0);

function line(name: string, rs: Result[]): string {
  const won = rs.filter((r) => r.win);
  const use: Record<string, number> = {};
  for (const r of rs) for (const k of Object.keys(r.use)) use[k] = (use[k] ?? 0) + r.use[k];
  const top = Object.entries(use).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => k + ' ' + f1(v / rs.length)).join(', ');
  return `  ${name.padEnd(10)} win ${pct(mean(rs.map((r) => +r.win))).padStart(4)} rounds ${f1(mean(rs.map((r) => r.rounds))).padStart(4)} taken ${pct(mean(won.map((r) => r.taken))).padStart(4)} low ${pct(mean(won.map((r) => r.minHp))).padStart(4)} one ${pct(mean(won.map((r) => r.minOne))).padStart(4)} lost ${f1(mean(rs.map((r) => r.lost)))} stale ${f1(mean(rs.map((r) => +r.stale)))} | ${top}`;
}

const pols: [string, Policy][] = [
  ['basic', basic],
  ['expert', expert],
  ['ablate', searcher({ depth: 90, runs: 2, items: true, banned: new Set(MECH[ch].ban) })],
];
const who: Record<string, Policy> = { novice, competent, expert };

for (const p of PROFILES) {
  const all: Record<string, Result[]> = {};
  for (const seed of seeds) {
    const rec = mkRecorder();
    runCampaign(p as Profile, seed, rec, until);
    const s = rec.snaps.get(from) as Save;
    if (!s) continue;
    if (extra && !s.roster.includes(extra)) { addMember(s, extra, s.party.tare.lv - 1); if (!s.active.includes(extra)) s.active.push(extra); }
    if (seed === seeds[0]) console.log(`== ${p.name}: ` + partyInits(s).map((u) => `${u.name} lv${s.party[u.def]?.lv ?? '?'} hp${u.hp} pow${u.pow} grd${u.grd} wt${u.wt}/${u.cap} {${(u.traits ?? []).join(',')}}`).join(' | '));
    const run = (name: string, pol: Policy): void => {
      for (let i = 0; i < fights; i++) (all[name] ??= []).push(simFight(s, enc, pol, 1000 + i * 31 + seed * 7).r);
    };
    run('self', who[p.name]);
    if (p.name === 'expert') for (const [n, pol] of pols) if (n !== 'expert') run(n, pol);
  }
  for (const k of Object.keys(all)) console.log(line(k, all[k]));
}
