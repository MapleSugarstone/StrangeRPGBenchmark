// Scripted players for the balance simulator. They differ by behavior and never by stats.
import type { Action, Battle, Unit } from '../src/game/types.ts';
import { act, advance, answer, atPar, calcDmg, cloneBattle, floating, foes, friends, has, legal, lineHolds, takenF, usable } from '../src/game/battle/engine.ts';
import { SKILLS } from '../src/game/data/skills.ts';
import { ITEMS } from '../src/game/data/items.ts';
import { rnd } from '../src/core/rng.ts';

/** Picks an action for a unit. The optional offer function answers a boss's terms: true signs. */
export type Policy = ((b: Battle, u: Unit) => Action) & { offer?: (b: Battle) => boolean };

const HEALS = ['soup', 'bigpot', 'calibrate', 'purr', 'yr1', 'nevermind'];

function partyFrac(b: Battle): number {
  let hp = 0, max = 0;
  for (const u of b.units) if (u.side === 0) { max += u.max; if (u.out === 0) hp += u.hp; }
  return max ? hp / max : 0;
}

function heldUp(b: Battle, u: Unit): boolean {
  if (has(u, 'knot')) return true;
  if (u.rope >= 0 && b.units[u.rope].out === 0 && b.units[u.rope].wt > 0) return true;
  return has(u, 'tied') && b.units.some((x) => x !== u && x.side === u.side && x.out === 0 && x.wt > 0);
}

/** Scores a battle state for the party. Higher is better. */
export function evalState(b: Battle, hoard = true): number {
  if (b.over === 1) return 2000 + 300 * partyFrac(b);
  if (b.over === 2) return -2000;
  let v = 0;
  // A boss that files what it is handed only breaks under one load bigger than the room it has.
  const filer = b.zone.heap ? b.units.find((x) => x.side === 1 && x.out === 0 && x.boss && has(x, 'settles')) : undefined;
  const canSign = b.units.some((x) => x.side === 0 && x.out === 0 && x.skills.includes('sign'));
  // In a fall, weight on the enemy pays off at every later landing, past what a rollout sees.
  const fallK = b.zone.landing ? 0.4 * (b.zone.landK ?? 3) : 0;
  for (const u of b.units) {
    if (fallK && u.out === 0 && !has(u, 'bystander')) v += u.side === 0 ? -fallK * u.wt : fallK * (u.boss ? 1 : 0.3) * u.wt;
    if (u.side === 0) {
      if (u.out !== 0) { v -= 40; continue; }
      v += 50 + 100 * (u.hp / u.max);
      if (floating(b, u) && !has(u, 'paid') && !heldUp(b, u)) v -= 15 + 14 * u.zero;
      if (u.debt > 0) v += canSign ? 1.2 * u.debt : -(2 * u.debt + (u.wt < u.debt ? 10 : 0));
      if (u.st.pinned) v -= 20;
      // On the heap a member over its limit is one turn from buried, unless the line holds it.
      if (b.zone.heap && u.wt > u.cap && !has(u, 'fixed')) v -= lineHolds(b, u) ? 10 : 24 + 30 * u.sink;
      // A player who read the tip saves a load up until it is more than the window can hold.
      if (filer && hoard && u.wt <= u.cap && (u.skills.includes('setdown') || u.skills.includes('dropit'))) v += 30 * Math.min(1, (u.wt - u.base) / (filer.cap - filer.wt + 1));
      if (u.st.seal) v -= 6;
      if (u.st.lien) v -= 4;
      if (u.st.marked) v -= 4;
      if (u.rope >= 0) v -= b.units[u.rope].side === 0 ? 3 : 9;
    } else if (!has(u, 'bystander')) {
      if (u.out !== 0) continue;
      const w = u.boss ? 3 : 1;
      v -= w * (50 + 100 * (u.hp / u.max));
      if (u.st.pinned) v += 18;
      if (u.st.rattled) v += 5;
      if (u.st.exposed) v += 15;
      if (u.st.lien) v += 3;
      if (u.wind) v -= 12;
      if (u.rope >= 0 && b.units[u.rope].side === 1) v += 3 + 8 * Math.min(u.hp / u.max, b.units[u.rope].hp / b.units[u.rope].max);
      if (u.debt > 0) { const pay = Math.min(u.debt, Math.max(0, u.wt - u.minWt)); v += w * (4 * (u.debt - pay) + 1.2 * pay); }
      if (has(u, 'overload')) v += w * 3.2 * (u.wt - u.base);
      if (b.zone.heap && !has(u, 'fixed')) {
        // An enemy over its limit is buried in two of its turns. One near its limit is worth pushing.
        if (u.wt > u.cap) v += u.boss ? 30 : 25 + 45 * u.sink;
        else if (!u.boss) v += 14 * Math.max(0, 1 - (u.cap - u.wt) / 6);
        else if (!has(u, 'settles')) v += 0.5 * Math.max(0, u.wt - u.base);
      }
      v += w * 22 * (takenF(u.wt) - takenF(u.base)) * (u.hp / u.max);
      if (floating(b, u) && !has(u, 'driftborn')) v += 10 + 14 * u.zero;
    }
  }
  return v;
}

/** Best plain damage option. Used inside rollouts and as the strike-only baseline. */
function bestHit(b: Battle, u: Unit, skills: string[], only?: Unit): Action | null {
  const fo = only ? [only] : foes(b, u).filter((x) => !has(x, 'bystander'));
  if (!fo.length) return null;
  let best: Action | null = null, bestV = -1;
  for (const id of skills) {
    const s = SKILLS[id];
    if (!s || !usable(b, u, s)) continue;
    const d = s.fx.find((f) => f.t === 'dmg');
    if (!d || d.t !== 'dmg') continue;
    const k = id === 'strike' ? u.strike : d.k;
    if (s.tg === 'enemy') {
      for (const x of fo) {
        let m = d.m;
        if (d.per === 'diff') m += 0.06 * Math.min(20, Math.max(0, x.wt - u.wt));
        const n = calcDmg(u, x, k, m, !!d.pierce, 1, !!d.flat, b);
        const v = Math.min(n, x.hp) / x.max + (n >= x.hp ? 0.6 : 0) + (x.boss ? 0.05 : 0) + n * 0.0001;
        if (v > bestV) { bestV = v; best = { s: id, t: [x.i] }; }
      }
    } else if (s.tg === 'enemies') {
      let v = 0;
      for (const x of fo) { const n = calcDmg(u, x, k, d.m, !!d.pierce, 1, false, b); v += Math.min(n, x.hp) / x.max + (n >= x.hp ? 0.6 : 0); }
      if (v > bestV) { bestV = v; best = { s: id, t: fo.map((x) => x.i) }; }
    }
  }
  return best;
}

function healAction(b: Battle, u: Unit, below: number, items: boolean): Action | null {
  const fr = friends(b, u);
  const low = fr.reduce((p, q) => (q.hp / q.max < p.hp / p.max ? q : p));
  if (low.hp / low.max >= below) return null;
  for (const id of HEALS) {
    if (!u.skills.includes(id) || !usable(b, u, SKILLS[id])) continue;
    return SKILLS[id].tg === 'ally' ? { s: id, t: [low.i] } : { s: id, t: fr.map((x) => x.i) };
  }
  if (items) for (const id of ['broth', 'stew']) if ((b.inv[id] ?? 0) > 0) return { item: id, t: [low.i] };
  return null;
}

/** Strikes only, and drinks broth when badly hurt. The baseline that measures how much the skills add. */
export const basic: Policy = (b, u) => healAction(b, u, 0.3, true) ?? bestHit(b, u, ['strike']) ?? { s: 'brace', t: [u.i] };

/** Fast sensible play for rollouts: heal when low, otherwise the best direct hit. */
const rolloutPolicy: Policy = (b, u) => healAction(b, u, 0.35, false) ?? bestHit(b, u, u.skills) ?? { s: 'brace', t: [u.i] };

/** The novice hits the first enemy and heals late. It leaves weight, ropes, and debt alone until the game forces the issue. */
export const novice: Policy = (b, u) => {
  if (!b.zone.floor && (b.inv.sandbag ?? 0) > 0) {
    const fl = friends(b, u).find((x) => floating(b, x) && !has(x, 'paid') && x.zero >= 1 && !heldUp(b, x));
    if (fl) return { item: 'sandbag', t: [fl.i] };
  }
  if (b.zone.heap) {
    // The game says who is sinking and how long is left, so even a novice moves weight off that member most of the time.
    const sinking = friends(b, u).find((x) => x.wt > x.cap && !has(x, 'fixed') && !lineHolds(b, x));
    if (sinking && rnd(b) < 0.8) {
      const fo = foes(b, u).filter((x) => !has(x, 'fixed'));
      // It takes with the biggest move it has, and a member who can drop everything does.
      for (const id of ['takeall', 'shoulder']) if (sinking !== u && u.skills.includes(id) && u.wt + 8 <= u.cap) return { s: id, t: [sinking.i] };
      if (sinking === u && u.skills.includes('none') && usable(b, u, SKILLS.none)) return { s: 'none', t: [u.i] };
      // Set Down says it puts everything on one enemy, and a sinking Tare reads that.
      if (sinking === u && u.skills.includes('setdown') && fo.length) return { s: 'setdown', t: [fo.reduce((p, q) => (q.max > p.max ? q : p)).i] };
      if (sinking !== u && u.skills.includes('sixfingers') && u.wt < u.cap) return { s: 'sixfingers', t: [sinking.i] };
      if (sinking === u && u.skills.includes('unload') && fo.length) return { s: 'unload', t: [fo[0].i] };
      // Weighing in again against the thing it was level with sets the extra down.
      const lvl = b.zone.par && u.skills.includes('weighin') ? foes(b, u).find((x) => x.boss && x.wt <= u.cap && x.wt !== u.wt) : undefined;
      if (sinking === u && lvl) return { s: 'weighin', t: [lvl.i] };
      if (sinking === u && u.skills.includes('weighin')) {
        const light = friends(b, u).filter((x) => x !== u).sort((p, q) => p.wt - q.wt)[0];
        if (light) return { s: 'weighin', t: [light.i] };
      }
    }
  }
  const h = healAction(b, u, 0.45, true);
  if (h) return h;
  // Anyone who finished the fall knows a load can be handed to the enemy. On the heap that is what a load is for.
  if (b.zone.heap && u.skills.includes('dropit') && u.wt - u.base >= 12 && rnd(b) < 0.6) {
    const fo = foes(b, u).filter((x) => !has(x, 'fixed') && !has(x, 'bystander'));
    if (fo.length) return { s: 'dropit', t: [fo[0].i] };
  }
  if (b.zone.par && u.skills.includes('weighin')) {
    // The two-line mark shows par, and the Sum's tip says nothing else hurts it.
    const first = foes(b, u).find((x) => !has(x, 'bystander'));
    if (first && !atPar(b, u, first) && (has(first, 'sum') ? first.wt <= u.cap || lineHolds(b, u) : first.boss && first.wt <= u.cap && rnd(b) < 0.5)) return { s: 'weighin', t: [first.i] };
  }
  // With the whole party adrift, even a novice takes the game's hint and has Tare pull weight back.
  if (!b.zone.floor && u.skills.includes('shoulder') && u.wt < u.cap - 3 && rnd(b) < 0.7) {
    const fr = friends(b, u).filter((x) => !has(x, 'paid'));
    if (fr.length && fr.every((x) => x.wt <= 0)) {
      const fo = foes(b, u).filter((x) => x.wt - x.minWt >= 3 && !has(x, 'grip'));
      if (fo.length) return { s: 'shoulder', t: [fo.reduce((p, q) => (q.wt > p.wt ? q : p)).i] };
    }
  }
  const caught = friends(b, u).find((x) => x.rope >= 0 && b.units[x.rope].side === 1);
  if (caught && rnd(b) < 0.6) {
    if ((b.inv.knife ?? 0) > 0) return { item: 'knife', t: [caught.i] };
    if (u.skills.includes('cut')) return { s: 'cut', t: [caught.i] };
  }
  // The game marks a wind-up with a flashing sign and says what Brace does, so even a novice mostly braces for one.
  // The game names the member a wound-up move is aimed at, so that one braces and the others carry on.
  const winder = b.units.find((x) => x.side === 1 && x.out === 0 && x.wind);
  if (winder && winder.wind) {
    const aimed = winder.wind.t.length === 1 && b.units[winder.wind.t[0]].side === 0;
    if (aimed ? winder.wind.t[0] === u.i && rnd(b) < 0.9 : rnd(b) < 0.8) return { s: 'brace', t: [u.i] };
  }
  if (b.zone.landing !== undefined && b.envNext - b.t < 16 && u.wt > 4 && rnd(b) < 0.8) return { s: 'brace', t: [u.i] };
  const first = foes(b, u).find((x) => !has(x, 'bystander')) ?? foes(b, u)[0];
  if (!first) return { s: 'brace', t: [u.i] };
  if (rnd(b) < 0.6) {
    const hit = bestHit(b, u, u.skills.filter((id) => SKILLS[id]?.tg === 'enemy'), first);
    if (hit) return hit;
  }
  return { s: 'strike', t: [first.i] };
};

// A novice signs half the time without reading far ahead.
novice.offer = (b) => rnd(b) < 0.5;

function hasBad(x: Unit): boolean { return x.debt > 0 || !!x.st.lien || !!x.st.seal || !!x.st.leak; }

/** Drops actions that cannot help, so the search spends its time on real options. */
export function prune(b: Battle, u: Unit, acts: Action[], banned: Set<string> | null, items: boolean): Action[] {
  const out: Action[] = [];
  const danger = b.units.some((x) => x.side === 1 && x.out === 0 && x.wind) || (b.zone.landing !== undefined && b.envNext - b.t < 30);
  for (const a of acts) {
    const t = a.t.map((i) => b.units[i]);
    if (a.item) {
      if (!items) continue;
      const it = ITEMS[a.item];
      const x = t[0];
      if (banned && banned.has('item:' + a.item)) continue;
      if (it.fx[0].t === 'heal') { if (it.tg === 'ally' ? x.hp / x.max > 0.5 : partyFrac(b) > 0.55) continue; }
      else if (a.item === 'sandbag') { if (!(x.side === 0 && floating(b, x) && !has(x, 'paid')) && !(x.side === 1 && x.wt + 3 > x.cap)) continue; }
      else if (a.item === 'bladder') { if (!(x.side === 1 && !b.zone.floor && x.wt <= 3 && x.wt > 0 && !has(x, 'driftborn') && x.minWt === 0)) continue; }
      else if (a.item === 'receipt') { if (x.side !== 0 || !hasBad(x)) continue; }
      else if (a.item === 'knife') { if (!(x.side === 0 && x.rope >= 0 && b.units[x.rope].side === 1)) continue; }
      else if (a.item === 'iou' || a.item === 'kite') continue;
      out.push(a);
      continue;
    }
    const id = a.s as string;
    if (banned && banned.has(id)) continue;
    if (id === 'brace') { if (danger || u.hp / u.max < 0.3) out.push(a); continue; }
    const s = SKILLS[id];
    const f0 = s.fx[0];
    if (!f0) continue;
    if (f0.t === 'heal') { if (s.tg === 'ally' ? t[0].hp / t[0].max > 0.8 : partyFrac(b) > 0.8) continue; }
    if (f0.t === 'take' && s.tg === 'other') { if (t[0].wt <= Math.max(b.zone.floor ? 1 : 0, t[0].minWt) || has(t[0], 'paid')) continue; if (t[0].side === 0 && !(t[0].wt > t[0].cap - 2 || t[0].debt > 0)) continue; }
    if (f0.t === 'give' && (u.wt <= (b.zone.floor ? 1 : 0) || has(t[0], 'paid') || has(t[0], 'fixed'))) continue;
    if (f0.t === 'take' && (has(u, 'fixed') || (s.tg === 'other' && has(t[0], 'fixed')))) continue;
    if (f0.t === 'take' && f0.fill && u.wt >= u.cap) continue;
    if (f0.t === 'take' && s.tg === 'allies' && !t.some((x) => x !== u && !has(x, 'fixed') && x.wt > 0 && (x.wt > x.cap - 4 || b.zone.par))) continue;
    if (f0.t === 'match' && (t[0].wt === u.wt || (t[0].side === 0 && u.wt <= u.cap))) continue;
    if (f0.t === 'drop' && (u.wt <= u.base || has(t[0], 'fixed'))) continue;
    if (f0.t === 'wt' && s.tg === 'any' && f0.n < 0) {
      if (t[0].wt <= t[0].minWt || has(t[0], 'fixed') || has(t[0], 'paid')) continue;
      if (t[0].side === 0 && !(b.zone.heap && t[0].wt > t[0].cap - 2) && !b.zone.par) continue;
    }
    if (f0.t === 'wt' && s.tg === 'enemy' && has(t[0], 'fixed')) continue;
    if (f0.t === 'shed') {
      if (t[0].wt <= Math.max(t[0].base, t[0].minWt) || has(t[0], 'fixed') || has(t[0], 'paid')) continue;
      if (t[0].side === 0 && !(b.zone.heap && t[0].wt > t[0].cap - 2) && !b.zone.par) continue;
    }
    if (f0.t === 'cut' && t[0].rope < 0) continue;
    if (f0.t === 'clear' && s.tg === 'ally' && !hasBad(t[0])) continue;
    if (f0.t === 'unwind' && !t[0].wind) continue;
    if (f0.t === 'reset' && t[0].wt === t[0].base && !hasBad(t[0]) && t[0].rope < 0) continue;
    if (f0.t === 'cover' && t[0] === u) continue;
    if (f0.t === 'now' || (f0.t === 'wt' && s.tg === 'ally' && f0.n < 0)) { if (t[0] === u || has(t[0], 'paid')) continue; }
    if (s.tg === 'pair') {
      const e = t.filter((x) => x.side === 1).length;
      if (f0.t === 'rope') { if (t[0].rope === t[1].i) continue; if (e === 1) continue; if (e === 0 && (b.zone.floor || !t.some((x) => floating(b, x) && !has(x, 'paid')))) continue; }
      else if (e !== 1) continue;
    }
    if (s.tg === 'pair2') {
      if (f0.t === 'sign') { if (t[0].debt <= 0 || t[0].side !== 0 || t[1].side !== 1) continue; }
      else if (f0.t === 'move') { if (t[0].side === t[1].side && !(t[1].side === 0 && floating(b, t[1]))) continue; if (t[0].wt <= (b.zone.floor ? 1 : 0)) continue; }
    }
    if (f0.t === 'debt' && s.tg === 'ally' && t[0].debt > 0) continue;
    if (f0.t === 'delay' && f0.n < 0 && t[0] === u) continue;
    out.push(a);
  }
  if (!out.length) out.push({ s: 'strike', t: [foes(b, u)[0]?.i ?? u.i] });
  return out;
}

/** Plays sensible moves until a time limit, so quick actions and slow ones are compared at the same moment. */
function rollout(c: Battle, ticks: number): void {
  const end = c.t + ticks;
  let k = 0;
  while (!c.over && k < 40) {
    advance(c);
    if (c.offer) { answer(c, false); continue; }
    if (c.over || c.actor < 0 || c.t >= end) break;
    act(c, rolloutPolicy(c, c.units[c.actor]));
    k++;
  }
}

export interface SearchOpt { /** How many ticks ahead it plays each option. */ depth: number; runs: number; items: boolean; banned?: Set<string> | null; noise?: number; /** False for a player who never saves a load up. */ hoard?: boolean; /** Count how close its choices are. */ track?: boolean }

/** Tally of the expert's decisions. A close one has two different moves within 4 points, about 1.3% of a boss's health. A forced one has a gap of 20 or more. */
export const decisions = { n: 0, close: 0, forced: 0 };

/** Builds a player that tries each sensible action, plays a few turns ahead, and keeps the best. */
export function searcher(o: SearchOpt): Policy {
  const hoard = o.hoard ?? !(o.banned?.has('setdown') && o.banned?.has('dropit'));
  const pol: Policy = (b, u) => {
    const cands = prune(b, u, legal(b, u), o.banned ?? null, o.items);
    if (cands.length === 1) return cands[0];
    let best = cands[0], bestV = -1e9;
    const byKind: Record<string, number> = {};
    for (const a of cands) {
      let v = 0;
      for (let k = 0; k < o.runs; k++) {
        const c = cloneBattle(b);
        c.seed = (b.seed ^ Math.imul(k + 1, 0x9e3779b1)) | 0;
        act(c, a);
        rollout(c, o.depth);
        v += evalState(c, hoard);
      }
      v = v / o.runs + (o.noise ? (rnd(b) - 0.5) * o.noise : 0);
      if (a.s === 'strike') v += 0.5;
      if (v > bestV) { bestV = v; best = a; }
      const kind = a.item ? 'item:' + a.item : (a.s as string);
      if (!(kind in byKind) || v > byKind[kind]) byKind[kind] = v;
    }
    if (o.track) {
      const vals = Object.values(byKind).sort((x, y) => y - x);
      decisions.n++;
      if (vals.length < 2 || vals[0] - vals[1] >= 20) decisions.forced++;
      else if (vals[0] - vals[1] <= 4) decisions.close++;
    }
    return best;
  };
  // Terms: play both answers ahead, three times as far as a normal move, and keep the better one.
  pol.offer = (b) => {
    const score = (yes: boolean): number => {
      let v = 0;
      for (let k = 0; k < Math.max(2, o.runs); k++) {
        const c = cloneBattle(b);
        c.seed = (b.seed ^ Math.imul(k + 7, 0x9e3779b1)) | 0;
        answer(c, yes);
        rollout(c, o.depth * 3);
        v += evalState(c, hoard);
      }
      return v;
    };
    return score(true) + (o.noise ? (rnd(b) - 0.5) * o.noise * 2 : 0) > score(false);
  };
  return pol;
}

/** Uses each chapter's mechanic as taught, looks one exchange ahead, and makes small mistakes. */
export const competent: Policy = searcher({ depth: 36, runs: 1, items: true, noise: 14 });
/** Looks two rounds ahead over every sensible action, items included. */
export const expert: Policy = searcher({ depth: 90, runs: 2, items: true, track: true });
