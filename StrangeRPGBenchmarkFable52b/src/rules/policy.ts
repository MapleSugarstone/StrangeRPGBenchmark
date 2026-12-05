// Scripted players for the balance tool. They differ by behavior and never by stats.
import { act, legal, run, clone, stone, keeperOf, members, enemies, stoodOf, fallEstimate, carveCost, type Action, type Battle, type Unit } from './battle';
import { QUICK } from './fights';

export type Profile = 'novice' | 'competent' | 'expert' | 'reckless' | 'endure' | 'vary';

const can = (acts: Action[], a: string, id?: string): Action | null =>
  acts.find((x) => x.a === a && (id === undefined || (x as { id?: string }).id === id)) ?? null;

/** True when a blow worth standing fast for lands before the Stone's next turn. */
function bigHitComing(b: Battle, window: number): boolean {
  if (b.sched.some((s) => s.ev === 'surge' && s.t - b.t <= window)) return true;
  for (const u of enemies(b)) {
    if (u.next - b.t > window) continue;
    if (u.intent === 'Thaw' || u.intent === 'Douse' || u.intent === 'Saw' || u.intent === 'Shove' || u.intent === 'Settle') return true;
  }
  return false;
}

const LESSON_ORDER = ['whet', 'milkjar', 'memory', 'roots', 'hands', 'knees', 'wardcraft', 'avenger'];

function pickFall(b: Battle, acts: Action[], smart: boolean, avoidResistKill: boolean): Action | null {
  let best: Action | null = null;
  let bestScore = -1;
  for (const a of acts) {
    if (a.a !== 'fall') continue;
    const tg = b.units[a.target];
    const est = fallEstimate(b, a.target);
    if (!smart) { if (tg.kind !== 'stood') return a; if (!best) best = a; continue; }
    let score = Math.min(est.n, tg.mass);
    if (tg.kind === 'stood') score *= stoodOf(b, tg.line).length >= 2 ? 0.7 : 0.25;
    if (tg.kind === 'quick') {
      const L = b.lines[tg.line];
      const kills = est.n >= tg.mass;
      if (kills && L.heirs === 0) score *= 1.6;
      if (kills && avoidResistKill && L.heirs > 0 && stoodOf(b, tg.line).length === 0 && false) score *= 0.5;
    }
    if (tg.tid === 'bell') score *= 1.3;
    if (tg.tid === 'grip') score *= 2;
    if (tg.tid === 'buttress') score *= 1.4;
    if (tg.tid === b.def.winOn) score *= 1.5;
    if (b.meters.set && tg.kind === 'quick') score *= 0.4;
    if (score > bestScore) { bestScore = score; best = a; }
  }
  return best;
}

export function choose(b: Battle, profile: Profile): Action {
  const acts = legal(b);
  const p = b.pending!;
  const st = stone(b);
  const frac = st.mass / b.baseMax;
  const novice = profile === 'novice';
  const expert = profile === 'expert' || profile === 'vary';
  if (p.type === 'lesson') {
    if (novice) return acts[0];
    for (const id of LESSON_ORDER) { const a = acts.find((x) => x.a === 'lesson' && x.id === id); if (a) return a; }
    return acts[0];
  }
  if (p.type === 'release') return !novice && frac < 0.45 ? { a: 'shelter' } : { a: 'vent' };
  const u = b.units[p.unit];
  if (u.kind === 'us') return usTurn(b, acts, novice, frac);
  if (u.kind === 'count') return countTurn(b, acts, novice, st);
  if (u.kind === 'keeper') return oneTurn(b, acts, novice, frac);

  // The Stone.
  if (novice) {
    const near = (id: string): boolean => !!b.meters[id] && b.meters[id].v >= b.meters[id].max - 1;
    const q = can(acts, 'quicken');
    if (q && !b.quick && (near('carry') || near('haul'))) return q;
    if (near('slip')) return { a: 'stand' };
    if ((b.flags.bigHits ?? 0) >= 1 && bigHitComing(b, 12)) return { a: 'stand' };
    const cup = can(acts, 'carve', 'cup');
    if (frac < 0.35 && cup) return cup;
    const jar = can(acts, 'jar');
    if (frac < 0.3 && jar) return jar;
    return pickFall(b, acts, false, false) ?? { a: 'wait' };
  }
  const foes = enemies(b);
  const quick = members(b);
  const horizon = 12;

  // Free actions first. Each returns without ending the turn.
  if (keeperOf(b) && !b.def.quickTime) {
    const want = profile === 'endure' ? 'tend' : frac < 0.5 ? 'tend' : b.meters.haul || b.meters.slip ? 'ward' : 'harry';
    const t = acts.find((x) => x.a === 'tradition' && x.v === want);
    if (t) return t;
  }
  const ice = can(acts, 'icefall');
  if (ice && (foes.length >= 2 || foes.some((f) => f.mass > st.atk * 2))) return ice;
  const quicken = can(acts, 'quicken');
  if (quicken && !b.quick && profile !== 'reckless') {
    const carry = b.meters.carry;
    const haul = b.meters.haul;
    if (carry && carry.v >= carry.max - 1 && frac > 0.2) return quicken;
    if (haul && haul.v >= haul.max - 1 && frac > 0.2) return quicken;
    if (expert && frac > 0.6 && foes.some((f) => fallEstimate(b, f.id).n >= f.mass && (f.tid === 'grip' || (f.kind === 'quick' && b.lines[f.line].heirs === 0 && f.mass > st.atk * 0.5)))) return quicken;
    if (b.def.id === 'guards' && frac > 0.55 && b.quickUses < 1) return quicken;
  }

  if (profile === 'endure') {
    if (frac < 0.4) { const c = can(acts, 'carve', 'cup') ?? can(acts, 'jar'); if (c) return c; }
    const things = acts.filter((x) => x.a === 'fall' && b.units[x.target].kind === 'thing');
    if (things.length && !bigHitComing(b, horizon)) return things[0];
    const th = acts.find((x) => x.a === 'carve' && x.id === 'thorn');
    if (th) return th;
    return { a: 'stand' };
  }

  const cup = can(acts, 'carve', 'cup');
  if (frac < 0.45 && cup) return cup;
  const jar = can(acts, 'jar');
  if (frac < 0.35 && jar) return jar;
  const racing = !!b.meters.set;
  if (profile !== 'reckless' && !racing && bigHitComing(b, horizon) && !b.quick) return { a: 'stand' };
  if (expert && !racing && !b.quick && bigHitComing(b, horizon + 8)) return { a: 'wait' };
  if (profile !== 'reckless' && b.meters.slip && b.meters.slip.v >= 1 && foes.some((f) => f.intent === 'Shove')) return { a: 'stand' };

  if (expert) {
    for (const a of acts) {
      if (a.a !== 'carve') continue;
      if (a.id === 'thorn' && a.target !== undefined) {
        const L = b.lines[b.units[a.target].line];
        if (L.feud <= 1 && !QUICK[L.t].machine) return a;
      }
      if (a.id === 'law' && a.target !== undefined) {
        const tg = b.units[a.target];
        const L = b.lines[tg.line];
        if (!L.noInherit && L.heirs > 0 && (L.memory.length >= 1 || L.tradition >= 1) && tg.mass <= st.atk * 1.2) return a;
      }
      if (a.id === 'spiral' && a.target !== undefined) {
        const tg = b.units[a.target];
        if (tg.kind === 'quick' && stoodOf(b, tg.line).length >= 2) return a;
      }
      if (a.id === 'tag' && !b.tagged && foes.some((f) => f.kind !== 'stood' && fallEstimate(b, f.id).n < st.atk * 0.45)) return a;
      if (a.id === 'ring' && quick.filter((q) => !q.ageless && q.stage === 0).length >= 2) return a;
      if (a.id === 'row' && keeperOf(b) && keeperOf(b)!.mass < keeperOf(b)!.max * 0.4 && b.rowUntil < b.t) return a;
      if (a.id === 'steps' && a.target !== undefined && b.awe >= carveCost(b, 'steps') + 2) {
        const tg = b.units[a.target];
        if (tg.side === 1 && tg.stage === 0 && tg.mass > st.atk * 0.8) return a;
      }
    }
  } else {
    const ring = can(acts, 'carve', 'ring');
    if (ring && quick.length >= 2 && b.awe >= 6) return ring;
    const tag = can(acts, 'carve', 'tag');
    if (tag && !b.tagged && b.awe >= 5) return tag;
  }
  const fall = pickFall(b, acts, true, profile === 'expert' || profile === 'vary');
  if (fall) {
    const est = fallEstimate(b, (fall as { target: number }).target);
    return fall;
  }
  return { a: 'wait' };
}

function usTurn(b: Battle, acts: Action[], novice: boolean, frac: number): Action {
  const st = stone(b);
  const foes = enemies(b);
  if (novice) return b.cover < 5 ? { a: 'grow' } : (acts.find((x) => x.a === 'etch') ?? { a: 'grow' });
  if (b.cover >= 2 && (frac < 0.4 || st.mortar >= 2 || st.frost >= 2)) return { a: 'bloom' };
  if (b.cover < 3) return { a: 'grow' };
  const pool = foes.slice().sort((x, y) => etchWorth(y) - etchWorth(x));
  const tg = pool.find((x) => x.rot === 0) ?? pool[0];
  return tg ? { a: 'etch', target: tg.id } : { a: 'grow' };
}

const etchWorth = (u: Unit): number => u.mass * (u.kind === 'stood' ? 1.5 : u.kind === 'quick' && u.stage === 2 ? 1.3 : 1);

function countTurn(b: Battle, acts: Action[], novice: boolean, st: Unit): Action {
  const spot = acts.find((x) => x.a === 'seal' && b.units[x.target].tid === 'spot');
  if (spot && !novice) return spot;
  const sealStone = acts.find((x) => x.a === 'seal' && x.target === 0);
  if (novice) return sealStone && st.shield === 0 ? sealStone : { a: 'hurry' };
  if (sealStone && st.shield === 0 && (bigHitComing(b, 24) || st.mass / b.baseMax < 0.5)) return sealStone;
  const warns = acts.filter((x) => x.a === 'warn') as { a: 'warn'; target: number }[];
  const w = warns.find((x) => { const L = b.lines[b.units[x.target].line]; return L.warnedGen !== L.gen && !QUICK[L.t].machine; });
  if (w) return w;
  return { a: 'hurry' };
}

function oneTurn(b: Battle, acts: Action[], novice: boolean, frac: number): Action {
  const foes = enemies(b).filter((f) => f.kind !== 'stood');
  if (!foes.length) return { a: 'tend' };
  if (novice) return { a: 'cut', target: foes[0].id };
  if (frac < 0.4) return { a: 'tend' };
  const brace = foes.find((f) => f.tid === 'brace');
  const weak = foes.slice().sort((x, y) => x.mass - y.mass)[0];
  const me = keeperOf(b);
  if (brace) return { a: 'cut', target: (weak !== brace && me && weak.mass <= me.atk * 0.85 ? weak : brace).id };
  return { a: 'cut', target: weak.id };
}

/** How good an ended fight was: winning first, then time, mass kept, and how many families were settled either way. */
export const valueOf = (c: Battle): number => {
  if (c.over !== 'win') return c.over === 'pushed' ? 0.3 : 0;
  const n = Math.max(1, c.lines.filter((l) => l.side === 1).length);
  return 1 + 0.3 * (stone(c).mass / c.baseMax) - c.t / 1200 + 0.15 * (c.stats.ended / n) + 0.1 * (c.stats.left / n);
};

/** The expert: on each Stone turn, try every option and keep the one whose rollouts end best. */
export function chooseDeep(b: Battle): Action {
  const p = b.pending!;
  const base = choose(b, 'competent');
  if (p.type !== 'turn' || b.units[p.unit].kind !== 'stone') return base;
  const key = (a: Action): string => JSON.stringify(a);
  let best = base;
  let bestV = -1;
  for (const a of legal(b)) {
    let v = key(a) === key(base) ? 0.02 : 0;
    for (let r = 0; r < 3; r++) {
      const c = clone(b);
      c.log = [];
      c.seed = (c.seed + 7717 * (r + 1)) | 0;
      if (!act(c, a)) { v = -9; break; }
      playOut(c, 'competent');
      v += valueOf(c) / 3;
    }
    if (v > bestV) { bestV = v; best = a; }
  }
  return best;
}

/** Play a started battle to the end with one profile. Returns false if the profile ever produced an illegal action. */
export function playOut(b: Battle, profile: Profile): boolean {
  let clean = true;
  run(b);
  let guard = 0;
  while (!b.over && b.pending && ++guard < 4000) {
    const a = profile === 'expert' ? chooseDeep(b) : choose(b, profile);
    if (!act(b, a)) {
      clean = false;
      const p = b.pending!;
      const fallback: Action = p.type === 'lesson' ? { a: 'lesson', id: p.options[0] } : p.type === 'release' ? { a: 'vent' } : b.units[p.unit].kind === 'stone' ? { a: 'wait' } : b.units[p.unit].kind === 'us' ? { a: 'grow' } : b.units[p.unit].kind === 'count' ? { a: 'hurry' } : { a: 'tend' };
      act(b, fallback);
    }
    run(b);
  }
  return clean;
}
