// The fight engine. Pure and deterministic for a given seed. The game view and the balance tool both drive it.
import { T, stoneMax, stoneAtk, CARVINGS, LESSONS, type DmgType, type Tradition } from './tuning';
import { QUICK, THING, type FightDef } from './fights';

export type Kind = 'stone' | 'keeper' | 'us' | 'count' | 'quick' | 'stood' | 'thing';

export interface Loadout {
  lv: number; massFrac: number; name: string;
  carvings: string[]; passives: string[]; accretions: string[]; deep: string[];
  keeper: boolean; us: boolean; count: boolean;
  lessons: string[]; tradition: Tradition; jar: number;
  /** True once the Stone has learned to quicken. */
  quicken: boolean;
  /** Years until Again's next pass, or null before Again joins. */
  again: number | null;
  losses: number; lessonsOn: boolean;
}

export interface Unit {
  id: number; side: 0 | 1; kind: Kind; tid: string; name: string; spr: string;
  mass: number; max: number; atk: number; def: number; speed: number;
  next: number; alive: boolean; inert: boolean; held: boolean; passive: boolean;
  line: number; born: number; stage: number; ageless: boolean; gen: number;
  guardUntil: number; shield: number; soft: number; softUntil: number;
  rot: number; rotNext: number; rotBase: number;
  frost: number; mortar: number; hitSince: number;
  ai: string; mem: Record<string, number>; intent: string;
  vuln: Partial<Record<DmgType, number>> | null; big: number; holds: number;
}

export interface Line {
  id: number; side: 0 | 1; t: string; name: string;
  heirs: number; feud: number; gen: number; tradition: number; blessed: number;
  memory: DmgType[]; resist: Partial<Record<DmgType, number>>;
  noInherit: boolean; gone: boolean; heirAt: number; orphan: boolean; killer: number; warnedGen: number;
}

export type Pending = { type: 'turn'; unit: number } | { type: 'lesson'; options: string[] } | { type: 'release' };

export interface Ev { k: string; a?: number; b?: number; n?: number; s?: string; t?: DmgType }

export type Action =
  | { a: 'fall'; target: number } | { a: 'stand' } | { a: 'wait' } | { a: 'jar' }
  | { a: 'carve'; id: string; target?: number }
  | { a: 'quicken' } | { a: 'icefall' } | { a: 'tradition'; v: Tradition }
  | { a: 'grow' } | { a: 'etch'; target: number } | { a: 'bloom' }
  | { a: 'warn'; target: number } | { a: 'seal'; target: number } | { a: 'hurry' }
  | { a: 'vent' } | { a: 'shelter' }
  | { a: 'cut'; target: number } | { a: 'tend' } | { a: 'ward'; target: number }
  | { a: 'lesson'; id: string };

export interface Stats {
  stoneTurns: number; minFrac: number; acts: Record<string, number>; leads: number; lastLead: number;
  kills: Record<string, number>; ended: number; left: number; toppled: number; stands: number; quickens: number; decisions: number;
}

export interface Battle {
  def: FightDef; load: Loadout; t: number; seed: number;
  units: Unit[]; lines: Line[];
  awe: number; cover: number; countN: number; quickUses: number; quick: boolean; jar: number;
  tradition: Tradition; lessons: string[];
  tagged: boolean; waited: boolean; rowUntil: number; heated: boolean;
  againOn: boolean; againUsed: boolean;
  sched: { t: number; ev: string; n?: number }[];
  meters: Record<string, { v: number; max: number }>;
  pending: Pending | null; over: null | 'win' | 'lose' | 'pushed'; stalled: boolean;
  log: Ev[]; dread: number; grace: number; stats: Stats;
  lastRing: number; baseMax: number; flags: Record<string, number>; initStrength: number;
}

const has = (list: string[], id: string): boolean => list.indexOf(id) >= 0;

function rnd(b: Battle): number {
  b.seed = (b.seed + 0x6d2b79f5) | 0;
  let x = Math.imul(b.seed ^ (b.seed >>> 15), 1 | b.seed);
  x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
}

function blank(b: Battle, p: Partial<Unit> & { side: 0 | 1; kind: Kind; name: string; spr: string; max: number }): Unit {
  const u: Unit = {
    id: b.units.length, tid: '', mass: p.max, atk: 0, def: 0, speed: 0, next: Infinity, alive: true, inert: false, held: false, passive: false,
    line: -1, born: 0, stage: 1, ageless: true, gen: 1, guardUntil: -1, shield: 0, soft: 0, softUntil: 0,
    rot: 0, rotNext: Infinity, rotBase: 0, frost: 0, mortar: 0, hitSince: 0, ai: 'none', mem: {}, intent: '', vuln: null, big: 1, holds: -1, ...p,
  };
  b.units.push(u);
  return u;
}

const ev = (b: Battle, e: Ev): void => { b.log.push(e); };
/** True while a Stand Fast still covers this unit. */
export const guarding = (b: Battle, u: Unit): boolean => b.t <= u.guardUntil;
/** Count a warned blow that landed on a Stone that was not standing fast. */
function big(b: Battle): void {
  b.flags.warn = 1;
  if (!guarding(b, b.units[0])) b.flags.bigHits = (b.flags.bigHits ?? 0) + 1;
}
export const stone = (b: Battle): Unit => b.units[0];
export const keeperOf = (b: Battle): Unit | null => b.units.find((u) => u.kind === 'keeper' && u.alive) ?? null;
export const unitOf = (b: Battle, kind: Kind): Unit | null => b.units.find((u) => u.kind === kind && u.side === 0 && u.alive) ?? null;
/** Living enemy units that can be targeted, with the fight's main body first. */
export const enemies = (b: Battle): Unit[] => b.units.filter((u) => u.side === 1 && u.alive && !u.inert && !u.passive && !u.held)
  .sort((x, y) => rank(b, x) - rank(b, y) || x.id - y.id);
const rank = (b: Battle, u: Unit): number => { const i = (b.def.focus ?? []).indexOf(u.tid); return i < 0 ? 99 : i; };
export const members = (b: Battle): Unit[] => b.units.filter((u) => u.side === 1 && u.alive && u.kind === 'quick');
export const stoodOf = (b: Battle, line: number): Unit[] => b.units.filter((u) => u.kind === 'stood' && u.alive && !u.inert && u.line === line);
export const partyStood = (b: Battle): Unit[] => b.units.filter((u) => u.kind === 'stood' && u.alive && u.side === 0);
const keeperLine = (b: Battle): Line | null => b.lines.find((l) => l.side === 0) ?? null;

export function gainAwe(b: Battle, n: number): void {
  const v = Math.max(0, Math.min(T.aweMax, b.awe + n));
  if (v !== b.awe) { b.awe = v; ev(b, { k: 'awe', n: v }); }
}

export function heal(b: Battle, u: Unit, n: number): void {
  const d = Math.min(u.max - u.mass, Math.max(0, Math.round(n)));
  if (d > 0) { u.mass += d; ev(b, { k: 'heal', b: u.id, n: d }); }
}

function spawnMember(b: Battle, L: Line, age: number): Unit {
  const tm = QUICK[L.t];
  const ease = L.side === 1 ? 1 - Math.min(T.lossEaseMax, T.lossEase * b.load.losses) : 1;
  const ageless = !!tm.ageless;
  const stage = ageless ? 1 : age >= T.stageEnd[1] ? 2 : age >= T.stageEnd[0] ? 1 : 0;
  const u = blank(b, {
    side: 1, kind: 'quick', tid: L.t, name: tm.name, spr: tm.spr, max: Math.round(tm.mass * ease), atk: tm.atk * ease, def: tm.def, speed: tm.speed,
    line: L.id, born: b.t - age, stage, ageless, gen: L.gen, ai: 'quick',
  });
  u.next = b.t + 3 + Math.floor(rnd(b) * tm.speed);
  u.intent = intentOf(b, u);
  return u;
}

function addThing(b: Battle, tid: string, next: number): Unit {
  const tm = THING[tid];
  const ease = 1 - Math.min(T.lossEaseMax, T.lossEase * b.load.losses);
  return blank(b, {
    side: 1, kind: 'thing', tid, name: tm.name, spr: tm.spr, max: Math.round(tm.mass * ease), atk: tm.atk * ease, def: tm.def, speed: tm.speed,
    ai: tm.ai, vuln: tm.vuln ?? null, passive: !!tm.passive, big: tm.big ?? 1, next: tm.speed > 0 ? next : Infinity,
  });
}

function addStood(b: Battle, side: 0 | 1, line: number, mass: number): Unit {
  return blank(b, { side, kind: 'stood', tid: 'stood', name: 'Stood', spr: 'stood', max: Math.max(8, Math.round(mass)), def: 0.2, line });
}

function spawnKeeper(b: Battle, L: Line, stage: number): Unit {
  const s = stone(b);
  const quick = !!b.def.quickTime;
  const u = blank(b, {
    side: 0, kind: 'keeper', tid: 'keeper', name: quick ? 'One' : 'Keeper', spr: quick ? 'one' : 'keeper',
    max: Math.round(b.baseMax * (quick ? 0.7 : T.keeper.mass) * (L.orphan ? 0.75 : 1)), atk: s.atk * (quick ? 0.55 : T.keeper.atk), def: quick ? 0.15 : 0,
    line: L.id, born: b.t - (stage === 1 ? T.stageEnd[0] : 0), stage, ageless: quick, gen: L.gen, ai: 'keeper',
  });
  u.next = b.t + 4;
  L.orphan = false;
  return u;
}

export function start(def: FightDef, load: Loadout, seed: number): Battle {
  const b: Battle = {
    def, load, t: 0, seed: seed | 0, units: [], lines: [],
    awe: 0, cover: 0, countN: 0, quickUses: 0, quick: false, jar: load.jar,
    tradition: load.tradition, lessons: load.lessons.slice(),
    tagged: false, waited: false, rowUntil: -1, heated: false, againOn: false, againUsed: false,
    sched: def.sched.map((s) => ({ ...s })), meters: {}, pending: null, over: null, stalled: false,
    log: [], dread: 0, grace: 0,
    stats: { stoneTurns: 0, minFrac: 1, acts: {}, leads: 0, lastLead: 0, kills: {}, ended: 0, left: 0, toppled: 0, stands: 0, quickens: 0, decisions: 0 },
    lastRing: -99, baseMax: stoneMax(load.lv), flags: {}, initStrength: 1,
  };
  const acc = load.accretions;
  const max = b.baseMax;
  const s = blank(b, {
    side: 0, kind: 'stone', tid: 'stone', name: 'Stone', spr: 'stone', max, atk: stoneAtk(load.lv),
    def: 0.1 + (has(acc, 'bands') ? 0.12 : 0) + (load.name === 'mark' ? 0.15 : 0),
  });
  s.mass = Math.max(1, Math.round(max * load.massFrac));
  s.next = def.quickTime ? 14 : 12;
  s.guardUntil = has(acc, 'soot') ? T.guardSpan : -1;
  if (load.keeper) {
    const L: Line = {
      id: b.lines.length, side: 0, t: 'keeper', name: 'Keepers', heirs: 99, feud: 99, gen: 1, tradition: 0, blessed: 0,
      memory: [], resist: {}, noInherit: false, gone: false, heirAt: Infinity, orphan: false, killer: -1, warnedGen: 0,
    };
    b.lines.push(L);
    spawnKeeper(b, L, 1);
  }
  if (load.us) {
    const u = blank(b, { side: 0, kind: 'us', tid: 'us', name: 'Us', spr: 'us', max: Math.round(max * T.us.mass), atk: s.atk * T.us.atk });
    u.next = 10;
  }
  if (load.count || def.joinCount) {
    const u = blank(b, { side: 0, kind: 'count', tid: 'count', name: 'Count', spr: 'count', max: Math.round(max * T.count.mass), atk: s.atk * T.count.atk, def: 0.3 });
    u.next = 16;
    b.countN = T.count.start - (load.name === 'marker' ? 1 : 0);
  }
  for (const ld of def.lines) {
    const tm = QUICK[ld.t];
    const L: Line = {
      id: b.lines.length, side: 1, t: ld.t, name: tm.name, heirs: ld.heirs, feud: Math.max(1, ld.feud - (load.name === 'grandmother' ? 1 : 0)),
      gen: 1, tradition: 0, blessed: 0, memory: [], resist: {}, noInherit: false, gone: false, heirAt: Infinity, orphan: false, killer: -1, warnedGen: 0,
    };
    b.lines.push(L);
    for (let i = 0; i < (ld.stood ?? 0); i++) addStood(b, 1, L.id, tm.mass * 1.2);
    spawnMember(b, L, def.ch === 1 && b.lines.filter((l) => l.side === 1).length === 1 ? 22 : 6 + Math.floor(rnd(b) * 20));
  }
  def.things.forEach((tid, i) => addThing(b, tid, Math.round(THING[tid].speed * (0.45 + 0.35 * i))));
  if (load.name === 'marker') for (const u of b.units) if (u.side === 1 && isFinite(u.next)) u.next += 8;
  b.awe = Math.max(0, T.aweStart + (has(acc, 'heap') ? 2 : 0) - (load.name === 'plinth' ? 1 : 0));
  if (def.id === 'walkers') b.meters.slip = { v: 0, max: 4 };
  if (def.id === 'foundation') b.meters.set = { v: 0, max: 100 };
  if (def.id === 'brace') b.meters.haul = { v: 0, max: 8 };
  if (def.id === 'carrier') b.meters.carry = { v: 0, max: 4 };
  if (def.id === 'rust') b.meters.corrode = { v: 0, max: 40 };
  // Each loss gives the meter fights more room, so nobody loses the same one forever.
  const room = Math.min(4, load.losses);
  for (const id of ['slip', 'haul', 'carry']) if (b.meters[id]) b.meters[id].max += room;
  if (b.meters.set) b.meters.set.max += room * 25;
  if (load.again !== null && load.again <= 320 && def.id !== 'carrier') {
    b.sched.push({ t: Math.max(1, load.again), ev: 'again_on' });
    b.sched.push({ t: Math.max(1, load.again) + T.againSpan * (has(acc, 'antenna') ? 1.5 : 1), ev: 'again_off' });
  }
  for (const u of b.units) if (u.ai === 'settle') u.intent = 'Settle';
  b.initStrength = strength(b);
  return b;
}

/** A rough measure of what the enemy side still has, for the lead-change statistic. */
function strength(b: Battle): number {
  let s = 0;
  for (const u of b.units) if (u.side === 1 && u.alive && !u.inert && u.kind !== 'stood' && !u.passive) s += u.mass;
  for (const L of b.lines) if (L.side === 1 && !L.gone) s += L.heirs * QUICK[L.t].mass;
  if (b.def.surviveUntil) s += Math.max(0, b.def.surviveUntil - b.t);
  return Math.max(1, s);
}

function effDef(b: Battle, u: Unit): number {
  let d = u.def;
  if (u.kind === 'quick' && !u.ageless) d += T.stageDef[u.stage];
  if (u.tid === 'keystone' && b.units.some((x) => x.tid === 'buttress' && x.alive)) d += 0.45;
  if (b.againOn && b.def.id === 'foundation' && u.kind === 'thing') d -= 0.2;
  if (u.softUntil > b.t) d -= u.soft;
  if (u.kind === 'keeper' && u.stage === 2 && has(b.lessons, 'knees')) d += 0.25;
  return Math.max(0, Math.min(0.85, d));
}

function partyAura(b: Battle): number {
  return Math.min(T.stoodMax, partyStood(b).length) * (has(b.lessons, 'roots') ? 0.12 : T.auraParty);
}

/** The multiplier a blow of this type gets against this target, without variance. Returns a note for the view. */
export function multAgainst(b: Battle, to: Unit, type: DmgType, warned = false): { m: number; note: string } {
  let m = 1;
  let note = '';
  if (to.side === 1) {
    if (to.kind === 'quick') {
      const st = to.ageless ? 1 : to.stage;
      if (type !== 'true') {
        let vs = T.vsStage[type][st];
        if (type === 'crush' && st === 0 && has(b.load.accretions, 'pin')) vs = 0.9;
        m *= vs;
        if (vs < 1) note = st === 0 ? 'glance' : 'hard';
        if (vs > 1) note = 'weak';
        const r = b.lines[to.line].resist[type] ?? 1;
        if (r < 1) { m *= r; note = 'resist'; }
      }
      m *= 1 - T.auraEnemy * Math.min(T.stoodMax, stoodOf(b, to.line).length);
    } else if (to.kind === 'stood') {
      m *= T.vsStood[type];
      if (T.vsStood[type] > 1) note = 'weak';
      if (T.vsStood[type] < 1) note = 'hard';
    } else if (type !== 'true') {
      const v = to.vuln?.[type] ?? 1;
      m *= v;
      if (v > 1) note = 'weak';
      if (v < 1) note = v === 0 ? 'none' : 'hard';
    }
    m *= 1 - effDef(b, to);
  } else {
    if (guarding(b, to) || (guarding(b, stone(b)) && b.load.name === 'mark')) { m *= warned ? 0.5 : 0.8; note = 'guard'; }
    if (to.kind === 'stone') {
      m *= 1 - T.coverCut * b.cover;
      if (b.rowUntil > b.t) m *= 0.8;
    }
    m *= 1 - partyAura(b);
    m *= 1 - effDef(b, to);
  }
  return { m, note };
}

/** Deal damage. `base` already holds the attacker's side of the sum. */
function strike(b: Battle, from: Unit | null, to: Unit, type: DmgType, base: number): number {
  const warned = !!b.flags.warn;
  b.flags.warn = 0;
  if (!to.alive || to.held) return 0;
  if (to.side === 0 && to.shield > 0) {
    to.shield--;
    ev(b, { k: 'hit', a: from ? from.id : -1, b: to.id, n: 0, t: type, s: 'shield' });
    return 0;
  }
  const { m, note } = multAgainst(b, to, type, warned);
  if (m <= 0) { ev(b, { k: 'hit', a: from ? from.id : -1, b: to.id, n: 0, t: type, s: 'none' }); return 0; }
  const dmg = Math.max(1, Math.round(base * m * (0.92 + rnd(b) * 0.16)));
  to.mass -= dmg;
  to.hitSince += dmg;
  ev(b, { k: 'hit', a: from ? from.id : -1, b: to.id, n: dmg, t: type, s: note });
  if (to.kind === 'stone') {
    b.stats.minFrac = Math.min(b.stats.minFrac, Math.max(0, to.mass) / b.baseMax);
    if (b.t - b.lastRing >= 10) { b.lastRing = b.t; gainAwe(b, 1); }
    if (from && from.alive && has(b.load.accretions, 'collar')) strike(b, null, from, 'true', dmg * 0.15);
  }
  if (to.mass <= 0) kill(b, to, type, from);
  return dmg;
}

function recomputeResist(L: Line): void {
  L.resist = {};
  for (const t of L.memory) L.resist[t] = T.resist;
}

function clearInheritance(b: Battle, L: Line): void {
  L.noInherit = false;
  L.memory = [];
  L.resist = {};
  L.tradition = 0;
  ev(b, { k: 'text', s: `${L.name}: the heir inherits nothing.` });
}

function endLine(b: Battle, L: Line, left: boolean): void {
  L.gone = true;
  L.heirAt = Infinity;
  for (const u of b.units) {
    if (u.line !== L.id || !u.alive) continue;
    if (u.kind === 'stood') u.inert = true;
    else { u.alive = false; u.next = Infinity; }
  }
  gainAwe(b, 2);
  if (left) { b.grace++; b.stats.left++; ev(b, { k: 'leave', n: L.id }); } else { b.stats.ended++; ev(b, { k: 'end', n: L.id }); }
}

function nextHeir(b: Battle, L: Line): void {
  if (L.heirs > 0) { L.heirs--; L.heirAt = b.t + T.heirDelay; } else endLine(b, L, false);
}

function kill(b: Battle, u: Unit, type: DmgType, from: Unit | null): void {
  u.alive = false;
  u.mass = 0;
  u.next = Infinity;
  ev(b, { k: 'die', b: u.id });
  if (u.kind === 'stone') { b.over = 'lose'; return; }
  if (u.side === 0) {
    if (u.kind === 'keeper') {
      const L = keeperLine(b)!;
      L.heirAt = b.t + T.orphanDelay;
      L.orphan = true;
      if (from && from.line >= 0) L.killer = from.line;
    } else if (u.kind === 'us') { b.cover = 0; b.sched.push({ t: b.t + 40, ev: 'return', n: u.id }); } else if (u.kind === 'count') b.sched.push({ t: b.t + 40, ev: 'return', n: u.id });
    return;
  }
  if (u.kind === 'quick') {
    const L = b.lines[u.line];
    b.dread++;
    b.stats.kills[type] = (b.stats.kills[type] ?? 0) + 1;
    if (b.meters.slip) meter(b, 'slip', -1);
    if (L.noInherit) clearInheritance(b, L);
    else if (type !== 'true') {
      L.memory.push(type);
      if (L.memory.length > 1) L.memory.shift();
      recomputeResist(L);
    }
    nextHeir(b, L);
  } else if (u.kind === 'stood') {
    const L = b.lines[u.line];
    b.stats.toppled++;
    if (type === 'rot') ev(b, { k: 'text', s: 'A Stood falls to time.' });
    else {
      L.feud += 2;
      b.dread += 2;
      ev(b, { k: 'text', s: `${L.name}: their dead are down. The feud deepens.` });
    }
  } else {
    if (u.holds >= 0) release(b, u, 0.1);
    if (u.tid === 'buttress') meter(b, 'set', -15);
  }
}

function release(b: Battle, grip: Unit, hurt: number): void {
  const held = b.units[grip.holds];
  grip.holds = -1;
  if (!held || !held.held) return;
  held.held = false;
  held.next = b.t + 5;
  ev(b, { k: 'free', b: held.id });
  if (hurt > 0 && held.alive) {
    held.mass = Math.max(1, held.mass - Math.round(held.max * hurt));
    ev(b, { k: 'hit', a: -1, b: held.id, n: Math.round(held.max * hurt), t: 'cold', s: '' });
  }
}

function stand(b: Battle, u: Unit): void {
  u.alive = false;
  u.next = Infinity;
  b.stats.stands++;
  const L = b.lines[u.line];
  gainAwe(b, 2 + (b.load.name === 'grandmother' ? 1 : 0));
  if (u.side === 0) {
    const mine = partyStood(b);
    if (mine.length >= T.stoodMax) mine[0].alive = false;
    const st = addStood(b, 0, L.id, u.max * 0.8);
    ev(b, { k: 'stand', b: u.id, a: st.id });
    if (has(b.load.passives, 'oath')) heal(b, stone(b), b.baseMax * 0.08);
    L.heirAt = b.t + T.heirDelay;
    return;
  }
  L.feud -= 1;
  if (L.noInherit) clearInheritance(b, L); else L.tradition += 1;
  let sid = -1;
  if (stoodOf(b, L.id).length < T.stoodMax) sid = addStood(b, 1, L.id, u.max * 1.2).id;
  ev(b, { k: 'stand', b: u.id, a: sid });
  if (L.feud <= 0) endLine(b, L, true); else nextHeir(b, L);
}

function offerLesson(b: Battle): void {
  const pool = Object.keys(LESSONS).filter((id) => !has(b.lessons, id));
  if (pool.length < 2) return;
  const a = pool.splice(Math.floor(rnd(b) * pool.length), 1)[0];
  const c = pool[Math.floor(rnd(b) * pool.length)];
  b.pending = { type: 'lesson', options: [a, c] };
}

function ageUp(b: Battle, u: Unit): void {
  if (u.stage < 2) {
    u.stage++;
    u.mem.i = 0;
    u.intent = intentOf(b, u);
    ev(b, { k: 'stage', b: u.id, n: u.stage });
    if (u.kind === 'keeper' && u.stage === 2 && b.load.lessonsOn) offerLesson(b);
  } else stand(b, u);
}

const isPlayer = (b: Battle, u: Unit): boolean => u.kind === 'stone' || u.kind === 'us' || u.kind === 'count' || (u.kind === 'keeper' && !!b.def.quickTime);

interface Next { t: number; pr: number; kind: string; id: number }

function nextEvent(b: Battle): Next | null {
  let best: Next | null = null;
  const take = (t: number, pr: number, kind: string, id: number): void => {
    if (!isFinite(t)) return;
    if (!best || t < best.t || (t === best.t && (pr < best.pr || (pr === best.pr && id < best.id)))) best = { t, pr, kind, id };
  };
  b.sched.forEach((s, i) => take(s.t, 0, 'sched', i));
  for (const u of b.units) {
    if (!u.alive || u.inert) continue;
    if ((u.kind === 'quick' || u.kind === 'keeper') && !u.ageless && !u.held) take(u.born + T.stageEnd[u.stage], 1, 'age', u.id);
    if (u.rot > 0) take(u.rotNext, 3, 'rot', u.id);
    if (!u.held) take(u.next, 4, 'turn', u.id);
  }
  for (const L of b.lines) if (!L.gone) take(L.heirAt, 2, 'heir', L.id);
  return best;
}

export function run(b: Battle): void {
  let guard = 0;
  const cap = b.def.cap ?? 900;
  while (!b.over && !b.pending) {
    const e = nextEvent(b);
    if (!e || ++guard > 20000 || e.t > cap) { b.stalled = true; b.over = 'lose'; break; }
    b.t = Math.max(b.t, e.t);
    process(b, e);
    checkEnd(b);
  }
  if (b.over && !b.log.some((x) => x.k === 'over')) ev(b, { k: 'over', s: b.over });
}

function process(b: Battle, e: Next): void {
  if (e.kind === 'sched') {
    const s = b.sched.splice(e.id, 1)[0];
    doSched(b, s);
  } else if (e.kind === 'age') ageUp(b, b.units[e.id]);
  else if (e.kind === 'heir') {
    const L = b.lines[e.id];
    L.heirAt = Infinity;
    L.gen++;
    if (L.side === 0) {
      const u = spawnKeeper(b, L, has(b.lessons, 'memory') ? 1 : 0);
      ev(b, { k: 'heir', a: u.id, n: L.id, s: '' });
    } else {
      const u = spawnMember(b, L, 0);
      const marks = Object.keys(L.resist).map((t) => t[0].toUpperCase() + t.slice(1));
      const bits: string[] = [];
      if (marks.length) bits.push(`resists ${marks.join(' and ')}`);
      if (L.tradition > 0) bits.push(`tradition ${L.tradition}`);
      ev(b, { k: 'heir', a: u.id, n: L.id, s: bits.join(', ') });
    }
  } else if (e.kind === 'rot') {
    const u = b.units[e.id];
    u.rot--;
    u.rotNext = u.rot > 0 ? b.t + 10 : Infinity;
    strike(b, null, u, 'rot', u.rotBase);
  } else {
    const u = b.units[e.id];
    ev(b, { k: 'turn', a: u.id });
    if (isPlayer(b, u)) {
      if (u.kind === 'stone') trackLead(b);
      b.stats.decisions++;
      b.pending = { type: 'turn', unit: u.id };
    } else if (u.kind === 'keeper') keeperTurn(b, u);
    else { enemyTurn(b, u); u.hitSince = 0; }
  }
}

function trackLead(b: Battle): void {
  const lead = stone(b).mass / b.baseMax - strength(b) / b.initStrength;
  const sign = lead > 0.05 ? 1 : lead < -0.05 ? -1 : 0;
  if (sign !== 0 && b.stats.lastLead !== 0 && sign !== b.stats.lastLead) b.stats.leads++;
  if (sign !== 0) b.stats.lastLead = sign;
}

function doSched(b: Battle, s: { t: number; ev: string; n?: number }): void {
  const st = stone(b);
  switch (s.ev) {
    case 'drift':
      for (let i = 0; i < (s.n ?? 1); i++) { const u = addThing(b, 'drift', b.t + 6 + i * 5); ev(b, { k: 'spawn', a: u.id }); }
      break;
    case 'surge':
      ev(b, { k: 'text', s: 'The surge lands.' });
      big(b);
      strike(b, null, st, 'true', b.baseMax * 0.45);
      for (const p of partyStood(b)) strike(b, null, p, 'true', p.max * 0.5);
      break;
    case 'set':
      meter(b, 'set', 2);
      b.sched.push({ t: b.t + 10, ev: 'set' });
      break;
    case 'again_on':
      b.againOn = true;
      gainAwe(b, 2);
      ev(b, { k: 'again', n: 1 });
      break;
    case 'again_off':
      b.againOn = false;
      ev(b, { k: 'again', n: 0 });
      break;
    case 'return': {
      const u = b.units[s.n ?? -1];
      if (u && !u.alive) { u.alive = true; u.mass = Math.round(u.max * 0.5); u.next = b.t + 6; ev(b, { k: 'spawn', a: u.id }); }
      break;
    }
    case 'drop': {
      const g = b.units[s.n ?? -1];
      if (g && g.alive && g.holds >= 0) { release(b, g, 0.3); g.alive = false; ev(b, { k: 'die', b: g.id }); }
      break;
    }
  }
}

function meter(b: Battle, id: string, d: number): void {
  const m = b.meters[id];
  if (!m) return;
  m.v = Math.max(0, Math.min(m.max, m.v + d));
  ev(b, { k: 'meter', s: id, n: m.v });
  if (id === 'corrode') {
    const st = stone(b);
    st.max = Math.round(b.baseMax * (1 - m.v / 100));
    if (st.mass > st.max) st.mass = st.max;
  }
}

function checkEnd(b: Battle): void {
  if (b.over) return;
  if (!stone(b).alive) { b.over = 'lose'; return; }
  for (const id of ['set', 'haul', 'carry']) { const m = b.meters[id]; if (m && m.v >= m.max) { b.over = 'lose'; return; } }
  if (b.meters.slip && b.meters.slip.v >= b.meters.slip.max) { b.over = 'pushed'; return; }
  const d = b.def;
  if (d.surviveUntil) { if (b.t >= d.surviveUntil) b.over = 'win'; return; }
  if (d.winOn) { if (!b.units.some((u) => u.tid === d.winOn && u.alive)) b.over = 'win'; return; }
  const active = b.units.some((u) => u.side === 1 && u.alive && !u.inert && !u.passive && u.kind !== 'stood');
  const coming = b.lines.some((L) => L.side === 1 && !L.gone && isFinite(L.heirAt)) || b.sched.some((s) => s.ev === 'drift');
  if (!active && !coming) b.over = 'win';
}

// ---------------------------------------------------------------- automatic turns

function keeperTurn(b: Battle, u: Unit): void {
  const st = stone(b);
  const L = keeperLine(b)!;
  const foes = enemies(b);
  let base = u.atk * T.stageDmg[u.stage] * (has(b.lessons, 'whet') ? 1.2 : 1);
  let mode: Tradition = b.tradition;
  if (mode !== 'tend' && foes.length === 0) mode = 'tend';
  ev(b, { k: 'move', a: u.id, s: mode === 'harry' ? 'Harry' : mode === 'tend' ? 'Tend' : 'Ward' });
  if (mode === 'tend') {
    heal(b, st, b.baseMax * T.keeper.tend * (u.stage === 2 ? 1.5 : 1) * (has(b.lessons, 'milkjar') ? 1.5 : 1));
  } else if (mode === 'harry') {
    const q = foes.filter((x) => x.kind === 'quick');
    const pool = q.length ? q : foes.filter((x) => x.kind !== 'stood').length ? foes.filter((x) => x.kind !== 'stood') : foes;
    pool.sort((x, y) => (x.kind === 'quick' ? x.stage : 9) - (y.kind === 'quick' ? y.stage : 9) || x.mass - y.mass);
    const tg = pool[0];
    if (L.killer === tg.line && has(b.lessons, 'avenger')) base *= 1.3;
    strike(b, u, tg, 'cut', base);
  } else {
    const pool = foes.filter((x) => isFinite(x.next)).sort((x, y) => x.next - y.next);
    const tg = pool[0] ?? foes[0];
    tg.next += has(b.lessons, 'wardcraft') ? 9 : T.keeper.wardDelay;
    strike(b, u, tg, 'cut', base * 0.5);
  }
  if (b.load.name === 'warm') heal(b, st, b.baseMax * 0.02);
  u.next = b.t + T.keeper.int[u.stage] * (u.stage === 0 && has(b.lessons, 'hands') ? 0.75 : 1);
}

function enemyTurn(b: Battle, u: Unit): void {
  const st = stone(b);
  const keeper = keeperOf(b);
  const row = b.rowUntil > b.t;
  if (u.kind === 'quick') {
    const L = b.lines[u.line];
    const tm = QUICK[L.t];
    const stg = u.ageless ? 1 : u.stage;
    const list = tm.moves[stg].length ? tm.moves[stg] : tm.moves[1];
    const i = (u.mem.i ?? 0) % list.length;
    u.mem.i = i + 1;
    let mv = list[i];
    const base = u.atk * (u.ageless ? 1 : T.stageDmg[stg]) * (1 + T.traditionDmg * L.tradition);
    const refuser = b.load.name === 'refuser';
    if (mv === 'firedouse') mv = b.heated ? 'douse' : 'fire';
    if (mv === 'topple' && (row || partyStood(b).length === 0)) mv = 'split';
    if (mv === 'bless' && L.blessed >= 2) mv = 'chip';
    ev(b, { k: 'move', a: u.id, s: MOVE_NAME[mv] ?? mv });
    switch (mv) {
      case 'chip': strike(b, u, st, 'true', base * 0.8); break;
      case 'split': strike(b, u, st, 'true', base); break;
      case 'fire': b.heated = true; strike(b, u, st, 'true', base * 0.3); break;
      case 'douse': b.heated = false; big(b); strike(b, u, st, 'true', base * 1.9); break;
      case 'saw': big(b); strike(b, u, st, 'true', base * 1.7); break;
      case 'harry': strike(b, u, keeper && !row ? keeper : st, 'true', base * 0.9); break;
      case 'topple': strike(b, u, partyStood(b)[0], 'true', base * 1.6); break;
      case 'bless': L.blessed++; L.tradition++; ev(b, { k: 'text', s: `${L.name}: the old one teaches.` }); break;
      case 'strike': strike(b, u, keeper && !row && rnd(b) < 0.6 ? keeper : st, 'true', base); break;
      case 'rope': b.flags.roped = b.t + 20; strike(b, u, keeper && !row ? keeper : st, 'true', base * 0.5); break;
      case 'shove':
        if (guarding(b, st) || refuser) ev(b, { k: 'text', s: 'The shove does nothing.' }); else { meter(b, 'slip', 1); big(b); }
        strike(b, u, st, 'true', base * 0.5);
        break;
      case 'bed':
        if (!refuser) { if (b.meters.set) meter(b, 'set', 2); else { st.mortar = Math.min(4, st.mortar + 1); ev(b, { k: 'meter', s: 'mortar', n: st.mortar }); } }
        strike(b, u, st, 'true', base * 0.3);
        break;
    }
    u.intent = intentOf(b, u);
    u.next = b.t + tm.speed * (u.ageless ? 1 : T.stageInt[stg]) * (b.againOn && stg === 0 ? 1.5 : 1);
    return;
  }
  const base = u.atk;
  switch (u.ai) {
    case 'frost': {
      const i = (u.mem.i ?? 0) % 3;
      u.mem.i = i + 1;
      if (i < 2) {
        ev(b, { k: 'move', a: u.id, s: 'Freeze' });
        st.frost++;
        strike(b, u, st, 'true', base * 0.3);
        u.intent = i === 1 ? 'Thaw' : '';
      } else {
        ev(b, { k: 'move', a: u.id, s: 'Thaw' });
        big(b);
        strike(b, u, st, 'true', b.baseMax * 0.11 * Math.max(1, st.frost) * (u.atk / 3) ** 0.25);
        st.frost = 0;
        u.intent = '';
      }
      break;
    }
    case 'drift': ev(b, { k: 'move', a: u.id, s: 'Ram' }); strike(b, u, st, 'true', base); break;
    case 'settle': ev(b, { k: 'move', a: u.id, s: 'Settle' }); big(b); strike(b, u, st, 'true', base); break;
    case 'brace': {
      if (u.hitSince >= u.max * 0.07) ev(b, { k: 'text', s: 'The haul slips.' });
      else { ev(b, { k: 'move', a: u.id, s: 'Haul' }); meter(b, 'haul', 1); }
      strike(b, u, keeper && rnd(b) < 0.25 ? keeper : st, 'true', base * 0.8);
      break;
    }
    case 'bell':
      ev(b, { k: 'move', a: u.id, s: 'Toll' });
      gainAwe(b, -3);
      for (const p of b.units) if (p.side === 0 && p.alive && isFinite(p.next)) p.next += 6;
      break;
    case 'rust': {
      ev(b, { k: 'move', a: u.id, s: 'Corrode' });
      meter(b, 'corrode', guarding(b, st) ? 2 : 5);
      strike(b, u, st, 'true', base * 0.6);
      u.mem.i = (u.mem.i ?? 0) + 1;
      if (u.mem.i % 2 === 0 && b.units.filter((x) => x.tid === 'spot' && x.alive).length < 3) { const s2 = addThing(b, 'spot', b.t + 10); ev(b, { k: 'spawn', a: s2.id }); }
      break;
    }
    case 'spot': ev(b, { k: 'move', a: u.id, s: 'Spread' }); meter(b, 'corrode', 2); strike(b, u, st, 'true', base * 0.3); break;
    case 'tongue': {
      const i = (u.mem.i ?? 0) % 4;
      u.mem.i = i + 1;
      const adds = b.units.filter((x) => x.tid === 'frost3' && x.alive).length;
      if (i === 0 || i === 2) {
        const others = b.units.filter((x) => x.side === 0 && x.alive && !x.held && x.kind !== 'stone' && x.kind !== 'stood');
        const g = (u.mem.g = (u.mem.g ?? 0) + 1);
        if (i === 0 && g > 0 && others.length) {
          const tg = others[Math.floor(rnd(b) * others.length)];
          ev(b, { k: 'move', a: u.id, s: 'Gather' });
          tg.held = true;
          const grip = addThing(b, 'grip', Infinity);
          grip.holds = tg.id;
          ev(b, { k: 'hold', b: tg.id, a: grip.id });
          b.sched.push({ t: b.t + 60, ev: 'drop', n: grip.id });
        } else {
          ev(b, { k: 'move', a: u.id, s: 'Carry' });
          meter(b, 'carry', 1);
          strike(b, u, st, 'true', base * 0.5);
        }
      } else if (i === 3 && adds < 2) {
        ev(b, { k: 'move', a: u.id, s: 'Calve' });
        const f = addThing(b, 'frost3', b.t + 12);
        ev(b, { k: 'spawn', a: f.id });
      } else { ev(b, { k: 'move', a: u.id, s: 'Grind' }); strike(b, u, st, 'true', base * 1.3); }
      u.intent = (u.mem.i ?? 0) % 4 === 2 ? 'Carry' : '';
      if (!b.flags.last && u.alive && u.mass <= u.max * 0.5) {
        b.flags.last = 1;
        ev(b, { k: 'scene', s: 'c6_again' });
        gainAwe(b, T.aweMax);
        strike(b, null, u, 'true', u.max * 0.2 / Math.max(0.2, 1 - effDef(b, u)));
      }
      break;
    }
  }
  u.next = b.t + u.speed * (u.tid === 'tongue' && b.flags.last ? 0.7 : 1);
}

/** The warning a Quick enemy shows for its next move, if that move is worth standing fast for. */
function intentOf(b: Battle, u: Unit): string {
  if (u.kind !== 'quick' || u.side !== 1) return u.intent;
  const tm = QUICK[b.lines[u.line].t];
  const stg = u.ageless ? 1 : u.stage;
  const list = tm.moves[stg].length ? tm.moves[stg] : tm.moves[1];
  const nx = list[(u.mem.i ?? 0) % list.length];
  return nx === 'saw' ? 'Saw' : nx === 'firedouse' ? (b.heated ? 'Douse' : '') : nx === 'topple' ? 'Topple' : nx === 'shove' ? 'Shove' : '';
}

const MOVE_NAME: Record<string, string> = {
  chip: 'Chip', split: 'Split', fire: 'Set fire', douse: 'Douse', saw: 'Saw', harry: 'Harry', topple: 'Topple', bless: 'Teach',
  strike: 'Strike', rope: 'Rope', shove: 'Shove', bed: 'Mortar',
};

// ------------------------------------------------------------------ player turns

export function quickenCost(b: Battle): number {
  if (b.quickUses === 0 && has(b.load.passives, 'own')) return 0;
  return Math.round(b.baseMax * (T.quickenCost + T.quickenStep * b.quickUses) * (b.load.name === 'refuser' ? 0.67 : 1));
}

export function carveCost(b: Battle, id: string): number {
  return Math.max(1, CARVINGS[id].cost - (has(b.load.deep, id) ? 1 : 0));
}

const targetable = enemies;

export function legal(b: Battle): Action[] {
  const p = b.pending;
  const out: Action[] = [];
  if (!p || b.over) return out;
  if (p.type === 'lesson') return p.options.map((id) => ({ a: 'lesson', id }) as Action);
  if (p.type === 'release') return [{ a: 'vent' }, { a: 'shelter' }];
  const u = b.units[p.unit];
  const foes = targetable(b);
  const quick = foes.filter((x) => x.kind === 'quick');
  if (u.kind === 'stone') {
    for (const f of foes) out.push({ a: 'fall', target: f.id });
    out.push({ a: 'stand' }, { a: 'wait' });
    if (b.jar > 0 && keeperOf(b) && u.mass < u.max) out.push({ a: 'jar' });
    for (const id of b.load.carvings) {
      const c = CARVINGS[id];
      if (!c || c.passive || b.awe < carveCost(b, id)) continue;
      if (c.target === 'none') out.push({ a: 'carve', id });
      else if (c.target === 'enemy') for (const f of foes) out.push({ a: 'carve', id, target: f.id });
      else if (c.target === 'line') for (const f of quick) out.push({ a: 'carve', id, target: f.id });
      else {
        for (const f of quick) if (!f.ageless) out.push({ a: 'carve', id, target: f.id });
        const k = keeperOf(b);
        if (k && !k.ageless) out.push({ a: 'carve', id, target: k.id });
      }
    }
    if (!b.quick && b.load.quicken && u.mass > quickenCost(b) + 1) out.push({ a: 'quicken' });
    if (keeperOf(b) && !b.def.quickTime) for (const v of ['harry', 'tend', 'ward'] as Tradition[]) if (v !== b.tradition) out.push({ a: 'tradition', v });
  } else if (u.kind === 'us') {
    out.push({ a: 'grow' });
    for (const f of foes) out.push({ a: 'etch', target: f.id });
    if (b.cover > 0) out.push({ a: 'bloom' });
  } else if (u.kind === 'count') {
    for (const f of quick) out.push({ a: 'warn', target: f.id });
    for (const x of b.units) if (x.alive && !x.held && ((x.side === 0 && x.kind !== 'stood') || x.tid === 'spot')) out.push({ a: 'seal', target: x.id });
    out.push({ a: 'hurry' });
  } else if (u.kind === 'keeper') {
    for (const f of foes) out.push({ a: 'cut', target: f.id }, { a: 'ward', target: f.id });
    out.push({ a: 'tend' });
  }
  if (b.againOn && !b.againUsed && foes.length) out.push({ a: 'icefall' });
  return out;
}

export function act(b: Battle, a: Action): boolean {
  const p = b.pending;
  if (!p || b.over) return false;
  const key = a.a === 'carve' ? `carve:${a.id}` : a.a;
  const count = (): void => { b.stats.acts[key] = (b.stats.acts[key] ?? 0) + 1; };
  if (p.type === 'lesson') {
    if (a.a !== 'lesson' || !has(p.options, a.id)) return false;
    b.lessons.push(a.id);
    if (b.lessons.length > 3) b.lessons.shift();
    ev(b, { k: 'lesson', s: a.id });
    b.pending = null;
    return true;
  }
  const st = stone(b);
  if (p.type === 'release') {
    if (a.a === 'vent') {
      const c = unitOf(b, 'count');
      for (const f of targetable(b)) strike(b, c, f, 'burn', (c ? c.atk : st.atk) * 1.3);
    } else if (a.a === 'shelter') {
      for (const x of b.units) if (x.side === 0 && x.alive && x.kind !== 'stood') { heal(b, x, x.max * 0.25); x.shield++; }
    } else return false;
    count();
    b.countN = T.count.reset - (b.load.name === 'marker' ? 1 : 0);
    ev(b, { k: 'count', n: b.countN });
    b.pending = null;
    checkEnd(b);
    return true;
  }
  const u = b.units[p.unit];
  if (a.a === 'tradition') { b.tradition = a.v; count(); return true; }
  if (a.a === 'icefall') {
    if (!b.againOn || b.againUsed) return false;
    b.againUsed = true;
    count();
    ev(b, { k: 'text', s: 'Ice falls from the tail.' });
    for (const f of targetable(b)) strike(b, null, f, 'cold', st.atk * 1.4 * (has(b.load.accretions, 'antenna') ? 1.25 : 1));
    checkEnd(b);
    return true;
  }
  if (a.a === 'quicken') {
    if (u.kind !== 'stone' || b.quick || !b.load.quicken) return false;
    const cost = quickenCost(b);
    if (u.mass <= cost + 1) return false;
    u.mass -= cost;
    b.stats.minFrac = Math.min(b.stats.minFrac, u.mass / b.baseMax);
    b.quickUses++;
    b.stats.quickens++;
    b.quick = true;
    count();
    ev(b, { k: 'quicken', n: cost });
    if (b.meters.carry) meter(b, 'carry', -1);
    if (b.meters.haul) meter(b, 'haul', -1);
    return true;
  }
  let ok = false;
  if (u.kind === 'stone') ok = stoneAct(b, u, a);
  else if (u.kind === 'us') ok = usAct(b, u, a);
  else if (u.kind === 'count') ok = countAct(b, u, a);
  else if (u.kind === 'keeper') ok = oneAct(b, u, a);
  if (!ok) return false;
  count();
  if (b.pending === p) b.pending = null;
  checkEnd(b);
  return true;
}

function stoneAct(b: Battle, u: Unit, a: Action): boolean {
  let rec = 0;
  switch (a.a) {
    case 'fall': {
      const tg = b.units[a.target];
      if (!tg || !tg.alive || tg.side !== 1) return false;
      const pierce = b.tagged || (b.load.name === 'erratic' && b.waited);
      const power = (b.tagged ? 1.3 : 1) * (b.load.name === 'plinth' ? 1.25 : 1);
      b.tagged = false;
      strike(b, u, tg, pierce ? 'true' : 'crush', u.atk * power);
      rec = T.rec.fall;
      break;
    }
    case 'stand': u.guardUntil = b.t + T.guardSpan; gainAwe(b, 1); rec = T.rec.stand; break;
    case 'wait': gainAwe(b, 1); rec = T.rec.wait; break;
    case 'jar':
      if (b.jar <= 0 || !keeperOf(b)) return false;
      b.jar--;
      heal(b, u, b.baseMax * T.jarHeal);
      rec = T.rec.jar;
      break;
    case 'carve': {
      const c = CARVINGS[a.id];
      if (!c || c.passive || !has(b.load.carvings, a.id)) return false;
      const cost = carveCost(b, a.id);
      if (b.awe < cost) return false;
      const tg = a.target !== undefined ? b.units[a.target] : null;
      if (c.target !== 'none' && (!tg || !tg.alive)) return false;
      gainAwe(b, -cost);
      rec = c.rec;
      switch (a.id) {
        case 'cup': {
          heal(b, u, b.baseMax * 0.2);
          const k = keeperOf(b);
          if (k && !b.def.quickTime) k.next = b.t;
          break;
        }
        case 'ring':
          for (const f of members(b)) f.next += !f.ageless && f.stage === 0 ? 20 : 10;
          ev(b, { k: 'text', s: 'The Stone rings.' });
          break;
        case 'spiral':
          if (tg!.kind === 'quick') {
            const line = tg!.line;
            strike(b, u, tg!, 'crush', u.atk * 0.8);
            for (const s of stoodOf(b, line)) strike(b, u, s, 'crush', u.atk * 0.8);
          } else strike(b, u, tg!, 'crush', u.atk * 1.2);
          break;
        case 'row': b.rowUntil = b.t + 40; ev(b, { k: 'text', s: 'A line they will not cross.' }); break;
        case 'law': b.lines[tg!.line].noInherit = true; ev(b, { k: 'text', s: `${b.lines[tg!.line].name}: the law is on them.` }); break;
        case 'steps':
          if (tg!.ageless || (tg!.kind !== 'quick' && tg!.kind !== 'keeper')) return false;
          tg!.born = b.t - T.stageEnd[tg!.stage];
          break;
        case 'tag': b.tagged = true; break;
        case 'thorn': {
          const L = b.lines[tg!.line];
          for (const f of members(b)) if (f.line === L.id) f.next += 12;
          L.feud -= 1;
          if (L.feud <= 0) endLine(b, L, true);
          break;
        }
      }
      break;
    }
    default: return false;
  }
  b.waited = a.a === 'wait';
  if (has(b.load.accretions, 'milk')) heal(b, u, b.baseMax * 0.02);
  const mult = (1 + 0.1 * u.mortar) * (b.load.name === 'quick' ? 0.85 : 1) * ((b.flags.roped ?? -1) > b.t ? 1.25 : 1);
  u.next = b.quick ? b.t : b.t + rec * mult;
  b.quick = false;
  b.stats.stoneTurns++;
  return true;
}

function usAct(b: Battle, u: Unit, a: Action): boolean {
  const st = stone(b);
  switch (a.a) {
    case 'grow':
      b.cover = Math.min(T.coverMax, b.cover + (u.hitSince === 0 ? 2 : 1));
      ev(b, { k: 'cover', n: b.cover });
      break;
    case 'etch': {
      const tg = b.units[a.target];
      if (!tg || !tg.alive || tg.side !== 1) return false;
      strike(b, u, tg, 'rot', u.atk * 0.6);
      if (tg.alive) { tg.rot = 3; tg.rotNext = b.t + 10; tg.rotBase = u.atk * 0.45; tg.soft = 0.15; tg.softUntil = b.t + 30; }
      break;
    }
    case 'bloom':
      if (b.cover <= 0) return false;
      heal(b, st, b.baseMax * 0.07 * b.cover);
      b.cover = 0;
      st.mortar = 0;
      st.frost = 0;
      b.heated = false;
      ev(b, { k: 'cover', n: 0 });
      break;
    default: return false;
  }
  heal(b, st, b.baseMax * T.coverMend * b.cover);
  u.hitSince = 0;
  u.next = b.t + T.us.rec;
  return true;
}

function countAct(b: Battle, u: Unit, a: Action): boolean {
  let rec = T.count.rec;
  switch (a.a) {
    case 'warn': {
      const tg = b.units[a.target];
      if (!tg || !tg.alive || tg.kind !== 'quick' || tg.side !== 1) return false;
      const L = b.lines[tg.line];
      for (const f of members(b)) if (f.line === L.id) f.next += 12;
      if (L.warnedGen !== L.gen && !QUICK[L.t].machine) { L.warnedGen = L.gen; L.feud -= 1; if (L.feud <= 0) endLine(b, L, true); }
      break;
    }
    case 'seal': {
      const tg = b.units[a.target];
      if (!tg || !tg.alive) return false;
      if (tg.tid === 'spot') kill(b, tg, 'true', u); else if (tg.side === 0) { tg.shield++; ev(b, { k: 'text', s: `${tg.name} is sealed.` }); } else return false;
      break;
    }
    case 'hurry': b.countN -= 1; rec = 12; break;
    default: return false;
  }
  b.countN -= 1;
  ev(b, { k: 'count', n: Math.max(0, b.countN) });
  u.next = b.t + rec;
  if (b.countN <= 0) b.pending = { type: 'release' };
  return true;
}

function oneAct(b: Battle, u: Unit, a: Action): boolean {
  const st = stone(b);
  const base = u.atk * (has(b.lessons, 'whet') ? 1.2 : 1);
  switch (a.a) {
    case 'cut': {
      const tg = b.units[a.target];
      if (!tg || !tg.alive || tg.side !== 1) return false;
      strike(b, u, tg, 'cut', base);
      break;
    }
    case 'ward': {
      const tg = b.units[a.target];
      if (!tg || !tg.alive || tg.side !== 1) return false;
      if (isFinite(tg.next)) tg.next += T.keeper.wardDelay;
      strike(b, u, tg, 'cut', base * 0.5);
      break;
    }
    case 'tend': heal(b, st, b.baseMax * T.keeper.tend * 1.2); break;
    default: return false;
  }
  u.next = b.t + 6;
  return true;
}

// --------------------------------------------------------------------- queries

/** What a Fall would do to this target right now, before variance. */
export function fallEstimate(b: Battle, target: number): { n: number; note: string } {
  const tg = b.units[target];
  const pierce = b.tagged || (b.load.name === 'erratic' && b.waited);
  const { m, note } = multAgainst(b, tg, pierce ? 'true' : 'crush');
  const power = (b.tagged ? 1.3 : 1) * (b.load.name === 'plinth' ? 1.25 : 1);
  return { n: Math.round(stone(b).atk * power * m), note };
}

export interface Coming { t: number; id: number; label: string }
/** The next turns and scheduled events in time order, for the timeline strip. */
export function upcoming(b: Battle, n: number): Coming[] {
  const out: Coming[] = [];
  for (const u of b.units) if (u.alive && !u.inert && !u.held && isFinite(u.next)) out.push({ t: u.next, id: u.id, label: '' });
  for (const s of b.sched) if (s.ev === 'surge' || s.ev === 'again_on') out.push({ t: s.t, id: -1, label: s.ev === 'surge' ? 'SURGE' : 'AGAIN' });
  out.sort((x, y) => x.t - y.t || x.id - y.id);
  return out.slice(0, n);
}

/** Years until this Quick unit changes stage, or Infinity. */
export function agesIn(b: Battle, u: Unit): number {
  return u.ageless || (u.kind !== 'quick' && u.kind !== 'keeper') ? Infinity : Math.max(0, u.born + T.stageEnd[u.stage] - b.t);
}

export const clone = (b: Battle): Battle => structuredClone(b);
