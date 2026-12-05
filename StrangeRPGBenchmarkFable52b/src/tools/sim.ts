// Balance tool. Plays every fight in story order with scripted players and writes Notes/sim-fights.md.
// Usage: node dist-tools/sim.js [--seeds 40] [--spread] [--only id]
// Progress goes to Notes/sim-progress.json. Create Notes/sim-stop to end early with a partial report.
import fs from 'node:fs';
import path from 'node:path';
import { start, run, act, legal, clone, stone, type Battle, type Loadout, type Action } from '../rules/battle';
import { FIGHTS, type FightDef } from '../rules/fights';
import { playOut, choose, valueOf, type Profile } from '../rules/policy';
import { levelFor, storyAt, type Choices } from '../rules/progress';

const args = process.argv.slice(2);
const arg = (name: string, d: string): string => { const i = args.indexOf(name); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const SEEDS = Number(arg('--seeds', '40'));
const ONLY = arg('--only', '');
const SPREAD = args.includes('--spread');
const notes = path.resolve('Notes');
fs.mkdirSync(notes, { recursive: true });
const progressFile = path.join(notes, 'sim-progress.json');
const stopFile = path.join(notes, 'sim-stop');
const t0 = Date.now();
let lastWrite = 0;
let stopped = false;

function progress(done: number, total: number, note: string): void {
  if (fs.existsSync(stopFile)) stopped = true;
  const now = Date.now();
  if (now - lastWrite < 2000 && done < total) return;
  lastWrite = now;
  const el = (now - t0) / 1000;
  fs.writeFileSync(progressFile, JSON.stringify({ done, total, elapsedSec: Math.round(el), etaSec: done ? Math.round((el / done) * (total - done)) : null, note }));
}

const PREF: Record<string, string[]> = {
  novice: [],
  competent: ['cup', 'ring', 'tag', 'law', 'spiral', 'row', 'steps', 'thorn'],
  expert: ['cup', 'law', 'tag', 'thorn', 'spiral', 'row', 'steps', 'ring'],
};

function nameFor(profile: Profile, names: string[], def: FightDef): string {
  if (!names.length) return '';
  if (profile === 'novice') return names[names.length - 1];
  const meter = def.id === 'walkers' || def.id === 'seaters' || def.id === 'foundation' || def.id === 'carrier';
  if (meter && names.includes('refuser')) return 'refuser';
  if (names.includes('quick')) return 'quick';
  if (names.includes('mark')) return 'mark';
  if (names.includes('grandmother')) return profile === 'endure' ? 'grandmother' : names[names.length - 1];
  return names[names.length - 1];
}

interface Carry { legend: number; lessons: string[]; frac: number }

function loadoutFor(def: FightDef, profile: Profile, carry: Carry, choices: Choices, rng: () => number): Loadout {
  const s = storyAt(def.id, choices);
  const base = profile === 'novice' ? 'novice' : profile === 'competent' ? 'competent' : 'expert';
  const pref = PREF[base];
  const carv = s.carvings.slice().sort((a, b) => (pref.length ? pref.indexOf(a) - pref.indexOf(b) : 0)).slice(0, s.slots);
  const lootPref = base === 'novice' ? s.loot : ['bands', 'collar', 'milk', 'pin', 'antenna'].filter((x) => s.loot.includes(x));
  const againYears = s.again ? (base === 'expert' && def.boss ? 30 : Math.floor(rng() * 1200)) : null;
  return {
    lv: levelFor(carry.legend).lv, massFrac: s.camp ? 1 : Math.min(1, carry.frac + 0.3), name: nameFor(profile, s.names, def),
    carvings: carv, passives: s.passives, accretions: lootPref.slice(0, 2), deep: [],
    keeper: s.keeper || !!def.quickTime, us: s.us, count: s.count,
    lessons: carry.lessons.slice(), tradition: 'harry', jar: s.keeper || def.quickTime ? 2 : 0,
    quicken: s.quicken, again: againYears, losses: 0, lessonsOn: !def.quickTime && def.id !== 'flakers',
  };
}

function mulberry(seed: number): () => number {
  let a = seed | 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
}

interface Row {
  fight: string; profile: string; n: number; win: number; pushed: number; stalled: number; minFrac: number; turns: number; years: number;
  variety: number; leads: number; quickens: number; dread: number; grace: number; illegal: number; lv: number; endFrac: number;
}

function runFight(def: FightDef, profile: Profile, carry: Carry, choices: Choices, seeds: number): { row: Row; lessons: string[]; frac: number } {
  const row: Row = { fight: def.id, profile, n: seeds, win: 0, pushed: 0, stalled: 0, minFrac: 0, turns: 0, years: 0, variety: 0, leads: 0, quickens: 0, dread: 0, grace: 0, illegal: 0, lv: 0, endFrac: 0 };
  let lessons = carry.lessons;
  let fracSum = 0;
  for (let s = 0; s < seeds; s++) {
    const rng = mulberry(s * 7919 + def.id.length * 131 + profile.length);
    const load = loadoutFor(def, profile, carry, choices, rng);
    row.lv = load.lv;
    const b = start(def, load, 1000 + s * 101);
    if (!playOut(b, profile)) row.illegal++;
    if (b.over === 'win') row.win++;
    if (b.over === 'pushed') row.pushed++;
    if (b.stalled) row.stalled++;
    row.minFrac += b.stats.minFrac;
    row.turns += b.stats.stoneTurns;
    row.years += b.t;
    row.variety += Object.keys(b.stats.acts).length;
    row.leads += b.stats.leads;
    row.quickens += b.stats.quickens;
    row.dread += b.dread;
    row.grace += b.grace;
    const f = b.over === 'win' ? stone(b).mass / b.baseMax : 0.5;
    fracSum += f;
    if (s === 0) lessons = b.lessons.slice();
  }
  for (const k of ['minFrac', 'turns', 'years', 'variety', 'leads', 'quickens', 'dread', 'grace'] as const) row[k] /= seeds;
  row.endFrac = fracSum / seeds;
  return { row, lessons, frac: fracSum / seeds };
}

/** How many of the Stone's options are close to the best one, by rollout. */
function spreadOf(def: FightDef, carry: Carry, choices: Choices): { options: number; fallBest: number; samples: number; top: string } {
  const bestKeys: Record<string, number> = {};
  let options = 0;
  let fallBest = 0;
  let samples = 0;
  for (let s = 0; s < 6; s++) {
    const rng = mulberry(s * 31 + 5);
    const b = start(def, loadoutFor(def, 'expert', carry, choices, rng), 500 + s * 17);
    run(b);
    let turn = 0;
    let guard = 0;
    while (!b.over && b.pending && ++guard < 2000) {
      const p = b.pending;
      if (p.type === 'turn' && b.units[p.unit].kind === 'stone' && turn++ % 2 === 1 && samples < 400) {
        const groups = new Map<string, Action>();
        for (const a of legal(b)) {
          if (a.a === 'tradition' || a.a === 'quicken' || a.a === 'icefall') continue;
          const key = a.a === 'carve' ? `carve:${a.id}` : a.a === 'fall' ? `fall:${b.units[a.target].kind}:${b.units[a.target].line}` : a.a;
          if (!groups.has(key)) groups.set(key, a);
        }
        const vals: [string, number][] = [];
        for (const [key, a] of groups) {
          let v = 0;
          for (let r = 0; r < 4; r++) {
            const c = clone(b);
            c.seed = (c.seed + r * 7717) | 0;
            c.log = [];
            if (!act(c, a)) continue;
            playOut(c, 'competent');
            v += valueOf(c);
          }
          vals.push([key, v / 4]);
        }
        if (vals.length > 1) {
          const best = Math.max(...vals.map((x) => x[1]));
          options += vals.filter((x) => x[1] >= best - 0.06).length;
          const bk = vals.find((x) => x[1] === best)![0];
          const short = bk.startsWith('fall') ? 'fall' : bk;
          bestKeys[short] = (bestKeys[short] ?? 0) + 1;
          if (bk.startsWith('fall')) fallBest++;
          samples++;
        }
      }
      act(b, choose(b, 'competent'));
      run(b);
    }
  }
  const ranked = Object.entries(bestKeys).sort((x, y) => y[1] - x[1]);
  const top = ranked.length ? `${ranked[0][0]} ${Math.round((ranked[0][1] / samples) * 100)}%` : '';
  return { options: samples ? options / samples : 0, fallBest: samples ? fallBest / samples : 0, samples, top };
}

function main(): void {
  if (fs.existsSync(stopFile)) fs.rmSync(stopFile);
  const profiles: Profile[] = ['novice', 'competent', 'expert'];
  const choices: Choices = { council: 'mark', carve2: 'spiral' };
  const fights = FIGHTS.filter((f) => !ONLY || f.id === ONLY);
  const rows: Row[] = [];
  const snap: Record<string, Carry> = {};
  const total = fights.length * profiles.length + 14 + (SPREAD ? fights.length : 0);
  let done = 0;
  for (const profile of profiles) {
    const carry: Carry = { legend: 0, lessons: [], frac: 1 };
    for (const def of FIGHTS) {
      const skip = def.optional && profile === 'novice';
      if (profile === 'competent') snap[def.id] = { legend: carry.legend, lessons: carry.lessons.slice(), frac: carry.frac };
      if (!skip && (!ONLY || def.id === ONLY) && !stopped) {
        const r = runFight(def, profile, carry, choices, SEEDS);
        rows.push(r.row);
        carry.lessons = r.lessons;
        carry.frac = r.frac;
        progress(++done, total, `${profile} ${def.id}`);
      }
      if (!skip) carry.legend += def.legend;
    }
  }

  // Lesson checks: the same fight played by someone who ignores what it teaches.
  const lessonRows: Row[] = [];
  const diversity: { fight: string; rows: Row[] }[] = [];
  if (!ONLY && !stopped) {
    const carryAt = (id: string): Carry => {
      let legend = 0;
      for (const f of FIGHTS) { if (f.id === id) break; legend += f.legend; }
      return { legend, lessons: ['whet', 'milkjar'], frac: 1 };
    };
    for (const id of ['flakers2', 'chippers', 'topplers', 'walkers', 'seaters', 'samplers', 'tillers']) {
      const def = FIGHTS.find((f) => f.id === id)!;
      const set: Row[] = [];
      for (const pr of ['reckless', 'vary', 'endure'] as Profile[]) set.push(runFight(def, pr, snap[id] ?? carryAt(id), choices, SEEDS).row);
      diversity.push({ fight: id, rows: set });
      progress(++done, total, `diversity ${id}`);
    }
    for (const id of ['flood', 'frost', 'walkers', 'brace', 'rust', 'carrier', 'frost2']) {
      const def = FIGHTS.find((f) => f.id === id)!;
      lessonRows.push(runFight(def, 'reckless', snap[id] ?? carryAt(id), choices, SEEDS).row);
      progress(++done, total, `lesson ${id}`);
    }
  }
  const spreads: { fight: string; options: number; fallBest: number; samples: number; top: string }[] = [];
  if (SPREAD && !stopped) {
    let legend = 0;
    for (const def of FIGHTS) {
      if (stopped) break;
      if (!ONLY || def.id === ONLY) { spreads.push({ fight: def.id, ...spreadOf(def, { legend, lessons: ['whet', 'milkjar'], frac: 1 }, choices) }); progress(++done, total, `spread ${def.id}`); }
      legend += def.legend;
    }
  }
  progress(total, total, stopped ? 'stopped' : 'done');

  const pct = (x: number): string => `${Math.round(x * 100)}%`;
  const f1 = (x: number): string => x.toFixed(1);
  const lines: string[] = [];
  lines.push('# Fight simulation', '');
  lines.push(`${stopped ? 'PARTIAL RUN, stopped early. ' : ''}${SEEDS} seeds per fight and profile. Generated ${new Date().toISOString().slice(0, 16)}.`, '');
  lines.push('| Fight | Lv | Profile | Win | Low mass | Stone turns | Years | Actions used | Lead changes | Stalled |', '|---|---|---|---|---|---|---|---|---|---|');
  for (const def of fights) for (const r of rows.filter((x) => x.fight === def.id)) {
    lines.push(`| ${def.boss ? '**' + def.title + '**' : def.title} | ${r.lv} | ${r.profile} | ${pct(r.win / r.n)}${r.pushed ? ` (${pct(r.pushed / r.n)} pushed)` : ''} | ${pct(r.minFrac)} | ${f1(r.turns)} | ${Math.round(r.years)} | ${f1(r.variety)} | ${f1(r.leads)} | ${r.stalled} |`);
  }
  if (diversity.length) {
    lines.push('', '## Strategy diversity', '', 'Three different plans on each lineage fight. A plan counts as viable when it wins at least 85% of the time.', '');
    lines.push('| Fight | Kill everything | Share the kills | Stand and outlast | Viable plans |', '|---|---|---|---|---|');
    for (const d of diversity) {
      const cell = (r: Row): string => `${pct(r.win / r.n)}, low ${pct(r.minFrac)}, ${f1(r.turns)} turns`;
      lines.push(`| ${d.fight} | ${cell(d.rows[0])} | ${cell(d.rows[1])} | ${cell(d.rows[2])} | ${d.rows.filter((r) => r.win / r.n >= 0.85).length} |`);
    }
  }
  if (lessonRows.length) {
    lines.push('', '## Lesson checks', '', 'A player who never stands fast, never quickens for a meter, and never reads a warning. These should hurt.', '');
    lines.push('| Fight | Win | Low mass |', '|---|---|---|');
    for (const r of lessonRows) lines.push(`| ${r.fight} | ${pct(r.win / r.n)} | ${pct(r.minFrac)} |`);
  }
  if (spreads.length) {
    lines.push('', '## Decision spread', '', 'At sampled Stone turns, how many kinds of action come within 0.06 of the best rollout value, and how often a Fall is the best.', '');
    lines.push('| Fight | Near-best options | Fall is best | Most often best | Samples |', '|---|---|---|---|---|');
    for (const s of spreads) lines.push(`| ${s.fight} | ${f1(s.options)} | ${pct(s.fallBest)} | ${s.top} | ${s.samples} |`);
  }
  const illegal = rows.reduce((n, r) => n + r.illegal, 0);
  lines.push('', `Illegal actions chosen by the scripted players: ${illegal}.`, '');
  if (!ONLY) fs.writeFileSync(path.join(notes, 'sim-fights.md'), lines.join('\n'));
  if (args.includes('--brief')) {
    const cell = (r: Row): string => `${Math.round((r.win / r.n) * 100)}/${Math.round(r.minFrac * 100)}/${r.turns.toFixed(0)}${r.pushed ? 'p' + r.pushed : ''}${r.stalled ? 's' + r.stalled : ''}`;
    for (const def of fights) console.log(`${def.id.padEnd(11)} ` + rows.filter((x) => x.fight === def.id).map((r) => `${r.profile[0]}${r.lv}:${cell(r)}`).join('  '));
    for (const d of diversity) console.log(`div ${d.fight.padEnd(9)} ` + d.rows.map(cell).join('  '));
    console.log('lesson ' + lessonRows.map((r) => `${r.fight}:${cell(r)}`).join('  '));
    for (const s of spreads) console.log(`spread ${s.fight}: ${s.options.toFixed(1)} fall ${Math.round(s.fallBest * 100)}% top ${s.top}`);
  } else console.log(lines.join('\n'));
}

main();
