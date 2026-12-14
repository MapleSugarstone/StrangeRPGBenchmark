import { rnd } from '../../core/rng.ts';
import type { Action, AiHelp, Battle, Ev, Fx, Kind, Skill, Unit, UnitInit, Zone } from '../types.ts';
import { SKILLS } from '../data/skills.ts';
import { ENEMIES } from '../data/enemies.ts';
import { ITEMS } from '../data/items.ts';
import { OFFERS } from '../data/offers.ts';

// The battle rules. This file has no drawing or input code, so the game, the simulator, and the tests share it.

export const delayOf = (wt: number): number => 12 + Math.min(Math.max(wt, 0), 20);
export const heavyF = (wt: number): number => (12 + Math.min(Math.max(wt, 0), 30)) / 18;
export const lightF = (wt: number): number => Math.max(0.4, 1.3 - 0.05 * wt);
export const takenF = (wt: number): number => Math.min(1.24, Math.max(0.5, 1.24 - 0.04 * wt));
export const kindF = (k: Kind, wt: number): number => (k === 'heavy' ? heavyF(wt) : k === 'light' ? lightF(wt) : 1);

/** Close of Business gains this much for each weight its target carries over its own, up to LOAD_MAX. */
export const LOAD_STEP = 0.1;
export const LOAD_MAX = 30;
/** A member that holds another up on the line loses this share of its health each time. */
export const STRAIN = 0.1;

export const has = (u: Unit, trait: string): boolean => u.traits.includes(trait);
export const foes = (b: Battle, u: Unit): Unit[] => b.units.filter((x) => x.out === 0 && x.side !== u.side);
export const friends = (b: Battle, u: Unit): Unit[] => b.units.filter((x) => x.out === 0 && x.side === u.side);
export const living = (b: Battle): Unit[] => b.units.filter((x) => x.out === 0);
/** True when the unit has no weight in a zone where that makes it float. */
export const floating = (b: Battle, u: Unit): boolean => !b.zone.floor && !b.zone.heap && u.wt <= 0;
/** True when a hit between the two is at par: the same weight, in a place where that counts. */
export const atPar = (b: Battle, a: Unit, c: Unit): boolean => !!b.zone.par && a !== c && Math.abs(a.wt - c.wt) <= (b.rules.fisherman ? 1 : 0);
/** True when the party line keeps a sinking member up: another member on it weighs 3 or less. */
export const lineHolds = (b: Battle, u: Unit): boolean => !!holder(b, u);
/** The lightest other member on the line who weighs 3 or less, if there is one. */
export function holder(b: Battle, u: Unit): Unit | null {
  if (!has(u, 'tied')) return null;
  let best: Unit | null = null;
  for (const x of b.units) if (x !== u && x.side === u.side && x.out === 0 && x.wt <= 3 && (!best || x.wt < best.wt)) best = x;
  return best;
}

function ev(b: Battle, e: Ev): void { if (!b.quiet) b.ev.push(e); }
function floorOf(b: Battle, u: Unit): number { return Math.max(b.zone.floor ? 1 : 0, u.minWt); }

export function mkBattle(
  id: string, party: UnitInit[], enemies: UnitInit[], zone: Zone, seed: number,
  inv: Record<string, number> = {}, ropes: [number, number][] = [], noFlee = false, knots: string[] = [],
): Battle {
  const rules: Record<string, number> = {};
  for (const k of knots) rules[k] = 1;
  const b: Battle = { id, units: [], t: 0, seed, zone, envNext: 1e9, over: 0, actor: -1, cur: -1, acts: 0, inv: { ...inv }, ev: [], quiet: false, noFlee, rules, flags: {}, offer: null };
  for (const n of [...party, ...enemies]) {
    b.units.push({
      i: b.units.length, def: n.def, name: n.name, side: n.side, spr: n.spr, hp: n.hp, max: n.max, pow: n.pow, grd: n.grd,
      wt: n.wt, base: n.wt, cap: n.cap, minWt: n.minWt ?? 0, skills: n.skills.slice(), traits: n.traits ?? [], next: 0,
      out: n.hp > 0 ? 0 : 1, sink: 0, st: {}, rope: -1, debt: 0, due: 0, zero: 0, wind: null, cover: -1, turn: 0, used: {}, boss: !!n.boss,
      strike: n.strike ?? 'plain', spd: n.spd ?? 1,
      mH: n.side === 0 && rules.fist ? 1.2 : 1, mL: 1,
    });
  }
  for (const u of b.units) {
    if (has(u, 'paid')) { u.wt = 0; u.base = 0; }
    else if (zone.floor && u.wt < 1) { u.wt = 1; u.base = 1; }
    u.next = has(u, 'first') ? 0 : Math.round(delayOf(u.wt) * u.spd * (0.35 + 0.5 * rnd(b)));
  }
  for (const [x, y] of ropes) {
    const a = b.units[party.length + x], c = b.units[party.length + y];
    if (a && c) { a.rope = c.i; c.rope = a.i; }
  }
  if (rules.trapper) {
    // Trapper's hitch: the two lightest enemies that are free start the fight roped together.
    const free = b.units.filter((u) => u.side === 1 && u.out === 0 && u.rope < 0 && !u.boss && !has(u, 'bystander')).sort((p, q) => p.wt - q.wt);
    if (free.length >= 2) { free[0].rope = free[1].i; free[1].rope = free[0].i; }
  }
  const iv = zone.landing ?? zone.updraft ?? 0;
  if (iv) b.envNext = iv;
  return b;
}

export function cloneBattle(b: Battle): Battle {
  return {
    ...b,
    units: b.units.map((u) => ({ ...u, st: { ...u.st }, used: { ...u.used }, wind: u.wind ? { s: u.wind.s, t: u.wind.t.slice() } : null })),
    inv: { ...b.inv }, ev: [], quiet: true, flags: { ...b.flags }, offer: b.offer ? { ...b.offer } : null,
  };
}

/** The heaviest unit on a side. A tie goes to the preferred unit if it is among the heaviest. */
export function heaviest(b: Battle, side: number, prefer?: Unit): Unit | null {
  let best: Unit | null = null;
  for (const u of b.units) if (u.out === 0 && u.side === side && !has(u, 'bystander') && (!best || u.wt > best.wt)) best = u;
  if (prefer && best && prefer.out === 0 && prefer.wt === best.wt) return prefer;
  return best;
}

function checkCap(b: Battle, u: Unit): void {
  // On the heap nothing is pinned. A unit over its capacity sinks, and that is counted on its own turns.
  if (b.zone.heap) return;
  if (u.wt > u.cap && !u.st.pinned && u.out === 0) {
    u.st.pinned = 1;
    u.wind = null;
    ev(b, { e: 'pin', u: u.i });
  }
}

/** Adds or removes weight. Returns the change that happened. */
/** The lowest weight an enemy can bring a party member to. The bowline holds a member at 2, three times a fight. */
function bowline(b: Battle, u: Unit, n: number): number {
  const lo = floorOf(b, u);
  const hold = Math.max(lo, Math.min(u.wt, 2));
  if (!b.rules.bowline || (b.flags.bowline ?? 0) >= 3 || u.wt - n >= hold || hold <= lo) return lo;
  b.flags.bowline = (b.flags.bowline ?? 0) + 1;
  ev(b, { e: 'msg', s: 'The bowline holds ' + u.name + '. ' + ['No holds', 'One hold', 'Two holds'][3 - b.flags.bowline] + ' left.' });
  return hold;
}

export function addWt(b: Battle, u: Unit, d: number, by?: Unit): number {
  if (u.out || d === 0 || has(u, 'paid') || has(u, 'fixed')) return 0;
  if (by && by.side !== u.side && (u.st.braced || (d < 0 && has(u, 'grip')))) return 0;
  const before = u.wt;
  const lo = by && by.side !== u.side && u.side === 0 && d < 0 ? bowline(b, u, -d) : floorOf(b, u);
  u.wt = Math.max(lo, Math.min(99, u.wt + d));
  const real = u.wt - before;
  if (real !== 0) {
    ev(b, { e: 'wt', u: u.i, d: real, wt: u.wt });
    if (u.wt > 0) u.zero = 0;
    checkCap(b, u);
  }
  return real;
}

/** Moves weight from one unit to another. Returns how much moved. */
export function moveWt(b: Battle, from: Unit, to: Unit, n: number, by: Unit): number {
  if (from.out || to.out || from === to || has(from, 'paid') || has(to, 'paid') || has(from, 'fixed') || has(to, 'fixed')) return 0;
  if ((by.side !== from.side && (from.st.braced || has(from, 'grip'))) || (by.side !== to.side && to.st.braced)) return 0;
  const lo = by.side !== from.side && from.side === 0 ? bowline(b, from, n) : floorOf(b, from);
  const k = Math.max(0, Math.min(n, from.wt - lo, 99 - to.wt));
  if (k <= 0) return 0;
  from.wt -= k;
  ev(b, { e: 'wt', u: from.i, d: -k, wt: from.wt });
  to.wt += k;
  ev(b, { e: 'wt', u: to.i, d: k, wt: to.wt });
  if (to.wt > 0) to.zero = 0;
  checkCap(b, to);
  return k;
}

function unrope(b: Battle, u: Unit): void {
  if (u.rope < 0) return;
  const p = b.units[u.rope];
  ev(b, { e: 'rope', a: u.i, b: p.i, on: false });
  p.rope = -1;
  u.rope = -1;
}

function tie(b: Battle, x: Unit, y: Unit): void {
  if (x === y || x.out || y.out) return;
  if (x.rope === y.i) return;
  unrope(b, x);
  unrope(b, y);
  x.rope = y.i;
  y.rope = x.i;
  ev(b, { e: 'rope', a: x.i, b: y.i, on: true });
}

function checkEnd(b: Battle): void {
  if (b.over) return;
  if (!b.units.some((u) => u.side === 0 && u.out === 0)) { b.over = 2; ev(b, { e: 'end', win: false }); }
  else if (!b.units.some((u) => u.side === 1 && u.out === 0 && !has(u, 'bystander'))) { b.over = 1; ev(b, { e: 'end', win: true }); }
}

function kill(b: Battle, u: Unit): void {
  if (u.out) return;
  const partner = u.rope >= 0 ? b.units[u.rope] : null;
  u.hp = 0;
  u.out = 1;
  u.wind = null;
  unrope(b, u);
  ev(b, { e: 'ko', u: u.i });
  if (u.side === 1 && b.cur >= 0 && b.units[b.cur].side === 0) b.flags.kill = 1;
  const death = ENEMIES[u.def]?.death;
  if (death) for (const f of death) doFx(b, u, null, f, partner && partner.out === 0 ? [partner] : []);
  checkEnd(b);
}

/** A unit that weighed itself against another goes back to the weight it had before. */
function ownBack(b: Battle, u: Unit): void {
  const own = (b.flags['own' + u.i] ?? 0) - 1;
  b.flags['own' + u.i] = 0;
  if (own >= 0 && own !== u.wt && !has(u, 'fixed')) { const d = own - u.wt; u.wt = own; ev(b, { e: 'wt', u: u.i, d, wt: u.wt }); }
}

/** Takes a unit out of the fight under the heap. Nothing it would do when knocked out happens. */
function bury(b: Battle, u: Unit): void {
  if (u.out) return;
  // A Deadman Anchor brings its wearer back up once a fight, carrying only what it came with.
  if (has(u, 'deadman') && !u.used.deadman) {
    u.used.deadman = 999;
    u.sink = 0;
    const to = Math.min(u.wt, u.base, u.cap);
    if (to !== u.wt) { ev(b, { e: 'wt', u: u.i, d: to - u.wt, wt: to }); u.wt = to; }
    ev(b, { e: 'msg', s: u.name + ' comes back up.' });
    return;
  }
  u.out = 3;
  u.wind = null;
  unrope(b, u);
  ev(b, { e: 'bury', u: u.i });
  checkEnd(b);
}

/** Applies damage after all scaling. Half of it travels along a rope. */
function hurt(b: Battle, tg: Unit, amount: number, via?: string, k?: Kind): number {
  if (tg.out) return 0;
  const n = Math.max(1, Math.round(amount));
  tg.hp -= n;
  if (tg.hp <= 0 && has(tg, 'nine') && !tg.used.nine) { tg.used.nine = 999; tg.hp = 1; }
  let slipped = false;
  if (tg.hp <= 0 && tg.side === 0 && b.rules.slip && !b.flags.slip) { b.flags.slip = 1; tg.hp = 1; slipped = true; }
  ev(b, { e: 'dmg', u: tg.i, n, hp: Math.max(0, tg.hp), via, k });
  if (slipped) {
    // Slip knot: once a fight a member who would go down lets go of every weight instead.
    ev(b, { e: 'msg', s: 'The slip knot gives. ' + tg.name + ' lets go of everything.' });
    addWt(b, tg, -99);
  }
  if (via !== 'rope' && tg.rope >= 0 && n >= 2) {
    const p = b.units[tg.rope];
    if (p.out === 0) hurt(b, p, b.rules.sheep ? n : Math.floor(n / 2), 'rope');
  }
  if (tg.hp <= 0) kill(b, tg);
  return n;
}

/**
 * Expected or rolled damage of one hit. Pass roll 1 for the expected value. A piercing hit ignores guard, and a flat one
 * also ignores the target's weight. With the battle given, par and the knots that change a hit are counted.
 */
export function calcDmg(src: Unit, tg: Unit, k: Kind, m: number, pierce: boolean, roll: number, flat = false, b?: Battle): number {
  const pow = src.pow * (src.st.rattled ? 0.75 : 1);
  const knot = k === 'heavy' ? src.mH : k === 'light' ? src.mL : 1;
  const par = !!b && atPar(b, src, tg);
  const raw = Math.max(1, pow * m * kindF(k, src.wt) * knot - (pierce || par || tg.st.exposed ? 0 : tg.grd * 0.5));
  // A hit the anchor bend moved lands a fifth harder.
  // A member with the monkey's fist tied (mH over 1) braces for a third off, not half.
  const f = (flat ? 1 : takenF(tg.wt)) * (tg.st.braced ? (tg.mH > 1 ? 0.67 : 0.5) : 1) * (tg.st.marked ? 1.25 : 1) * (tg.st.exposed ? 1.5 : 1) * (tg.st.anchored ? 1.2 : 1);
  // The Sum takes a quarter of any hit that is not at par.
  let x = par ? (has(src, 'parstone') ? 2.5 : 2) : has(tg, 'sum') ? 0.25 : 1;
  if (b) {
    if (b.rules.zeppelin && tg.side === 0 && tg.wt === 0) x *= 0.67;
    if (b.rules.thief && tg.wt > tg.cap) x *= 1.25;
  }
  return raw * f * x * roll;
}

function setSt(b: Battle, u: Unit, id: string, n: number): void {
  if (u.out) return;
  if (u.boss && (id === 'seal' || id === 'pinned')) return;
  const turns = n + (b.cur === u.i ? 1 : 0);
  if ((u.st[id] ?? 0) < turns) u.st[id] = turns;
  ev(b, { e: 'st', u: u.i, id, on: true });
}

function recipients(b: Battle, u: Unit, f: Fx, tg: Unit[]): Unit[] {
  const to = 'to' in f ? f.to : undefined;
  if (!to) return tg.filter((x) => x.out === 0);
  if (to === 'self') return u.out === 0 || f.t === 'dmgpct' ? [u] : [];
  if (to === 'foes') return foes(b, u);
  if (to === 'friends') return friends(b, u);
  if (to === 'all') return living(b);
  if (to === 'others') return living(b).filter((x) => x !== u);
  const src = tg[0] ?? u;
  return src.rope >= 0 && b.units[src.rope].out === 0 ? [b.units[src.rope]] : [];
}

function payDebt(b: Battle, u: Unit): void {
  const owe = u.debt;
  u.debt = 0;
  u.due = 0;
  if (owe <= 0 || has(u, 'paid')) return;
  const pay = Math.max(0, Math.min(owe, u.wt - floorOf(b, u)));
  if (pay > 0) { u.wt -= pay; ev(b, { e: 'wt', u: u.i, d: -pay, wt: u.wt }); }
  const short = owe - pay;
  ev(b, { e: 'pay', u: u.i, n: pay, short });
  if (short > 0) hurt(b, u, short * (b.rules.debtor ? 0.06 : 0.04) * u.max, 'debt');
}

function clearBad(b: Battle, u: Unit): void {
  u.debt = 0;
  u.due = 0;
  for (const id of ['lien', 'seal', 'rattled', 'leak', 'marked']) {
    if (u.st[id]) { delete u.st[id]; ev(b, { e: 'st', u: u.i, id, on: false }); }
  }
}

function doFx(b: Battle, u: Unit, s: Skill | null, f: Fx, tg: Unit[]): void {
  if (b.over) return;
  switch (f.t) {
    case 'dmg': {
      const k = s && s.id === 'strike' ? u.strike : f.k;
      const list = recipients(b, u, f, tg);
      const hits = f.hits ?? 1;
      for (let h = 0; h < hits; h++) {
        const pool = f.hits ? foes(b, u) : list;
        if (!pool.length) break;
        const each = f.hits ? [pool[Math.floor(rnd(b) * pool.length)]] : pool;
        for (const x of each) {
          if (x.out) continue;
          let m = f.m;
          if (f.per === 'diff') m += 0.06 * Math.min(20, Math.max(0, x.wt - u.wt));
          if (f.per === 'light' && x.wt <= 3) m *= 1.5;
          if (f.per === 'load') m *= 1 + LOAD_STEP * Math.min(LOAD_MAX, Math.max(0, x.wt - x.base));
          hurt(b, x, calcDmg(u, x, k, m, !!f.pierce, 0.9 + 0.2 * rnd(b), !!f.flat, b), atPar(b, u, x) ? 'par' : undefined, k);
        }
      }
      break;
    }
    case 'heal':
      for (const x of recipients(b, u, f, tg)) {
        let who = x;
        if (x.st.lien) {
          const other = b.units.filter((y) => y.out === 0 && y.side !== x.side).sort((p, q) => p.hp / p.max - q.hp / q.max)[0];
          if (other) who = other;
        }
        const n = Math.min(who.max - who.hp, Math.max(1, Math.round(who.max * f.pct * (u.side === 0 && b.rules.granny ? 1.25 : 1))));
        who.hp += n;
        ev(b, { e: 'heal', u: who.i, n, hp: who.hp });
      }
      break;
    case 'wt':
      for (const x of recipients(b, u, f, tg)) addWt(b, x, f.n, u);
      break;
    case 'take':
      for (const x of recipients(b, u, f, tg)) moveWt(b, x, u, f.fill ? Math.max(0, Math.min(f.n, u.cap - u.wt)) : f.n + splice(b, u), u);
      break;
    case 'seize': {
      // It takes the weight from its target, and whatever it cannot get there it picks up off the heap.
      let got = 0;
      for (const x of tg) got += moveWt(b, x, u, f.n, u);
      if (got < f.n) addWt(b, u, f.n - got);
      break;
    }
    case 'match': {
      // The unit picks up loose weight, or sets some down, until it weighs what the target weighs.
      const x = tg[0];
      if (!x || has(u, 'fixed') || has(u, 'paid')) break;
      // A unit that keeps its own weight in mind goes back to it later.
      if (f.keep && !b.flags['own' + u.i]) b.flags['own' + u.i] = u.wt + 1;
      const d = Math.max(floorOf(b, u), Math.min(99, x.wt)) - u.wt;
      if (d !== 0) { u.wt += d; ev(b, { e: 'wt', u: u.i, d, wt: u.wt }); if (u.wt > 0) u.zero = 0; checkCap(b, u); }
      break;
    }
    case 'own':
      ownBack(b, u);
      break;
    case 'setwt': {
      const d = f.n - u.wt;
      if (d !== 0) { u.wt = f.n; u.base = f.n; ev(b, { e: 'wt', u: u.i, d, wt: u.wt }); }
      break;
    }
    case 'give':
      for (const x of tg) moveWt(b, u, x, f.n + splice(b, u), u);
      break;
    case 'drop':
      for (const x of tg) moveWt(b, u, x, Math.max(0, u.wt - u.base), u);
      break;
    case 'shed':
      // The unit keeps its own weight and lets go of what was put on it.
      for (const x of tg) addWt(b, x, Math.min(0, x.base - x.wt), u);
      break;
    case 'move':
      if (tg.length >= 2) moveWt(b, tg[0], tg[1], f.n + splice(b, u), u);
      break;
    case 'rope':
      if (tg.length >= 2) for (let i = 0; i + 1 < tg.length; i += 2) tie(b, tg[i], tg[i + 1]);
      else if (tg.length === 1) tie(b, u, tg[0]);
      break;
    case 'cut':
      for (const x of tg) {
        if (x.rope < 0) continue;
        const p = b.units[x.rope];
        unrope(b, x);
        for (const y of [x, p]) if (y.side !== u.side && f.m > 0) hurt(b, y, calcDmg(u, y, 'plain', f.m, false, 0.9 + 0.2 * rnd(b), false, b), 'rope');
      }
      break;
    case 'st':
      for (const x of recipients(b, u, f, tg)) if (!(f.id === 'lien' && x.side !== u.side && has(x, 'solvent'))) setSt(b, x, f.id, f.n);
      break;
    case 'delay':
      for (const x of recipients(b, u, f, tg)) x.next = Math.max(b.t, x.next + (x.boss && f.n > 0 ? Math.ceil(f.n / 2) : f.n));
      break;
    case 'now':
      for (const x of tg) x.next = b.t;
      break;
    case 'debt':
      for (const x of recipients(b, u, f, tg)) {
        if (has(x, 'paid') || (x.side !== u.side && (x.st.braced || has(x, 'solvent')))) continue;
        addWt(b, x, f.n);
        x.debt += f.owe;
        // Debtor's hitch: every debt falls due a turn sooner.
        const due = b.rules.debtor ? Math.max(1, f.due - 1) : f.due;
        x.due = x.due > 0 ? Math.min(x.due, due) : due + (b.cur === x.i ? 1 : 0);
        ev(b, { e: 'debt', u: x.i, owe: x.debt, due: x.due });
      }
      break;
    case 'clear':
      for (const x of recipients(b, u, f, tg)) clearBad(b, x);
      break;
    case 'sign':
      if (tg.length >= 2 && tg[0].debt > 0) {
        const [a, c] = tg;
        c.debt += a.debt;
        c.due = c.due > 0 ? Math.min(c.due, a.due) : Math.max(1, a.due);
        a.debt = 0; a.due = 0;
        ev(b, { e: 'debt', u: a.i, owe: 0, due: 0 });
        ev(b, { e: 'debt', u: c.i, owe: c.debt, due: c.due });
      }
      break;
    case 'even':
      if (tg.length >= 2) {
        const [a, c] = tg[0].wt >= tg[1].wt ? [tg[0], tg[1]] : [tg[1], tg[0]];
        moveWt(b, a, c, Math.floor((a.wt - c.wt) / 2), u);
      }
      break;
    case 'swap':
      if (tg.length >= 2) {
        const [a, c] = tg[0].wt >= tg[1].wt ? [tg[0], tg[1]] : [tg[1], tg[0]];
        moveWt(b, a, c, Math.min(f.n, a.wt - c.wt), u);
      }
      break;
    case 'reset':
      for (const x of tg) {
        addWt(b, x, x.base - x.wt);
        clearBad(b, x);
        unrope(b, x);
        if (!x.boss) x.wind = null;
      }
      break;
    case 'audit':
      for (const x of tg) {
        const diff = Math.abs(x.wt - x.base);
        if (diff > 0) hurt(b, x, Math.max(1, u.pow * f.m * diff) * (0.9 + 0.2 * rnd(b)), undefined, 'plain');
        if (x.out === 0) addWt(b, x, x.base - x.wt);
      }
      break;
    case 'interest':
      for (const x of living(b)) if (x.debt > 0) { x.debt += f.n; ev(b, { e: 'debt', u: x.i, owe: x.debt, due: x.due }); }
      break;
    case 'foreclose':
      for (const x of living(b)) {
        if (x.debt <= 0) continue;
        x.debt = 0; x.due = 0;
        addWt(b, x, -99);
        hurt(b, x, calcDmg(u, x, 'heavy', f.m, false, 0.9 + 0.2 * rnd(b)), 'debt');
      }
      break;
    case 'dmgpct':
      for (const x of recipients(b, u, f, tg)) hurt(b, x, x.max * f.pct, 'debt');
      break;
    case 'cover':
      for (const x of tg) if (x !== u) x.cover = u.i;
      break;
    case 'unwind':
      for (const x of tg) {
        if (!x.wind) continue;
        // A boss that was stopped once cannot be stopped during its next wind-up.
        if (x.st.ready) { ev(b, { e: 'msg', s: x.name + ' was ready for that.' }); continue; }
        x.wind = null;
        ev(b, { e: 'skip', u: x.i, why: 'stopped' });
        ownBack(b, x);
        if (x.boss) { x.st.ready = 99; ev(b, { e: 'st', u: x.i, id: 'ready', on: true }); }
      }
      break;
    case 'offer':
      if (!b.flags['offer.' + f.id]) { b.flags['offer.' + f.id] = 1; b.offer = { id: f.id, by: u.i }; ev(b, { e: 'offer', u: u.i, id: f.id }); }
      break;
    case 'flag':
      b.flags[f.id] = f.n;
      break;
    case 'merge': {
      // Every debt on the unit's enemies moves onto the heaviest of them, grows, and gets a new term.
      const side = foes(b, u).filter((x) => !has(x, 'paid'));
      let sum = 0;
      for (const x of side) { sum += x.debt; if (x.debt > 0) { x.debt = 0; x.due = 0; ev(b, { e: 'debt', u: x.i, owe: 0, due: 0 }); } }
      if (sum > 0 && side.length) {
        const top = side.reduce((p, q) => (q.wt > p.wt ? q : p));
        top.debt = sum + f.add; top.due = f.due;
        ev(b, { e: 'debt', u: top.i, owe: top.debt, due: top.due });
      }
      break;
    }
  }
}

/** Short splice: Tare's own moves carry 2 more weight. */
function splice(b: Battle, u: Unit): number { return u.def === 'tare' && b.rules.splice ? 2 : 0; }

/** False for a unit that cannot brace. */
export function canBrace(_b: Battle, u: Unit): boolean { return u.out === 0; }

function useSkill(b: Battle, u: Unit, s: Skill, t: number[]): void {
  let tg = t.map((i) => b.units[i]).filter((x) => x && x.out === 0);
  let from: Unit | null = null;
  const aimed = (s.tg === 'enemy' || s.tg === 'any' || s.tg === 'other') && s.fx.some((f) => f.t === 'dmg' && !f.to && !f.hits);
  if (aimed && tg.length) {
    let x = tg[0];
    if (x.side !== u.side) {
      const taunt = b.units.find((y) => y.out === 0 && y.side === x.side && y.st.taunt);
      if (taunt) x = taunt;
      else if (x.cover >= 0 && b.units[x.cover].out === 0) x = b.units[x.cover];
    }
    if (b.zone.pull) {
      const h = heaviest(b, x.side, x);
      if (h && h !== x) { x = h; ev(b, { e: 'pull', u: x.i }); }
    } else if (b.rules.anchor && x.side === 0 && u.side === 1) {
      // Anchor bend: a hit aimed at the lightest of the party lands on the heaviest.
      const mine = friends(b, x);
      const low = mine.reduce((p, q) => (q.wt < p.wt ? q : p));
      const h = heaviest(b, 0, x);
      if (low === x && h && h !== x && h.wt > x.wt) { from = x; x = h; x.st.anchored = 1; ev(b, { e: 'pull', u: x.i }); }
    }
    tg = [x];
  }
  ev(b, { e: 'use', u: u.i, s: s.id, name: s.name, t: tg.map((x) => x.i), say: s.say });
  // The anchor bend moves the hit. Weight that comes with the hit stays with the member it was aimed at.
  for (const f of s.fx) doFx(b, u, s, f, from && f.t === 'wt' && from.out === 0 ? [from] : tg);
  for (const x of b.units) if (x.st.anchored) delete x.st.anchored;
  if (s.cd) u.used[s.id] = s.cd + 1;
}

function endTurn(b: Battle, u: Unit, sp: number): void {
  for (const id of Object.keys(u.st)) {
    if (id === 'braced' || id === 'pinned' || id === 'taunt') continue;
    if (--u.st[id] <= 0) { delete u.st[id]; ev(b, { e: 'st', u: u.i, id, on: false }); }
  }
  for (const id of Object.keys(u.used)) if (id !== 'nine' && --u.used[id] <= 0) delete u.used[id];
  u.turn++;
  b.acts++;
  b.cur = -1;
  if (u.side === 0) {
    const r = b.rules;
    if (r.catspaw) sp *= u.wt <= 3 ? 0.85 : u.wt >= 12 ? 1.15 : 1;
    if (r.looseend) sp *= u.def === 'tare' ? 0.8 : 1.05;
    if (r.splice && u.def === 'tare') sp *= 1.1;
    if (r.tally) { b.flags.tally = (b.flags.tally ?? 0) + 1; if (b.flags.tally % 4 === 0) { sp *= 0.6; ev(b, { e: 'msg', s: 'Fourth knot on the tally. ' + u.name + ' is quick.' }); } }
    if (r.bitter && b.flags.kill) sp *= 0.5;
  }
  b.flags.kill = 0;
  if (u.out === 0) u.next = b.t + Math.max(4, Math.round(delayOf(u.wt) * sp * u.spd * (u.st.quick ? 0.6 : 1)));
}

/** True when something keeps a weightless unit in the fight: a knot, a rope to weight, or the party line. */
export function held(b: Battle, u: Unit): boolean {
  if (has(u, 'knot')) return true;
  if (u.rope >= 0 && b.units[u.rope].out === 0 && b.units[u.rope].wt > 0) return true;
  return has(u, 'tied') && b.units.some((x) => x !== u && x.side === u.side && x.out === 0 && x.wt > 0);
}

/** Start-of-turn upkeep. Returns true when the unit gets to choose an action. */
function beginTurn(b: Battle, u: Unit): boolean {
  b.cur = u.i;
  ev(b, { e: 'turn', u: u.i });
  if (u.st.braced) { delete u.st.braced; ev(b, { e: 'st', u: u.i, id: 'braced', on: false }); }
  delete u.st.taunt;
  for (const x of b.units) if (x.cover === u.i) x.cover = -1;
  if (has(u, 'ballast') && u.wt < u.base && !b.flags['own' + u.i]) addWt(b, u, Math.min(2, u.base - u.wt));
  // A unit that settles files away whatever it was handed, unless that was more than it can hold.
  if (has(u, 'settles') && u.wt > u.base && u.wt <= u.cap) { ev(b, { e: 'msg', s: u.name + ' files it away.' }); addWt(b, u, u.base - u.wt); }
  if (has(u, 'grow')) addWt(b, u, 2);
  if (has(u, 'mirror')) {
    const f = foes(b, u);
    if (f.length) { const top = f.reduce((p, q) => (q.wt > p.wt ? q : p)); addWt(b, u, top.wt - u.wt); }
  }
  if (u.st.leak) addWt(b, u, -1);
  if (u.due > 0 && --u.due === 0) payDebt(b, u);
  if (u.out || b.over) return false;
  if (b.zone.heap && !has(u, 'fixed') && !has(u, 'paid')) {
    if (u.wt <= u.cap) { u.sink = 0; b.flags['held' + u.i] = 0; }
    else if (u.boss) {
      // A boss is too big to bury. The load comes down on it, it stays open for three turns, and it loses this one.
      u.st.exposed = 3;
      u.wind = null;
      ev(b, { e: 'msg', s: 'More than ' + u.name + ' can hold. The load comes down on it.' });
      ev(b, { e: 'st', u: u.i, id: 'exposed', on: true });
      addWt(b, u, Math.min(0, u.base - u.wt));
      hurt(b, u, u.max * 0.15, 'debt');
      if (u.out || b.over) return false;
      ev(b, { e: 'skip', u: u.i, why: 'pinned' });
      endTurn(b, u, 1);
      return false;
    } else if (lineHolds(b, u)) {
      // The line keeps it up, and the one holding the other end pays for that with health.
      const h = holder(b, u) as Unit;
      u.sink = 0;
      b.flags['held' + u.i] = 1;
      ev(b, { e: 'sink', u: u.i, held: true, left: 0, by: h.i });
      hurt(b, h, Math.max(1, h.max * STRAIN), 'line');
      if (b.over) return false;
    } else {
      b.flags['held' + u.i] = 0;
      if (++u.sink >= 3) { bury(b, u); return false; }
      ev(b, { e: 'sink', u: u.i, held: false, left: 3 - u.sink });
    }
  }
  if (floating(b, u) && !has(u, 'driftborn') && !has(u, 'paid')) {
    u.zero++;
    // Kite hitch: an enemy with no weight goes after one turn.
    if (u.zero > (u.side === 1 && b.rules.kite ? 1 : 2) && !held(b, u)) {
      u.out = 2;
      u.wind = null;
      unrope(b, u);
      ev(b, { e: 'away', u: u.i });
      checkEnd(b);
      return false;
    }
  } else u.zero = 0;
  if (u.st.pinned) {
    delete u.st.pinned;
    if (u.wt > u.cap) { const d = u.cap - u.wt; u.wt = u.cap; ev(b, { e: 'wt', u: u.i, d, wt: u.wt }); }
    ev(b, { e: 'skip', u: u.i, why: 'pinned' });
    // Round turn: a pinned unit that is not a boss loses a second turn.
    if (b.rules.roundturn && !u.boss && !u.used.pin2) { u.used.pin2 = 4; u.st.pinned = 1; }
    if (has(u, 'overload')) {
      // More than it can hold: the load comes down on it, and it stays open for three turns.
      u.st.exposed = 3;
      ev(b, { e: 'st', u: u.i, id: 'exposed', on: true });
      addWt(b, u, Math.min(0, u.base - u.wt));
      hurt(b, u, u.max * 0.18, 'debt');
      if (u.out || b.over) return false;
    }
    endTurn(b, u, 1);
    return false;
  }
  if (u.wind && u.side === 1 && b.rules.stopper && !b.flags.stop) {
    // Stopper knot: the first move an enemy winds up lands a turn late.
    b.flags.stop = 1;
    ev(b, { e: 'msg', s: 'The stopper knot holds. ' + u.name + ' needs another turn.' });
    endTurn(b, u, 0.6);
    return false;
  }
  if (u.wind) {
    const w = u.wind;
    u.wind = null;
    if (u.st.ready) { delete u.st.ready; ev(b, { e: 'st', u: u.i, id: 'ready', on: false }); }
    const s = SKILLS[w.s];
    let t = w.t.filter((i) => b.units[i].out === 0);
    if (!t.length && s.tg === 'enemy') { const f = foes(b, u); if (f.length) t = [f[Math.floor(rnd(b) * f.length)].i]; }
    useSkill(b, u, s, t);
    endTurn(b, u, s.sp ?? 1);
    return false;
  }
  return true;
}

/** True when the unit may use the skill now. */
export function usable(b: Battle, u: Unit, s: Skill): boolean {
  if (u.used[s.id]) return false;
  if (u.st.seal && s.id !== u.skills[0]) return false;
  const k = s.id === 'strike' ? u.strike : s.kind;
  if (k === 'heavy' && floating(b, u) && s.id !== u.skills[0]) return false;
  return true;
}

function targetSets(b: Battle, u: Unit, tg: string): number[][] {
  const al = living(b).map((x) => x.i);
  const fo = foes(b, u).map((x) => x.i);
  const fr = friends(b, u).map((x) => x.i);
  switch (tg) {
    case 'enemy': return fo.map((i) => [i]);
    case 'ally': return fr.map((i) => [i]);
    case 'self': return [[u.i]];
    case 'any': return al.map((i) => [i]);
    case 'other': return al.filter((i) => i !== u.i).map((i) => [i]);
    case 'enemies': return fo.length ? [fo] : [];
    case 'allies': return [fr];
    case 'all': return [al];
    case 'pair': { const o: number[][] = []; for (let i = 0; i < al.length; i++) for (let j = i + 1; j < al.length; j++) o.push([al[i], al[j]]); return o; }
    case 'pair2': { const o: number[][] = []; for (const i of al) for (const j of al) if (i !== j) o.push([i, j]); return o; }
  }
  return [];
}

/** Every action the unit can take now. */
export function legal(b: Battle, u: Unit): Action[] {
  const out: Action[] = [];
  for (const id of u.skills) {
    const s = SKILLS[id];
    if (!s || !usable(b, u, s)) continue;
    for (const t of targetSets(b, u, s.tg)) out.push({ s: id, t });
  }
  if (canBrace(b, u)) out.push({ s: 'brace', t: [u.i] });
  if (u.side === 0) {
    for (const id of Object.keys(b.inv)) {
      if (b.inv[id] <= 0 || !ITEMS[id]) continue;
      for (const t of targetSets(b, u, ITEMS[id].tg)) out.push({ item: id, t });
    }
  }
  return out;
}

function doAction(b: Battle, u: Unit, a: Action): void {
  if (a.item) {
    const it = ITEMS[a.item];
    if (it && (b.inv[a.item] ?? 0) > 0) {
      b.inv[a.item]--;
      const tg = a.t.map((i) => b.units[i]).filter((x) => x && x.out === 0);
      ev(b, { e: 'use', u: u.i, s: 'item:' + it.id, name: it.name, t: tg.map((x) => x.i) });
      for (const f of it.fx) doFx(b, u, null, f, tg);
    }
    // Alpine butterfly: an item takes half the time.
    endTurn(b, u, b.rules.butterfly && u.side === 0 ? 0.35 : 0.7);
    return;
  }
  if (a.s === 'flee') {
    if (!b.noFlee && rnd(b) < 0.7) { b.over = 3; ev(b, { e: 'msg', s: 'Got away.' }); return; }
    ev(b, { e: 'msg', s: "Can't get away." });
    endTurn(b, u, 0.8);
    return;
  }
  if (a.s === 'brace' || !a.s) {
    u.st.braced = 1;
    ev(b, { e: 'use', u: u.i, s: 'brace', name: 'Brace', t: [u.i] });
    ev(b, { e: 'st', u: u.i, id: 'braced', on: true });
    if (u.side === 0 && b.rules.reef && u.hp < u.max) {
      const n = Math.min(u.max - u.hp, Math.max(1, Math.round(u.max * 0.06)));
      u.hp += n;
      ev(b, { e: 'heal', u: u.i, n, hp: u.hp });
    }
    endTurn(b, u, 0.8);
    return;
  }
  const s = SKILLS[a.s];
  if (s.wind) {
    u.wind = { s: s.id, t: a.t.slice() };
    ev(b, { e: 'tele', u: u.i, s: s.id, name: s.name, t: a.t.slice() });
    endTurn(b, u, s.ws ?? 0.6);
    return;
  }
  useSkill(b, u, s, a.t);
  endTurn(b, u, s.sp ?? 1);
}

function aiHelp(b: Battle, u: Unit): AiHelp {
  const r = () => rnd(b);
  return {
    foes: foes(b, u), friends: friends(b, u), r,
    pick: (a) => a[Math.floor(r() * a.length)],
    low: (a) => a.reduce((p, q) => (q.hp / q.max < p.hp / p.max ? q : p)),
    heavy: (a) => a.reduce((p, q) => (q.wt > p.wt ? q : p)),
    light: (a) => a.reduce((p, q) => (q.wt < p.wt ? q : p)),
    hpPct: u.hp / u.max,
  };
}

/** Picks targets for an enemy's skill from its aim hint. */
export function aimFor(b: Battle, u: Unit, s: Skill, h: AiHelp): number[] {
  const aim = s.aim ?? 'rand';
  const fo = h.foes, fr = h.friends;
  switch (s.tg) {
    case 'self': return [u.i];
    case 'enemies': return fo.map((x) => x.i);
    case 'allies': return fr.map((x) => x.i);
    case 'all': return living(b).map((x) => x.i);
    case 'ally': {
      if (aim === 'self') return [u.i];
      if (aim === 'boss') { const boss = fr.find((x) => x.boss); if (boss) return [boss.i]; }
      return [h.low(fr).i];
    }
    default: {
      if (!fo.length) return [];
      let pool = fo;
      if (aim === 'norope') { const p = fo.filter((x) => x.rope < 0); if (p.length) pool = p; }
      if (aim === 'nodebt') { const p = fo.filter((x) => x.debt <= 0 && !has(x, 'paid')); if (p.length) pool = p; }
      if (aim === 'weighty') { const p = fo.filter((x) => x.wt > 0 && !has(x, 'paid')); if (p.length) pool = p; }
      if (aim === 'tare') { const p = fo.filter((x) => x.def === 'tare'); if (p.length) pool = p; }
      if (aim === 'full') {
        // The one with the least room left under its capacity.
        const p = fo.filter((x) => !has(x, 'fixed') && !has(x, 'paid') && !x.st.braced);
        if (p.length) return [p.reduce((q, r) => (r.cap - r.wt < q.cap - q.wt ? r : q)).i];
      }
      if (aim === 'low') return [h.low(pool).i];
      if (aim === 'heavy') return [h.heavy(pool).i];
      if (aim === 'light') return [h.light(pool).i];
      return [h.pick(pool).i];
    }
  }
}

function aiPick(b: Battle, u: Unit): Action {
  const def = ENEMIES[u.def];
  const h = aiHelp(b, u);
  if (def?.ai) {
    const a = def.ai(b, u, h);
    if (a && a.s && SKILLS[a.s] && usable(b, u, SKILLS[a.s])) return a;
  }
  let id = u.skills[0];
  if (def?.cyc) {
    const k = 'cyc' + u.i;
    const n = b.flags[k] ?? 0;
    b.flags[k] = n + 1;
    id = def.cyc[n % def.cyc.length];
  } else if (def?.pat) {
    const opts = def.pat[u.turn % def.pat.length].split('|');
    id = opts[Math.floor(rnd(b) * opts.length)];
  } else if (u.skills.length > 1) id = u.skills[Math.floor(rnd(b) * u.skills.length)];
  let s = SKILLS[id];
  if (!s || !usable(b, u, s)) s = SKILLS[u.skills[0]];
  return { s: s.id, t: aimFor(b, u, s, h) };
}

function doEnv(b: Battle): void {
  const z = b.zone;
  if (z.landing) {
    ev(b, { e: 'env', id: 'landing' });
    for (const u of living(b)) if (u.wt > 0) hurt(b, u, u.wt * (z.landK ?? 3) * (u.st.braced ? 0.5 : 1), 'land');
    b.envNext = b.t + z.landing;
  } else if (z.updraft) {
    ev(b, { e: 'env', id: 'updraft' });
    for (const u of living(b)) if (!has(u, 'driftborn') && u.minWt === 0) addWt(b, u, -1);
    b.envNext = b.t + z.updraft;
  }
}

function nextUnit(b: Battle): Unit | null {
  let best: Unit | null = null;
  for (const u of b.units) if (u.out === 0 && (!best || u.next < best.next)) best = u;
  return best;
}

/** Runs the fight until a party unit needs an order or the fight ends. Returns what happened. */
export function advance(b: Battle): Ev[] {
  b.ev = [];
  let guard = 0;
  while (!b.over && !b.offer && guard++ < 500) {
    const u = nextUnit(b);
    if (!u) { checkEnd(b); break; }
    if (b.envNext <= u.next) { b.t = b.envNext; doEnv(b); continue; }
    b.t = u.next;
    if (!beginTurn(b, u)) continue;
    if (u.side === 0) { b.actor = u.i; break; }
    doAction(b, u, aiPick(b, u));
  }
  return b.ev;
}

/** Carries out the waiting party unit's order. Call advance afterward. */
export function act(b: Battle, a: Action): Ev[] {
  b.ev = [];
  const u = b.units[b.actor];
  b.actor = -1;
  if (u && u.out === 0 && !b.over) doAction(b, u, a);
  return b.ev;
}

/** Signs or refuses the terms on offer. Call advance afterward. */
export function answer(b: Battle, yes: boolean): Ev[] {
  b.ev = [];
  const o = b.offer;
  b.offer = null;
  if (!o || b.over) return b.ev;
  const def = OFFERS[o.id];
  const by = b.units[o.by];
  if (!def || !by || by.out) return b.ev;
  const say = yes ? def.sayYes : def.sayNo;
  if (say) ev(b, { e: 'msg', s: (def.voice ?? by.name) + ': "' + say + '"' });
  const keep = b.cur;
  b.cur = by.i;
  for (const f of yes ? def.yes : def.no) doFx(b, by, null, f, foes(b, by));
  b.cur = keep;
  b.flags['signed.' + o.id] = yes ? 1 : 0;
  checkEnd(b);
  return b.ev;
}

/** Predicts who acts next, from current waits and weights. An entry of -1 is the zone event. */
export function upcoming(b: Battle, n: number): number[] {
  const us = living(b).map((u) => ({ i: u.i, t: u.i === b.actor ? b.t : u.next, d: delayOf(u.wt) * u.spd * (u.st.quick ? 0.6 : 1) }));
  let env = b.envNext;
  const iv = b.zone.landing ?? b.zone.updraft ?? 0;
  const out: number[] = [];
  while (out.length < n && us.length) {
    let best = us[0];
    for (const x of us) if (x.t < best.t) best = x;
    if (iv && env <= best.t) { out.push(-1); env += iv; continue; }
    out.push(best.i);
    best.t += best.d;
  }
  return out;
}
