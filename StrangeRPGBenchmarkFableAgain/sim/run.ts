// Balance simulator. Usage: node sim/run.ts [--seeds N] [--quick] [--until CH] [--noexp] [--flags] [--use]
// Progress goes to sim/progress.json every few seconds. Create a file named sim/STOP to end early with a partial report.
import fs from 'node:fs';
import type { Save } from '../src/game/types.ts';
import { ENC } from '../src/game/data/encounters.ts';
import { GEAR, SHOPS } from '../src/game/data/items.ts';
import { SKILLS } from '../src/game/data/skills.ts';
import { ENEMIES } from '../src/game/data/enemies.ts';
import { CHARS } from '../src/game/data/chars.ts';
import { healAll } from '../src/game/party.ts';
import { CAMPAIGN, PREF, mkRecorder, runCampaign, simFight, type Recorder, type Result } from './campaign.ts';
import { basic, competent, expert, searcher, type Policy } from './policy.ts';
import { MECH, PROFILES } from './profiles.ts';
import { KNOTS, knotSlots } from '../src/game/data/knots.ts';

/** The first boss each knot can be tied for. */
const KNOT_CH: Record<string, number> = {
  reef: 1, anchor: 1, fist: 2, catspaw: 2, sheep: 2, trapper: 2, roundturn: 3, bitter: 3, kite: 3, bowline: 3, cowhitch: 3,
  slip: 4, tally: 4, debtor: 4, granny: 5, looseend: 5, stopper: 5, splice: 5,
  zeppelin: 7, thief: 7, butterfly: 7, fisherman: 8,
};

/** Ways to play: a set of knots and the companions that suit it. */
const WAYS: { name: string; knots: string[]; party: string[] }[] = [
  { name: 'Brace and mend', knots: ['reef', 'granny', 'slip', 'bowline'], party: ['gram2', 'gram', 'poise', 'scruple'] },
  { name: 'Ropes', knots: ['sheep', 'trapper', 'roundturn', 'tally'], party: ['dram', 'ounce', 'loft'] },
  { name: 'Heavy end', knots: ['anchor', 'fist', 'bowline', 'stopper'], party: ['hundredweight', 'poise', 'gram2', 'gram', 'dram'] },
  { name: 'Light and quick', knots: ['catspaw', 'kite', 'looseend', 'tally'], party: ['loft', 'ounce', 'dram'] },
  { name: 'Debt', knots: ['debtor', 'tally', 'slip', 'stopper'], party: ['scruple', 'gram2', 'dram', 'gram'] },
  { name: 'Finisher', knots: ['bitter', 'splice', 'tally', 'catspaw'], party: ['dram', 'poise', 'ounce', 'gram'] },
  // Volume two: bury the enemy under its own limit, or stand level with it.
  { name: 'Bury', knots: ['thief', 'anchor', 'fist', 'stopper', 'zeppelin'], party: ['nought', 'sixteen'] },
  { name: 'Par', knots: ['fisherman', 'zeppelin', 'tally', 'catspaw', 'butterfly'], party: ['nought', 'sixteen'] },
];

const args = process.argv.slice(2);
const argN = (k: string, d: number): number => { const i = args.indexOf(k); return i >= 0 ? Number(args[i + 1]) : d; };
const QUICK = args.includes('--quick');
const SEEDS = QUICK ? 6 : argN('--seeds', 24);
const UNTIL = argN('--until', 99);
const NOEXP = args.includes('--noexp');
const XSEEDS = QUICK ? 5 : 16;

const t0 = Date.now();
let lastWrite = 0;
let stopped = false;
function progress(phase: string, done: number, total: number, note = ''): void {
  if (fs.existsSync('sim/STOP')) stopped = true;
  const now = Date.now();
  if (now - lastWrite < 2000 && done < total) return;
  lastWrite = now;
  const el = (now - t0) / 1000;
  fs.writeFileSync('sim/progress.json', JSON.stringify({ phase, done, total, elapsedSec: Math.round(el), note, stopped }, null, 1));
}

const mean = (a: number[]): number => (a.length ? a.reduce((p, q) => p + q, 0) / a.length : 0);
const pct = (x: number): string => Math.round(x * 100) + '%';
const f1 = (x: number): string => x.toFixed(1);

interface Agg {
  n: number; win: number; rounds: number; minHp: number; minOne: number; taken: number; lost: number; close: number; forced: number;
  endHp: number; kos: number; floats: number; leads: number; stale: number; acts: number; distinct: number; entropy: number;
}

function agg(rs: Result[]): Agg {
  const use: Record<string, number> = {};
  let tot = 0;
  for (const r of rs) for (const k of Object.keys(r.use)) { use[k] = (use[k] ?? 0) + r.use[k]; tot += r.use[k]; }
  let H = 0;
  for (const k of Object.keys(use)) { const p = use[k] / tot; H -= p * Math.log2(p); }
  const dn = rs.reduce((p, r) => p + r.dec[0], 0);
  const won = rs.filter((r) => r.win);
  return {
    n: rs.length, win: mean(rs.map((r) => (r.win ? 1 : 0))), rounds: mean(rs.map((r) => r.rounds)), minHp: mean(won.map((r) => r.minHp)),
    minOne: mean(won.map((r) => r.minOne)), taken: mean(won.map((r) => r.taken)), lost: mean(rs.map((r) => r.lost)),
    close: dn ? rs.reduce((p, r) => p + r.dec[1], 0) / dn : 0, forced: dn ? rs.reduce((p, r) => p + r.dec[2], 0) / dn : 0,
    endHp: mean(rs.map((r) => r.endHp)), kos: mean(rs.map((r) => r.kos)), floats: mean(rs.map((r) => r.floats)), leads: mean(rs.map((r) => r.leads)),
    stale: mean(rs.map((r) => (r.stale ? 1 : 0))), acts: mean(rs.map((r) => r.acts + r.enemyActs)),
    distinct: mean(rs.map((r) => Object.keys(r.use).length)), entropy: H,
  };
}

/** 1 inside [lo, hi], falling to 0 at zeroLo and zeroHi. */
const band = (x: number, lo: number, hi: number, zeroLo: number, zeroHi: number): number =>
  x >= lo && x <= hi ? 1 : x < lo ? Math.max(0, (x - zeroLo) / (lo - zeroLo)) : Math.max(0, (zeroHi - x) / (zeroHi - hi));

/** A 0 to 100 score for one fight from five proxies: tension, length, fairness, variety, and skill gap. */
function funIndex(boss: boolean, nov: Agg, com: Agg, exp: Agg): number {
  const close = boss ? band(com.minOne, 0.1, 0.45, -0.2, 0.9) : band(com.minOne, 0.35, 0.8, 0, 1.02);
  const press = boss ? band(com.taken, 0.6, 2.2, 0.2, 4) : band(com.taken, 0.12, 0.6, 0, 1.3);
  const tension = 0.5 * close + 0.5 * press;
  const length = boss ? band(com.rounds, 8, 20, 3, 32) : band(com.rounds, 2, 6, 0.5, 10);
  const fair = boss ? Math.min(1, nov.win / 0.8) * band(com.win, 0.9, 1, 0.5, 1.01) : Math.min(1, nov.win / 0.97) * Math.min(1, com.win / 0.99);
  const variety = Math.min(1, exp.distinct / (boss ? 6 : 3.5));
  const skill = Math.min(1, Math.max(0, (nov.taken - exp.taken) / (boss ? 0.5 : 0.15)));
  return Math.round(100 * (0.25 * tension + 0.2 * length + 0.25 * fair + 0.15 * variety + 0.15 * skill));
}

const lessons: { label: string; cost: string }[] = [];
const recs: Record<string, Recorder> = {};
const total = PROFILES.length * SEEDS;
let done = 0;
for (const p of PROFILES) {
  recs[p.name] = mkRecorder();
  for (let s = 0; s < SEEDS && !stopped; s++) {
    runCampaign(p, s + 1, recs[p.name], UNTIL);
    done++;
    progress('campaign ' + p.name, done, total);
  }
}

// Fight order from the campaign.
const order: { label: string; ch: number; boss: boolean; story: boolean }[] = [];
{
  let ch = 0;
  for (const st of CAMPAIGN) {
    if (st.t === 'ch') ch = st.n;
    if (ch > UNTIL) break;
    if (st.t === 'fight') order.push({ label: st.enc, ch, boss: !!ENC[st.enc].boss, story: !ENC[st.enc].boss });
    if (st.t === 'area') order.push({ label: st.area, ch, boss: false, story: false });
  }
}

const bossName = (label: string): string => {
  const e = ENC[label];
  if (!e) return label;
  const b = e.foes.find((f) => ENEMIES[f].boss);
  return b ? ENEMIES[b].name : label;
};

const A: Record<string, Record<string, Agg>> = {};
const funs: { label: string; fun: number; boss: boolean }[] = [];
for (const o of order) {
  const a = PROFILES.map((p) => agg(recs[p.name].fights.get(o.label) ?? []));
  A[o.label] = { novice: a[0], competent: a[1], expert: a[2] };
  if (a[0].n) funs.push({ label: o.label, fun: funIndex(o.boss, a[0], a[1], a[2]), boss: o.boss });
}
const funOf = (label: string): number => funs.find((f) => f.label === label)?.fun ?? 0;

// Experiments run each boss from the expert's saved state just before it.
const snaps = recs.expert.snaps;
const bosses = order.filter((x) => x.boss && snaps.has(x.label));
function trial(s: Save, enc: string, pol: Policy, n: number): Agg {
  const rs: Result[] = [];
  for (let i = 0; i < n; i++) rs.push(simFight(s, enc, pol, 1000 + i * 31).r);
  return agg(rs);
}

function lastShop(ch: number): (typeof SHOPS)[string] {
  return SHOPS[['settle', 'settle', 'knot', 'flotsam', 'house', 'lender', 'lender', 'lender', 'heap', 'heap'][ch]];
}

/** Gives every roster member free gear from the chapter's shop so party comparisons are fair. */
function kitAll(s: Save): void {
  const shop = lastShop(s.ch);
  const loads = shop.gear.map((g) => GEAR[g]).filter((g) => g.slot === 'load');
  const rigs = shop.gear.map((g) => GEAR[g]).filter((g) => g.slot === 'rig');
  for (const id of s.roster) {
    const no = CHARS[id].no ?? [];
    const m = s.party[id];
    if (!no.includes('load')) { const g = loads.find((x) => x.kind === PREF[id]) ?? loads[0]; if (g && (!m.load || (GEAR[m.load].pow ?? 0) < (g.pow ?? 0))) m.load = g.id; }
    if (!no.includes('rig')) { const g = PREF[id] === 'heavy' ? rigs[rigs.length - 1] : rigs[0]; if (g && (!m.rig || (GEAR[m.rig].grd ?? 0) < (g.grd ?? 0))) m.rig = g.id; }
  }
}

const knotCells: Record<string, Record<number, { dr: number; dt: number; win: number }>> = {};
const wayRows: string[] = [];
const wayStats: Record<string, { name: string; rounds: number; taken: number }[]> = {};
let wayCount = 0;
const waysWeak: string[] = [];
let waySpread = 0;
const depthRows: string[] = [];
const partyBlocks: string[] = [];
const buildRows: string[] = [];
const con: string[] = [];
let basicWin = 0, partyOk = 0, partyAll = 0, buildSpread = 0;
if (!NOEXP && !stopped) {
  let k = 0;
  for (const o of bosses) {
    const s = snaps.get(o.label) as Save;
    const a = trial(s, o.label, basic, XSEEDS);
    const e = trial(s, o.label, expert, XSEEDS);
    const m = MECH[o.ch];
    const x = trial(s, o.label, searcher({ depth: 90, runs: 2, items: true, banned: new Set(m.ban) }), XSEEDS);
    const cell = (q: Agg): string => (q.win ? `${pct(q.win)}, ${f1(q.rounds)} rounds, ${pct(q.taken)} taken, ${f1(q.lost)} lost` : 'loses every fight');
    const cost = e.win - x.win >= 0.1 ? 'yes: wins' : x.lost - e.lost >= 0.5 ? 'yes: members' : x.taken >= e.taken * 1.25 && x.taken - e.taken >= 0.15 ? 'yes: health' : x.rounds >= e.rounds * 1.25 ? 'yes: time' : 'no';
    lessons.push({ label: o.label, cost });
    basicWin += a.win / bosses.length;
    depthRows.push(`| ${bossName(o.label)} | ${cell(a)} | ${cell(e)} | ${cell(x)} | ${m.name} | ${cost} |`);
    con.push(`depth ${o.label}: basic ${pct(a.win)} r${f1(a.rounds)} t${pct(a.taken)}  expert ${pct(e.win)} r${f1(e.rounds)} t${pct(e.taken)}  ablate ${pct(x.win)} r${f1(x.rounds)} t${pct(x.taken)} lost ${f1(e.lost)}>${f1(x.lost)}  -> ${cost}`);
    progress('depth', ++k, bosses.length);
    if (stopped) break;
  }
  for (const o of bosses.filter((x) => x.ch >= 3)) {
    const base = snaps.get(o.label) as Save;
    const pool = base.roster.filter((id) => id !== 'tare' && id !== 'killick');
    // Volume two has two companions, so there is no pair to choose.
    if (pool.length < 3) continue;
    const rows: { pair: string; win: number; taken: number }[] = [];
    for (let i = 0; i < pool.length && !stopped; i++) for (let j = i + 1; j < pool.length; j++) {
      const s = JSON.parse(JSON.stringify(base)) as Save;
      kitAll(s);
      s.active = ['tare', pool[i], pool[j], ...(base.roster.includes('killick') ? ['killick'] : [])];
      healAll(s);
      const a = trial(s, o.label, competent, Math.max(4, XSEEDS - 8));
      rows.push({ pair: CHARS[pool[i]].name + ' + ' + CHARS[pool[j]].name, win: a.win, taken: a.taken });
      progress('party ' + o.label, rows.length, (pool.length * (pool.length - 1)) / 2);
    }
    rows.sort((p, q) => q.win - p.win || p.taken - q.taken);
    const ok = rows.filter((r) => r.win >= 0.8).length;
    partyOk += ok; partyAll += rows.length;
    const weak = rows.filter((r) => r.win < 0.8).map((r) => `${r.pair} (${pct(r.win)})`);
    partyBlocks.push(`| ${bossName(o.label)} | ${ok} of ${rows.length} | ${rows[0].pair} | ${weak.length ? weak.join(', ') : 'none'} |`);
    con.push(`party ${o.label}: ${ok}/${rows.length} viable; best ${rows[0]?.pair} ${pct(rows[0]?.win ?? 0)}; weak ${weak.join(', ')}`);
  }
  for (const o of bosses) {
    const base = snaps.get(o.label) as Save;
    const cells: string[] = [];
    const lens: number[] = [];
    for (const kind of ['heavy', 'plain', 'light'] as const) {
      const s = JSON.parse(JSON.stringify(base)) as Save;
      const tier = lastShop(o.ch);
      const load = tier.gear.map((g) => GEAR[g]).find((g) => g.slot === 'load' && g.kind === kind);
      const rigs = tier.gear.map((g) => GEAR[g]).filter((g) => g.slot === 'rig');
      if (load) s.party.tare.load = load.id;
      if (rigs.length) s.party.tare.rig = (kind === 'heavy' ? rigs[rigs.length - 1] : rigs[0]).id;
      healAll(s);
      const a = trial(s, o.label, expert, Math.max(4, XSEEDS - 8));
      cells.push(`${pct(a.win)}, ${f1(a.rounds)} rounds, ${pct(a.taken)} taken`);
      lens.push(a.rounds);
    }
    buildSpread = Math.max(buildSpread, (Math.max(...lens) - Math.min(...lens)) / Math.min(...lens));
    buildRows.push(`| ${bossName(o.label)} | ${cells.join(' | ')} |`);
    con.push(`build ${o.label}: heavy ${cells[0]} | plain ${cells[1]} | light ${cells[2]}`);
    if (stopped) break;
  }
  // Each knot alone against each boss it can reach, next to the same fight on a bare line.
  for (const o of bosses) {
    if (stopped) break;
    const base = JSON.parse(JSON.stringify(snaps.get(o.label))) as Save;
    healAll(base);
    base.tied = [];
    const n = Math.max(4, XSEEDS - 6);
    const bare = trial(base, o.label, competent, n);
    let k = 0;
    for (const id of Object.keys(KNOTS)) {
      progress('knots ' + o.label, k++, Object.keys(KNOTS).length);
      if (KNOT_CH[id] > o.ch) continue;
      const s = JSON.parse(JSON.stringify(base)) as Save;
      if (!s.knots.includes(id)) s.knots.push(id);
      s.tied = [id];
      const a = trial(s, o.label, competent, n);
      (knotCells[id] ??= {})[o.ch] = { dr: (a.rounds - bare.rounds) / bare.rounds, dt: a.taken - bare.taken, win: a.win - bare.win };
    }
  }
  // Ways to play each boss: a set of knots with the companions that suit it.
  for (const o of bosses) {
    if (stopped) break;
    const cells: string[] = [];
    const lens: number[] = [];
    for (const w of WAYS) {
      progress('ways ' + o.label, cells.length, WAYS.length);
      const s = JSON.parse(JSON.stringify(snaps.get(o.label))) as Save;
      kitAll(s);
      healAll(s);
      // A player who picks a way shops for it: four receipts cost 56 grains at the Commissary.
      if (o.ch >= 4) s.inv.receipt = Math.max(s.inv.receipt ?? 0, 4);
      for (const id of Object.keys(KNOTS)) if (KNOT_CH[id] <= o.ch && !s.knots.includes(id)) s.knots.push(id);
      s.tied = w.knots.filter((id) => KNOT_CH[id] <= o.ch).slice(0, knotSlots(s.ch));
      const guests = s.active.filter((id) => id === 'killick');
      const pick = w.party.filter((id) => s.roster.includes(id)).slice(0, 2);
      for (const id of s.roster) if (pick.length < 2 && id !== 'tare' && id !== 'killick' && !pick.includes(id)) pick.push(id);
      s.active = ['tare', ...pick, ...guests];
      const a = trial(s, o.label, competent, Math.max(4, XSEEDS - 6));
      if (args.includes('--bare')) { const t = s.tied; s.tied = []; const z = trial(s, o.label, competent, Math.max(4, XSEEDS - 6)); s.tied = t; con.push(`bare ${o.label} ${w.name} [${s.active.join(' ')}]: ${f1(z.rounds)} rounds, ${pct(z.taken)} taken; tied ${f1(a.rounds)}, ${pct(a.taken)}`); }
      cells.push(`${pct(a.win)}, ${f1(a.rounds)} rounds, ${pct(a.taken)} taken`);
      lens.push(a.rounds);
      (wayStats[o.label] ??= []).push({ name: w.name, rounds: a.rounds, taken: a.taken });
      if (a.win < 0.8) waysWeak.push(`${w.name} at ${bossName(o.label)} (${pct(a.win)})`);
    }
    waySpread = Math.max(waySpread, (Math.max(...lens) - Math.min(...lens)) / Math.min(...lens));
    wayRows.push(`| ${bossName(o.label)} | ${cells.join(' | ')} |`);
    con.push(`ways ${o.label}: ${WAYS.map((w, i) => w.name + ' ' + cells[i]).join(' | ')}`);
  }
}

// Per chapter: what the expert uses, and how close its decisions are.
interface ChRow { ch: number; top: string; topShare: number; H: number; kinds: number; mech: number; close: number; forced: number }
const chRows: ChRow[] = [];
for (let ch = 1; ch <= 9; ch++) {
  const use: Record<string, number> = {};
  let tot = 0, dn = 0, dc = 0, df = 0;
  for (const o of order.filter((x) => x.ch === ch)) for (const r of recs.expert.fights.get(o.label) ?? []) {
    for (const k of Object.keys(r.use)) { use[k] = (use[k] ?? 0) + r.use[k]; tot += r.use[k]; }
    dn += r.dec[0]; dc += r.dec[1]; df += r.dec[2];
  }
  if (!tot) continue;
  const top = Object.keys(use).sort((a, b) => use[b] - use[a]);
  let H = 0;
  for (const k of top) { const p = use[k] / tot; H -= p * Math.log2(p); }
  const mech = MECH[ch].ban.reduce((n, k) => n + (use[k] ?? 0), 0) / tot;
  const nm = (k: string): string => (k.startsWith('item:') ? k.slice(5) : SKILLS[k]?.name ?? k);
  chRows.push({ ch, top: top.slice(0, 6).map((k) => `${nm(k)} ${pct(use[k] / tot)}`).join(', '), topShare: use[top[0]] / tot, H, kinds: top.length, mech, close: dn ? dc / dn : 0, forced: dn ? df / dn : 0 });
  con.push(`use ch${ch}: ${top.slice(0, 7).map((k) => `${k} ${pct(use[k] / tot)}`).join(', ')} | H ${f1(H)} | mech ${pct(mech)} | close ${pct(dn ? dc / dn : 0)} forced ${pct(dn ? df / dn : 0)}`);
}

// Flags
const flags: string[] = [];
for (const o of order) {
  const a = A[o.label];
  if (!a || !a.novice.n) continue;
  const nm = o.boss ? bossName(o.label) : o.label;
  if (!o.boss) {
    if (a.novice.win < 0.95) flags.push(`${nm}: the novice wins only ${pct(a.novice.win)} of a regular fight.`);
    if (a.competent.rounds > 6.5) flags.push(`${nm}: ${f1(a.competent.rounds)} rounds for the competent player, over the limit of 6.`);
    // A teaching fight shows one new rule and is safe on purpose.
    if (a.competent.taken < 0.08 && !/_tut\d?$/.test(o.label)) flags.push(`${nm}: no threat, the party takes ${pct(a.competent.taken)} of its health.`);
    if (a.competent.minOne < 0.25) flags.push(`${nm}: too punishing for a regular fight, closest call ${pct(a.competent.minOne)}.`);
  } else {
    if (a.novice.win < 0.75) flags.push(`${nm}: the novice wins ${pct(a.novice.win)} on the first try, under the 80% target.`);
    if (a.competent.win < 0.95) flags.push(`${nm}: the competent player wins ${pct(a.competent.win)}.`);
    if (a.competent.rounds < 8 || a.competent.rounds > 20) flags.push(`${nm}: ${f1(a.competent.rounds)} rounds, outside 8 to 20.`);
    if (a.competent.minOne > 0.55 && a.competent.taken < 0.6) flags.push(`${nm}: closest call ${pct(a.competent.minOne)} and ${pct(a.competent.taken)} taken, the boss does not threaten.`);
    if (a.novice.taken - a.expert.taken < 0.15 && a.novice.win - a.expert.win > -0.05) flags.push(`${nm}: no visible skill gap.`);
  }
  for (const p of PROFILES) if (a[p.name].stale > 0) flags.push(`${nm}: ${pct(a[p.name].stale)} of ${p.name} fights hit the action cap.`);
}
for (const l of lessons) if (l.cost === 'no') flags.push(`${bossName(l.label)}: the expert does as well with the chapter mechanic banned.`);
for (const r of chRows) if (r.topShare > 0.5) flags.push(`Chapter ${r.ch}: one action takes ${pct(r.topShare)} of the expert's turns.`);
for (const id of Object.keys(knotCells)) for (const ch of Object.keys(knotCells[id])) {
  const c = knotCells[id][+ch];
  if (c.dr < -0.25 || c.dt < -0.3 || c.win < -0.15) flags.push(`Knot ${KNOTS[id].name} at the chapter ${ch} boss: rounds ${pct(c.dr)}, damage taken ${Math.round(c.dt * 100)} points, wins ${Math.round(c.win * 100)} points.`);
}
for (const w of waysWeak) flags.push(`Way to play: ${w} wins under 80%.`);
// A way is too strong when it is both much faster and much safer than the middle of the six.
const middle = (xs: number[]): number => { const s = xs.slice().sort((p, q) => p - q); return (s[Math.floor((s.length - 1) / 2)] + s[Math.ceil((s.length - 1) / 2)]) / 2; };
for (const label of Object.keys(wayStats)) {
  const ws = wayStats[label];
  const mr = middle(ws.map((w) => w.rounds)), mt = middle(ws.map((w) => w.taken));
  for (const w of ws) {
    wayCount++;
    if (w.rounds < mr * 0.8 && w.taken < mt - 0.15) flags.push(`Way to play: ${w.name} at ${bossName(label)} is ${pct(1 - w.rounds / mr)} faster than the middle way and takes ${Math.round((mt - w.taken) * 100)} points less damage.`);
    if (w.rounds < 7) flags.push(`Way to play: ${w.name} ends ${bossName(label)} in ${f1(w.rounds)} rounds, short for a boss.`);
  }
}
if (buildSpread > 0.3) flags.push(`Builds: one boss runs ${pct(buildSpread)} longer for the slowest of a heavy, plain, and light Tare than for the fastest.`);

const bossA = order.filter((o) => o.boss && A[o.label]?.novice.n).map((o) => A[o.label]);
const regA = order.filter((o) => !o.boss && A[o.label]?.novice.n).map((o) => A[o.label]);
const avgFun = Math.round(mean(funs.map((f) => f.fun)));
const range = (xs: number[], f: (x: number) => string): string => (f(Math.min(...xs)) === f(Math.max(...xs)) ? f(Math.min(...xs)) : `${f(Math.min(...xs))} to ${f(Math.max(...xs))}`);

const out: string[] = [];
const P = (s = ''): void => { out.push(s); };

P('# TARE balance and fun report');
P();
P(`\`node sim/run.ts\` wrote this report from ${SEEDS} full story runs for each of three scripted players${stopped ? ' (stopped early, so the numbers are partial)' : ''}. The runs use the game's own battle rules, enemy scripts, shops, and level curve.`);
P();
P('## Scripted players');
P();
P('The three players have the same stats and differ only in behavior.');
P();
P('- The novice hits the first enemy with its strongest direct move, heals a member who drops under 45%, and braces for most wind-ups and landings. It moves weight, cuts a rope, or uses a sandbag only when the fight forces it. It skips the optional party member.');
P('- The competent player tries every sensible action, plays one exchange ahead, and makes small mistakes.');
P('- The expert plays two rounds ahead and makes none.');
P();
P('All three tie knots as the story hands them out and answer the terms that eight bosses offer. The novice ties the first knots it gets, signs half the offers, and skips every errand. The other two choose knots from a list, do the errands, and play both answers to an offer ahead.');
P();
P('## Fun measures');
P();
P('A simulator cannot measure fun. It can measure things that a fun fight usually has. Each row has a target and the result.');
P();
P('| Measure | Stands for | Target | Result |');
P('|---|---|---|---|');
if (bossA.length) {
  P(`| Novice wins a boss on the first try | Fairness | 80% or more | ${range(bossA.map((a) => a.novice.win), pct)} |`);
  P(`| Competent and expert win a boss | Fairness | near 100% | ${range(bossA.flatMap((a) => [a.competent.win, a.expert.win]), pct)} |`);
  P(`| Closest call on a boss, competent | Tension | 10% to 45% | ${range(bossA.map((a) => a.competent.minOne), pct)} |`);
  P(`| Damage taken on a boss, competent | Tension | 60% to 220% of party health | ${range(bossA.map((a) => a.competent.taken), pct)} |`);
  P(`| Boss length, competent | Pacing | 8 to 20 rounds | ${range(bossA.map((a) => a.competent.rounds), f1)} |`);
  P(`| Extra damage the novice takes on a boss, compared with the expert | Room for skill | 15 points or more | ${range(bossA.map((a) => a.novice.taken - a.expert.taken), (x) => Math.round(x * 100) + ' points')} |`);
  P(`| Lead changes in a boss fight, competent | Comebacks | 1 or more | ${range(bossA.map((a) => a.competent.leads), f1)} |`);
}
if (regA.length) {
  P(`| Regular fight wins, novice | Fairness | 95% or more | ${range(regA.map((a) => a.novice.win), pct)} |`);
  P(`| Regular fight length, competent | Pacing | 6 rounds or fewer | ${range(regA.map((a) => a.competent.rounds), f1)} |`);
  P(`| Damage taken in a regular fight, competent | Tension | 8% to 60% | ${range(regA.map((a) => a.competent.taken), pct)} |`);
}
if (lessons.length) {
  P(`| Lesson checks passed | Each chapter mechanic matters | all ${lessons.length} | ${lessons.filter((l) => l.cost !== 'no').length} of ${lessons.length} |`);
  P(`| Bosses a strike-only player wins | Skills matter | under 50% | ${pct(basicWin)} |`);
}
if (chRows.length) {
  P(`| Expert turns with a close choice between two different moves | Real decisions | 25% or more | ${range(chRows.map((r) => r.close), pct)} by chapter |`);
  P(`| Expert turns with one clearly best move | Forced play | under 40% | ${range(chRows.map((r) => r.forced), pct)} by chapter |`);
  P(`| Share of turns taken by the most used action | No dominant move | under 50% | ${range(chRows.map((r) => r.topShare), pct)} by chapter |`);
  P(`| Share of turns that use the chapter's new mechanic | New rules get used | 10% or more | ${range(chRows.map((r) => r.mech), pct)} by chapter |`);
}
if (partyAll) P(`| Companion pairs that win a boss 80% of the time | Party choice | most pairs | ${partyOk} of ${partyAll} |`);
if (wayCount) P(`| Ways to play that win a boss 80% of the time | Many strategies work | all | ${wayCount - waysWeak.length} of ${wayCount} |`);
if (wayCount) P(`| Longest boss for the slowest way, against the fastest way | Ways differ in pace | reported | ${pct(waySpread)} longer |`);
if (buildRows.length) P(`| Largest gap in boss length between a heavy, plain, and light Tare | Build choice is taste | under 30% | ${pct(buildSpread)} |`);
{
  const toys = recs.competent.toys, fc = recs.competent.fightCount;
  const t = toys.reduce((p, r) => p + r.reduce((x, y) => x + y, 0), 0) / Math.max(1, toys.length);
  const f = fc.reduce((p, r) => p + r.reduce((x, y) => x + y, 0), 0) / Math.max(1, fc.length);
  if (t) P(`| Fights for each new skill, member, keepsake, or piece of gear | Reward cadence | under 2 | ${f1(f / t)} |`);
}
P();
P(`The fun index in the next table scores each fight from 0 to 100: tension 25%, length 20%, fairness 25%, variety 15%, and skill gap 15%, each measured against the targets above. The average over all fights is ${avgFun}. The lowest are ${funs.slice().sort((a, b) => a.fun - b.fun).slice(0, 3).map((f) => `${f.label} (${f.fun})`).join(', ')}.`);
P();
P('## Fights in story order');
P();
P('Each cell lists the novice, the competent player, and the expert. Rounds are party actions divided by party size. Closest call is the lowest health any one member reached, and 0% means a member went down or drifted off. Damage taken counts all damage to the party in units of its total health. At 150% the party lost one and a half times its health and healed the difference. Closest call and damage taken come from fights that were won.');
P();
P('| Ch | Fight | Kind | Wins | Rounds | Closest call | Damage taken | Fun |');
P('|---|---|---|---|---|---|---|---|');
for (const o of order) {
  const x = A[o.label];
  if (!x || !x.novice.n) continue;
  const a = [x.novice, x.competent, x.expert];
  const fun = funOf(o.label);
  P(`| ${o.ch} | ${o.boss ? bossName(o.label) : o.label} | ${o.boss ? 'boss' : o.story ? 'story' : 'area'} | ${a.map((q) => pct(q.win)).join(' / ')} | ${a.map((q) => f1(q.rounds)).join(' / ')} | ${a.map((q) => pct(q.minOne)).join(' / ')} | ${a.map((q) => pct(q.taken)).join(' / ')} | ${fun} |`);
  if (o.boss && args.includes('--use')) {
    for (const p of PROFILES) {
      const use: Record<string, number> = {};
      let tot = 0;
      for (const r of recs[p.name].fights.get(o.label) ?? []) for (const k of Object.keys(r.use)) { use[k] = (use[k] ?? 0) + r.use[k]; tot += r.use[k]; }
      con.push('    ' + p.name.slice(0, 3) + ': ' + Object.keys(use).sort((u, v) => use[v] - use[u]).slice(0, 9).map((k) => `${k} ${pct(use[k] / tot)}`).join(', '));
    }
  }
  con.push(`${o.ch} ${o.label.padEnd(10)} ${o.boss ? 'B' : ' '} win ${a.map((q) => pct(q.win).padStart(4)).join(' ')}  rounds ${a.map((q) => f1(q.rounds).padStart(4)).join(' ')}  low1 ${a.map((q) => pct(q.minOne).padStart(4)).join(' ')}  taken ${a.map((q) => pct(q.taken).padStart(4)).join(' ')}  kos ${a.map((q) => f1(q.kos)).join(' ')}  fl ${a.map((q) => f1(q.floats)).join(' ')}  leads ${f1(a[1].leads)}  fun ${fun}`);
}
P();
if (depthRows.length) {
  P('## Lesson checks');
  P();
  P(`Three players replay each boss ${XSEEDS} times from the same saved party: one who only strikes and drinks broth, the expert, and the expert with the chapter's new mechanic banned. A cell shows win rate, rounds, damage taken in the fights it won, and members lost (down or drifted off). A mechanic matters when banning it costs the expert wins, members, health, or time.`);
  P();
  P('| Boss | Strike only | Expert | Expert without the mechanic | Mechanic banned | Matters |');
  P('|---|---|---|---|---|---|');
  for (const r of depthRows) P(r);
  P();
}
if (chRows.length) {
  P('## Decisions and variety');
  P();
  P("The expert scores every sensible action before it picks one. A turn has a close choice when two different moves score within 4 points of each other, which is about 1.3% of a boss's health. A turn is forced when the best move leads by 20 points or more. Entropy is the number of bits in the expert's mix of actions, and more bits means a more even mix.");
  P();
  P('| Chapter | Close choices | Forced turns | Most used actions | Entropy | New mechanic share |');
  P('|---|---|---|---|---|---|');
  for (const r of chRows) P(`| ${r.ch} | ${pct(r.close)} | ${pct(r.forced)} | ${r.top} | ${f1(r.H)} bits over ${r.kinds} actions | ${pct(r.mech)} (${MECH[r.ch].name}) |`);
  P();
}
if (partyBlocks.length) {
  P('## Party choice');
  P();
  P('The competent player fights each boss from chapter 3 on with every pair of companions. Every companion gets gear from the latest shop.');
  P();
  P('| Boss | Pairs that win 80% or more | Best pair | Pairs under 80% |');
  P('|---|---|---|---|');
  for (const b of partyBlocks) P(b);
  P();
}
if (buildRows.length) {
  P('## Builds');
  P();
  P('Tare gets the same tier of gear in three weights, and the expert plays each boss.');
  P();
  P('| Boss | Heavy Tare | Plain Tare | Light Tare |');
  P('|---|---|---|---|');
  for (const b of buildRows) P(b);
  P();
}
if (Object.keys(knotCells).length) {
  P('## Knots');
  P();
  P('Each knot is tied alone and the competent player fights each boss the knot can reach. A cell gives the change from the same fight on a bare line: rounds, then damage taken in points of party health.');
  P();
  P('| Knot | Ch 1 | Ch 2 | Ch 3 | Ch 4 | Ch 5 | Ch 6 | Ch 7 | Ch 8 | Ch 9 |');
  P('|---|---|---|---|---|---|---|---|---|---|');
  for (const id of Object.keys(KNOTS)) {
    const row = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((ch) => { const c = knotCells[id]?.[ch]; return c ? `${c.dr >= 0 ? '+' : ''}${Math.round(c.dr * 100)}%, ${c.dt >= 0 ? '+' : ''}${Math.round(c.dt * 100)}` : ''; });
    P(`| ${KNOTS[id].name} | ${row.join(' | ')} |`);
  }
  P();
}
if (wayRows.length) {
  P('## Ways to play');
  P();
  P('Eight sets of knots, each with the companions that suit it, played by the competent player with the same tier of gear.');
  P();
  P('| Boss | ' + WAYS.map((w) => w.name).join(' | ') + ' |');
  P('|---|' + WAYS.map(() => '---').join('|') + '|');
  for (const r of wayRows) P(r);
  P();
  P('The sets: ' + WAYS.map((w) => w.name + ' (' + w.knots.map((k) => KNOTS[k].name).join(', ') + ')').join('. ') + '.');
  P();
}
P('## Levels, money, and rewards');
P();
P('| Boss | Party level (novice / competent / expert) |');
P('|---|---|');
for (const o of order.filter((x) => x.boss)) P(`| ${bossName(o.label)} | ${PROFILES.map((p) => f1(mean(recs[p.name].levels.get(o.label) ?? []))).join(' / ')} |`);
P();
P('The next table shows the purse on arrival at each shop and the share of a full kit it buys. A full kit is the best load and rig for three members. A share under 100% means the player has to choose.');
P();
P('| Shop | Grains (novice / competent / expert) | Kit share |');
P('|---|---|---|');
for (const id of ['settle', 'knot', 'flotsam', 'house', 'lender', 'heap']) {
  if (!recs.novice.grains.has(id)) continue;
  P(`| ${SHOPS[id].name} | ${PROFILES.map((p) => Math.round(mean(recs[p.name].grains.get(id) ?? []))).join(' / ')} | ${PROFILES.map((p) => pct(mean(recs[p.name].afford.get(id) ?? []))).join(' / ')} |`);
  con.push(`shop ${id.padEnd(8)} grains ${PROFILES.map((p) => Math.round(mean(recs[p.name].grains.get(id) ?? []))).join(' ')} kit ${PROFILES.map((p) => pct(mean(recs[p.name].afford.get(id) ?? []))).join(' ')}`);
}
P();
P('The last shop also sells four lots for 1,800 grains together. A lot changes one line of the last scene and nothing in a fight, so the kit share leaves the lots out.');
for (const o of order.filter((x) => x.boss)) con.push(`level at ${o.label}: ${PROFILES.map((p) => f1(mean(recs[p.name].levels.get(o.label) ?? []))).join(' ')}`);
P();
{
  const toys = recs.competent.toys, fc = recs.competent.fightCount;
  P('New things are skills, party members, keepsakes, and pieces of gear the competent player meets for the first time.');
  P();
  P('| Chapter | Fights | New things | Fights for each new thing |');
  P('|---|---|---|---|');
  for (let ch = 1; ch <= 9; ch++) {
    const t = mean(toys.map((r) => r[ch])), f = mean(fc.map((r) => r[ch]));
    if (!f) continue;
    P(`| ${ch} | ${f1(f)} | ${f1(t)} | ${t ? f1(f / t) : 'none'} |`);
    con.push(`cadence ch${ch}: fights ${f1(f)} new ${f1(t)}`);
  }
  P();
}
P('## Flags');
P();
P('A teaching fight shows one new rule and is safe on purpose, so the threat check skips it.');
P();
if (!flags.length) P('None. Every fight is inside its target ranges.');
for (const f of flags) P('- ' + f);
P();
P('## Limits');
P();
P("The simulator plays the battle rules and nothing else. It cannot say whether moving weight feels good in the hand, whether the field puzzles are fair, or whether the story works. Its players are scripts. The expert does arithmetic better than most people and plans worse, because it sees two rounds ahead and no further. A lesson check that passes shows that the mechanic helps a script that already knows the mechanic. It does not show that a person will find it.");

fs.mkdirSync('reports', { recursive: true });
fs.writeFileSync(QUICK || UNTIL < 99 || NOEXP ? 'reports/balance-quick.md' : 'reports/balance-report.md', out.join('\n') + '\n');
progress('done', 1, 1);
console.log(con.join('\n'));
console.log(`flags: ${flags.length}  avg fun ${avgFun}  time ${Math.round((Date.now() - t0) / 1000)}s${stopped ? '  STOPPED EARLY' : ''}`);
if (args.includes('--flags')) for (const f of flags) console.log(' ! ' + f);
