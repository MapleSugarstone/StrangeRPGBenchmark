// Plays every fight of the story in order with one scripted player, carrying levels, gear, and health between fights.
import type { Action, Battle, Kind, Save } from '../src/game/types.ts';
import { addKnot, addMember, applyBattle, catchUp, enemyInits, gainXp, healAll, newSave, overLevel, partyInits, removeMember, rewardOf, stats, tiedKnots } from '../src/game/party.ts';
import { knotSlots } from '../src/game/data/knots.ts';
import { AREAS, ENC } from '../src/game/data/encounters.ts';
import { GEAR, ITEMS, SHOPS } from '../src/game/data/items.ts';
import { CHARS } from '../src/game/data/chars.ts';
import { act, advance, answer, mkBattle } from '../src/game/battle/engine.ts';
import { rnd } from '../src/core/rng.ts';
import { decisions, type Policy } from './policy.ts';

export type Step =
  | { t: 'fight'; enc: string; side?: boolean }
  | { t: 'area'; area: string; n: number }
  | { t: 'join'; id: string; opt?: boolean; guest?: boolean }
  | { t: 'leave'; id: string }
  | { t: 'shop'; id: string }
  | { t: 'rest' }
  | { t: 'flag'; k: string; v: number }
  | { t: 'keep'; id: string; on: boolean }
  | { t: 'grains'; v: number; half?: boolean }
  | { t: 'gift'; v: number }
  | { t: 'uncharm'; who: string }
  | { t: 'knot'; id: string; side?: boolean }
  | { t: 'v2' }
  | { t: 'ch'; n: number };

/** The story in fight order. The game's maps and scenes follow the same order. */
export const CAMPAIGN: Step[] = [
  { t: 'ch', n: 1 }, { t: 'join', id: 'gram' }, { t: 'knot', id: 'reef' }, { t: 'knot', id: 'anchor', side: true }, { t: 'shop', id: 'settle' },
  { t: 'fight', enc: 'c1_tut1' }, { t: 'fight', enc: 'c1_tut2' }, { t: 'area', area: 'sounding1', n: 2 }, { t: 'area', area: 'sounding2', n: 2 },
  { t: 'fight', enc: 'c1_side', side: true }, { t: 'rest' }, { t: 'fight', enc: 'c1_boss' }, { t: 'leave', id: 'gram' }, { t: 'knot', id: 'fist', side: true }, { t: 'keep', id: 'plumb', on: true }, { t: 'keep', id: 'ladle', on: true },

  { t: 'ch', n: 2 }, { t: 'rest' }, { t: 'join', id: 'dram' }, { t: 'shop', id: 'knot' },
  { t: 'fight', enc: 'c2_tut' }, { t: 'area', area: 'fray1', n: 2 }, { t: 'join', id: 'ounce' }, { t: 'knot', id: 'catspaw' }, { t: 'knot', id: 'sheep', side: true },
  { t: 'area', area: 'fray2', n: 2 },
  { t: 'rest' }, { t: 'fight', enc: 'c2_boss' }, { t: 'knot', id: 'roundturn' }, { t: 'uncharm', who: 'dram' }, { t: 'flag', k: 'tied', v: 1 }, { t: 'keep', id: 'ropeend', on: true }, { t: 'keep', id: 'whisker', on: true },

  { t: 'ch', n: 3 }, { t: 'rest' }, { t: 'fight', enc: 'c3_tut' }, { t: 'area', area: 'drift', n: 2 }, { t: 'join', id: 'loft' }, { t: 'knot', id: 'kite' }, { t: 'shop', id: 'flotsam' },
  { t: 'fight', enc: 'c3_grain' }, { t: 'fight', enc: 'c3_cow', side: true }, { t: 'area', area: 'gyre', n: 2 }, { t: 'fight', enc: 'c3_kite', side: true },
  { t: 'knot', id: 'bowline', side: true }, { t: 'knot', id: 'cowhitch', side: true }, { t: 'join', id: 'gram2' },
  { t: 'rest' }, { t: 'fight', enc: 'c3_boss' }, { t: 'knot', id: 'slip' }, { t: 'flag', k: 'tare_wt', v: 0 }, { t: 'keep', id: 'kitestring', on: true },

  { t: 'ch', n: 4 }, { t: 'rest' }, { t: 'join', id: 'scruple' }, { t: 'shop', id: 'house' },
  { t: 'fight', enc: 'c4_side', side: true }, { t: 'fight', enc: 'c4_tut' }, { t: 'area', area: 'stacks1', n: 2 }, { t: 'area', area: 'stacks2', n: 2 },
  { t: 'knot', id: 'debtor', side: true }, { t: 'knot', id: 'tally', side: true },
  { t: 'rest' }, { t: 'fight', enc: 'c4_boss' }, { t: 'knot', id: 'granny' }, { t: 'grains', v: 0, half: true }, { t: 'keep', id: 'stamp', on: true },

  { t: 'ch', n: 5 }, { t: 'rest' }, { t: 'join', id: 'poise' },
  { t: 'knot', id: 'stopper', side: true }, { t: 'fight', enc: 'c5_tut' }, { t: 'area', area: 'works1', n: 2 }, { t: 'gift', v: 160 }, { t: 'shop', id: 'lender' }, { t: 'area', area: 'works2', n: 2 }, { t: 'fight', enc: 'c5_side', side: true }, { t: 'knot', id: 'splice' },
  { t: 'flag', k: 'tare_wt', v: 8 }, { t: 'flag', k: 'own_weight', v: 1 },
  { t: 'rest' }, { t: 'fight', enc: 'c5_boss' }, { t: 'keep', id: 'plumb', on: false }, { t: 'keep', id: 'weightone', on: true },

  { t: 'ch', n: 6 }, { t: 'rest' }, { t: 'fight', enc: 'c6_tut' }, { t: 'area', area: 'fall1', n: 2 }, { t: 'join', id: 'hundredweight', opt: true },
  { t: 'area', area: 'fall2', n: 2 }, { t: 'join', id: 'killick', guest: true },
  { t: 'rest' }, { t: 'fight', enc: 'c6_boss' },

  // Volume two. Tare goes alone, with every knot and level kept.
  { t: 'v2' }, { t: 'ch', n: 7 }, { t: 'rest' }, { t: 'fight', enc: 'c7_solo1' }, { t: 'fight', enc: 'c7_solo2' }, { t: 'area', area: 'verso1', n: 2 },
  { t: 'join', id: 'nought' }, { t: 'flag', k: 'v2line', v: 1 }, { t: 'knot', id: 'zeppelin' }, { t: 'fight', enc: 'c7_tut' }, { t: 'area', area: 'verso2', n: 2 },
  { t: 'knot', id: 'thief', side: true }, { t: 'knot', id: 'butterfly', side: true }, { t: 'fight', enc: 'c7_side', side: true },
  { t: 'rest' }, { t: 'fight', enc: 'c7_boss' },

  { t: 'ch', n: 8 }, { t: 'rest' }, { t: 'shop', id: 'heap' }, { t: 'flag', k: 'weigh_in', v: 1 }, { t: 'fight', enc: 'c8_tut' }, { t: 'area', area: 'heap1', n: 2 },
  { t: 'join', id: 'sixteen' }, { t: 'knot', id: 'fisherman' }, { t: 'area', area: 'heap2', n: 2 }, { t: 'fight', enc: 'c8_side', side: true },
  { t: 'rest' }, { t: 'fight', enc: 'c8_boss' },

  { t: 'ch', n: 9 }, { t: 'rest' }, { t: 'shop', id: 'heap' }, { t: 'fight', enc: 'c9_tut' }, { t: 'fight', enc: 'c9_hall' }, { t: 'area', area: 'founding', n: 2 }, { t: 'fight', enc: 'c9_side', side: true },
  { t: 'rest' }, { t: 'fight', enc: 'c9_boss' },
];

export interface Result {
  win: boolean;
  stale: boolean;
  acts: number;
  rounds: number;
  minHp: number;
  /** Lowest health share of any one member. Zero when a member went down. */
  minOne: number;
  /** All damage the party took, in units of the party's total health. Healing does not lower it. */
  taken: number;
  endHp: number;
  kos: number;
  floats: number;
  /** Members down or drifted off when the fight ended. */
  lost: number;
  leads: number;
  enemyActs: number;
  use: Record<string, number>;
  /** The expert's decisions in this fight: how many, how many were close, how many were forced. */
  dec: [number, number, number];
}

/** Plays one fight. The save is not changed. Returns the result and the finished battle. */
export function simFight(s: Save, encId: string, policy: Policy, seed: number): { r: Result; b: Battle } {
  const e = ENC[encId];
  const b = mkBattle(encId, partyInits(s), enemyInits(e, overLevel(s, e)), e.zone ?? {}, seed, s.inv, e.ropes ?? [], true, tiedKnots(s));
  b.quiet = true;
  const n = b.units.filter((u) => u.side === 0).length;
  const use: Record<string, number> = {};
  const d0 = [decisions.n, decisions.close, decisions.forced];
  let minHp = 1, leads = 0, lead = 0, pacts = 0, minOne = 1, hurt = 0, partyMax = 0;
  const prev = b.units.map((u) => u.hp);
  for (const u of b.units) if (u.side === 0) partyMax += u.max;
  const frac = (side: number): number => {
    let hp = 0, max = 0;
    for (const u of b.units) if (u.side === side && !u.traits.includes('bystander')) { max += u.max; if (u.out === 0) hp += u.hp; }
    return max ? hp / max : 0;
  };
  const track = (): void => {
    for (const u of b.units) {
      if (u.side !== 0) continue;
      const hp = Math.max(0, u.hp);
      if (hp < prev[u.i]) hurt += prev[u.i] - hp;
      prev[u.i] = hp;
      if (u.out !== 0) minOne = 0;
      else if (u.out === 0 && hp / u.max < minOne) minOne = hp / u.max;
    }
    const p = frac(0), q = frac(1);
    if (p < minHp) minHp = p;
    const l = p > q + 0.03 ? 1 : q > p + 0.03 ? -1 : 0;
    if (l !== 0 && lead !== 0 && l !== lead) leads++;
    if (l !== 0) lead = l;
  };
  while (!b.over && pacts < 300) {
    advance(b);
    track();
    if (b.offer && !b.over) {
      const yes = policy.offer ? policy.offer(b) : false;
      use[yes ? 'terms:sign' : 'terms:refuse'] = 1;
      answer(b, yes);
      track();
      continue;
    }
    if (b.over || b.actor < 0) break;
    const a: Action = policy(b, b.units[b.actor]);
    const key = a.item ? 'item:' + a.item : (a.s as string);
    use[key] = (use[key] ?? 0) + 1;
    act(b, a);
    pacts++;
    track();
  }
  const stale = !b.over;
  const win = b.over === 1;
  return {
    b,
    r: {
      win, stale, acts: pacts, rounds: pacts / n, minHp, minOne, taken: partyMax ? hurt / partyMax : 0, endHp: win ? frac(0) : 0,
      kos: b.units.filter((u) => u.side === 0 && u.out === 1).length,
      floats: b.units.filter((u) => u.side === 0 && u.out === 2).length,
      lost: b.units.filter((u) => u.side === 0 && u.out !== 0).length,
      leads, enemyActs: b.acts - pacts, use,
      dec: [decisions.n - d0[0], decisions.close - d0[1], decisions.forced - d0[2]],
    },
  };
}

export const PREF: Record<string, Kind | null> = {
  nought: 'light', sixteen: null,
  tare: 'heavy', gram: 'light', gram2: 'light', dram: 'light', ounce: null, loft: 'light', scruple: 'plain', poise: 'heavy', hundredweight: 'heavy', killick: null,
};

export interface Profile {
  name: string;
  policy: Policy;
  /** How it shops and whether it picks up optional members. */
  mode: 'novice' | 'competent' | 'expert';
  /** Preferred companions by chapter, best first. */
  party: Record<number, string[]>;
  /** Knots it ties, best first. The novice ties them in the order they came. */
  knots?: string[];
}

/** Ties knots the way the profile would. */
export function chooseKnots(s: Save, p: Profile): void {
  const n = knotSlots(s.ch);
  const order = p.knots ? [...p.knots.filter((k) => s.knots.includes(k)), ...s.knots.filter((k) => !(p.knots as string[]).includes(k))] : s.knots;
  s.tied = order.slice(0, n);
}

/** Dresses a new member from the bag, as a player does once the old party has left its gear behind. */
export function handDown(s: Save, who: string): void {
  const c = CHARS[who], m = s.party[who];
  const small = c.cap <= 8;
  for (const slot of ['load', 'rig', 'charm'] as const) {
    if (m[slot] || (c.no ?? []).includes(slot)) continue;
    let best: string | null = null, bv = -1;
    for (const id of Object.keys(s.gear)) {
      const g = GEAR[id];
      if (!g || g.slot !== slot || (s.gear[id] ?? 0) <= 0 || (small && g.wt > 0)) continue;
      const v = (g.pow ?? 0) + (g.grd ?? 0) + (g.hp ?? 0) / 4 + (g.cap ?? 0) / 2 + (g.trait ? 3 : 0);
      if (v > bv) { bv = v; best = id; }
    }
    if (best) { m[slot] = best; s.gear[best]--; }
  }
}

function buy(s: Save, id: string): boolean {
  const g = GEAR[id];
  if (!g || s.grains < g.price) return false;
  s.grains -= g.price;
  return true;
}

function equip(s: Save, who: string, id: string): void {
  const g = GEAR[id];
  const m = s.party[who];
  const old = m[g.slot];
  if (old) s.grains += Math.floor(GEAR[old].price / 2);
  m[g.slot] = id;
}

/** Spends grains at a shop the way the profile would. Returns the share of a full kit it could afford. */
export function outfit(s: Save, shopId: string, p: Profile): number {
  const shop = SHOPS[shopId];
  const loads = shop.gear.map((g) => GEAR[g]).filter((g) => g.slot === 'load');
  const rigs = shop.gear.map((g) => GEAR[g]).filter((g) => g.slot === 'rig');
  const charms = shop.gear.map((g) => GEAR[g]).filter((g) => g.slot === 'charm');
  const team = s.active.slice();
  const kit = team.length * ((loads[0]?.price ?? 0) + (rigs[0]?.price ?? 0));
  const start = s.grains;
  const want = (who: string): void => {
    const c = s.party[who];
    const no = CHARS[who].no ?? [];
    // A member who can hold very little is dressed light, whoever is shopping: the shop shows every weight.
    const small = CHARS[who].cap <= 8;
    if (!no.includes('load')) {
      const pref = PREF[who];
      const pick = small ? loads.find((g) => g.wt <= 0) : p.mode === 'novice' ? loads.slice().sort((a, b) => (b.pow ?? 0) - (a.pow ?? 0))[0] : loads.find((g) => g.kind === pref) ?? loads[0];
      if (pick && (!c.load || (GEAR[c.load].pow ?? 0) < (pick.pow ?? 0)) && buy(s, pick.id)) equip(s, who, pick.id);
    }
    if (!no.includes('rig')) {
      const heavy = !small && (PREF[who] === 'heavy' || p.mode === 'novice');
      const pick = heavy ? rigs[rigs.length - 1] : rigs[0];
      if (pick && (!c.rig || (GEAR[c.rig].grd ?? 0) < (pick.grd ?? 0)) && buy(s, pick.id)) equip(s, who, pick.id);
    }
  };
  for (const who of team) want(who);
  const stock = (id: string, upTo: number): void => {
    while ((s.inv[id] ?? 0) < upTo && shop.items.includes(id) && s.grains >= ITEMS[id].price) { s.grains -= ITEMS[id].price; s.inv[id] = (s.inv[id] ?? 0) + 1; }
  };
  stock('broth', 4);
  if (p.mode !== 'novice' || s.ch >= 3) stock('sandbag', p.mode === 'novice' ? 3 : 2);
  stock('stew', 2);
  if (p.mode !== 'novice') stock('receipt', 2);
  if (p.mode === 'expert') {
    stock('bladder', 2);
    const plan: Record<string, [string, string]> = { heap: ['remnant', 'nought'], settle: ['pebble', 'tare'], knot: ['catbell', 'dram'], flotsam: ['spareknot', 'dram'], house: ['oldreceipt', 'dram'], lender: ['gyro', 'tare'] };
    const [cid, who] = plan[shopId] ?? ['', ''];
    if (cid && charms.some((g) => g.id === cid) && s.party[who] && buy(s, cid)) equip(s, who, cid);
  }
  return kit ? Math.min(1, start / kit) : 1;
}

export interface Recorder {
  fights: Map<string, Result[]>;
  retries: Map<string, number>;
  stuck: Map<string, number>;
  levels: Map<string, number[]>;
  afford: Map<string, number[]>;
  grains: Map<string, number[]>;
  snaps: Map<string, Save>;
  /** New skills, members, keepsakes, and gear met in each chapter, one row per run. */
  toys: number[][];
  /** Fights in each chapter, one row per run. */
  fightCount: number[][];
}

export const mkRecorder = (): Recorder => ({ fights: new Map(), retries: new Map(), stuck: new Map(), levels: new Map(), afford: new Map(), grains: new Map(), snaps: new Map(), toys: [], fightCount: [] });

/** Everything the player has to play with: members, skills, keepsakes, and gear in use. */
function toySet(s: Save): string[] {
  const out: string[] = [];
  for (const id of s.roster) {
    out.push('member:' + (id === 'gram2' ? 'gram' : id));
    for (const sk of stats(s, id).skills) out.push('skill:' + sk);
    const m = s.party[id];
    for (const g of [m.load, m.rig, m.charm]) if (g) out.push('gear:' + g);
  }
  for (const k of s.keepsakes) out.push('keep:' + k);
  for (const k of s.knots) out.push('knot:' + k);
  return out;
}

function push<T>(m: Map<string, T[]>, k: string, v: T): void {
  const a = m.get(k);
  if (a) a.push(v); else m.set(k, [v]);
}

const HEALERS = ['gram', 'gram2'];
const KEEP_ORDER = ['plumb', 'ropeend', 'kitestring', 'stamp', 'weightone', 'whisker', 'badge', 'ladle'];

export function chooseParty(s: Save, p: Profile, guests: string[]): void {
  const pool = s.roster.filter((id) => id !== 'tare' && !guests.includes(id));
  let order: string[];
  if (p.mode === 'novice') {
    // Keeps the healer and whoever joined last.
    const heal = pool.filter((id) => HEALERS.includes(id));
    order = [...heal, ...pool.filter((id) => !HEALERS.includes(id)).reverse()];
  } else {
    const prefs = p.party[s.ch] ?? [];
    order = [...prefs.filter((id) => pool.includes(id)), ...pool.filter((id) => !prefs.includes(id)).reverse()];
  }
  s.active = ['tare', ...order.slice(0, 2), ...guests.filter((g) => s.roster.includes(g))];
  const healer = s.active.some((id) => HEALERS.includes(id));
  if (!healer && s.keepsakes.includes('ladle')) s.keepsake = 'ladle';
  else s.keepsake = KEEP_ORDER.find((k) => s.keepsakes.includes(k)) ?? null;
}

/** Runs the whole story once. Records every first attempt, the level at each boss, and how far the purse went at each shop. */
export function runCampaign(p: Profile, seed: number, rec: Recorder, until = 99): Save {
  const s = newSave();
  const st = { seed: seed * 7919 + 17 };
  const guests: string[] = [];
  const seen = new Set<string>(toySet(s));
  const toys = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], fightCount = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  rec.toys.push(toys);
  rec.fightCount.push(fightCount);
  const doFight = (encId: string, label: string): void => {
    fightCount[s.ch]++;
    chooseParty(s, p, guests);
    chooseKnots(s, p);
    const boss = !!ENC[encId].boss;
    if (boss) {
      push(rec.levels, label, s.party.tare.lv);
      if (!rec.snaps.has(label)) rec.snaps.set(label, JSON.parse(JSON.stringify(s)) as Save);
    }
    for (let tries = 0; tries < 3; tries++) {
      const { r, b } = simFight(s, encId, p.policy, Math.floor(rnd(st) * 2 ** 31));
      if (tries === 0) push(rec.fights, label, r);
      else rec.retries.set(label, (rec.retries.get(label) ?? 0) + 1);
      if (r.win) {
        const rw = rewardOf(b, catchUp(s, ENC[encId]));
        applyBattle(s, b);
        s.grains += rw.gr;
        for (const d of rw.drops) s.inv[d] = (s.inv[d] ?? 0) + 1;
        gainXp(s, rw.xp);
        for (const id of s.roster) s.party[id].hp = Math.min(s.party[id].hp, stats(s, id).max);
        return;
      }
    }
    rec.stuck.set(label, (rec.stuck.get(label) ?? 0) + 1);
    healAll(s);
  };
  for (const step of CAMPAIGN) {
    if (s.ch > until) break;
    switch (step.t) {
      case 'ch': s.ch = step.n; break;
      case 'v2':
        // The party of volume one stays on the near side, and their gear goes back in the bag.
        for (const id of s.roster.filter((x) => x !== 'tare')) removeMember(s, id);
        guests.length = 0;
        s.flags.v2 = 1;
        s.flags.tare_wt = 0;
        if (!s.keepsakes.includes('plumb')) s.keepsakes.push('plumb');
        break;
      case 'fight': if (!(step.side && p.mode === 'novice')) doFight(step.enc, step.enc); break;
      case 'area': for (let i = 0; i < step.n; i++) { const list = AREAS[step.area]; doFight(list[Math.floor(rnd(st) * list.length)], step.area); } break;
      case 'join':
        if (step.opt && p.mode === 'novice') break;
        addMember(s, step.id, s.party.tare.lv);
        if (step.id === 'dram') s.party.dram.charm = 'tag';
        if (step.id === 'nought') { s.party.nought.load = 'chalk'; s.party.nought.rig = 'shift'; }
        if (s.flags.v2) handDown(s, step.id);
        if (step.guest) guests.push(step.id);
        break;
      case 'leave': removeMember(s, step.id); break;
      case 'shop':
        chooseParty(s, p, guests);
        push(rec.grains, step.id, s.grains);
        push(rec.afford, step.id, outfit(s, step.id, p));
        break;
      case 'rest': healAll(s); break;
      case 'flag': s.flags[step.k] = step.v; break;
      case 'keep':
        if (step.on) { if (!s.keepsakes.includes(step.id)) s.keepsakes.push(step.id); if (!s.keepsake) s.keepsake = step.id; }
        else { s.keepsakes = s.keepsakes.filter((k) => k !== step.id); if (s.keepsake === step.id) s.keepsake = s.keepsakes[0] ?? null; }
        break;
      case 'grains': s.grains = step.half && p.mode !== 'novice' ? Math.floor(s.grains / 2) : step.v; break;
      case 'gift': s.grains += step.v; break;
      case 'uncharm': if (s.party[step.who]?.charm === 'tag') s.party[step.who].charm = null; break;
      // The novice does no side errands, so it only has the knots the story hands out.
      case 'knot': if (!(step.side && p.mode === 'novice')) addKnot(s, step.id); break;
    }
    for (const t of toySet(s)) if (!seen.has(t)) { seen.add(t); toys[s.ch]++; }
  }
  return s;
}
