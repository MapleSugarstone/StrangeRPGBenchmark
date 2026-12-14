import type { Battle, EncDef, Kind, Member, Save, UnitInit } from './types.ts';
import { CHARS, KEEPSAKES, MAX_LV, xpNeed } from './data/chars.ts';
import { GEAR } from './data/items.ts';
import { ENEMIES } from './data/enemies.ts';
import { SKILLS } from './data/skills.ts';
import { rnd } from '../core/rng.ts';
import { KNOTS, knotSlots } from './data/knots.ts';

/** Adds a knot to the party's line and ties it when there is room. */
export function addKnot(s: Save, id: string, tie = true): boolean {
  if (!KNOTS[id] || s.knots.includes(id)) return false;
  s.knots.push(id);
  if (tie && s.tied.length < knotSlots(s.ch)) s.tied.push(id);
  return true;
}

/** The knots in force: tied ones the party still owns, up to what the line holds. */
export function tiedKnots(s: Save): string[] {
  return s.tied.filter((k) => s.knots.includes(k)).slice(0, knotSlots(s.ch));
}

export const SAVE_VERSION = 2;

export function newSave(): Save {
  const s: Save = {
    v: SAVE_VERSION, ch: 1, flags: {}, party: {}, roster: [], active: [], inv: { broth: 2 }, gear: {}, grains: 30,
    map: 'gramhouse', x: 1, y: 2, dir: 0, keepsakes: [], keepsake: null, steps: 0, frames: 0, seen: {}, stats: {}, log: [], knots: [], tied: [],
  };
  addMember(s, 'tare', 1);
  s.party.tare.load = 'peg';
  return s;
}

/** Adds a member to the roster at a level, with full health, and to the active party when there is room. */
export function addMember(s: Save, id: string, lv: number): void {
  if (!s.party[id]) {
    s.party[id] = { id, lv, xp: 0, hp: 1, load: null, rig: null, charm: null };
    s.roster.push(id);
  }
  s.party[id].hp = stats(s, id).max;
  if (!s.active.includes(id) && s.active.length < 3) s.active.push(id);
}

export function removeMember(s: Save, id: string): void {
  const m = s.party[id];
  if (!m) return;
  for (const slot of ['load', 'rig', 'charm'] as const) {
    const g = m[slot];
    if (g) s.gear[g] = (s.gear[g] ?? 0) + 1;
  }
  delete s.party[id];
  s.roster = s.roster.filter((x) => x !== id);
  s.active = s.active.filter((x) => x !== id);
}

/** Skills a member knows at its level, not counting story skills. */
export function learned(id: string, lv: number): string[] {
  return CHARS[id].learn.filter(([l]) => l <= lv).map(([, sk]) => sk);
}

export interface Stats { max: number; pow: number; grd: number; wt: number; cap: number; skills: string[]; traits: string[]; strike: Kind }

export function stats(s: Save, id: string): Stats {
  const c = CHARS[id];
  const m = s.party[id];
  const lv = m.lv;
  let max = Math.round(c.hp[0] + c.hp[1] * (lv - 1));
  let pow = Math.round(c.pow[0] + c.pow[1] * (lv - 1));
  let grd = Math.round(c.grd[0] + c.grd[1] * (lv - 1));
  let wt = c.wt;
  let cap = c.cap;
  let strike = c.strike;
  const traits = (c.traits ?? []).slice();
  if (id === 'tare' && s.flags.tare_wt !== undefined) wt = s.flags.tare_wt;
  // On the far side an empty container holds whatever is put in it.
  if (id === 'tare' && s.flags.v2) cap = 60;
  // From the end of chapter 2 the party is on one line: nobody drifts off while someone still has weight.
  // On the far side Tare has no line until Nought takes the other end.
  if (s.flags.tied && (!s.flags.v2 || s.flags.v2line)) traits.push('tied');
  for (const slot of ['load', 'rig', 'charm'] as const) {
    const g = m[slot] ? GEAR[m[slot] as string] : null;
    if (!g) continue;
    max += g.hp ?? 0; pow += g.pow ?? 0; grd += g.grd ?? 0; cap += g.cap ?? 0;
    if (!traits.includes('fixed')) wt += g.wt;
    if (g.kind) strike = g.kind;
    if (g.trait) traits.push(g.trait);
  }
  const skills = ['strike', ...learned(id, lv)];
  if (id === 'tare') {
    if (s.flags.own_weight) skills.push('ownweight');
    if (s.flags.weigh_in) skills.push('weighin');
    if (s.keepsake && KEEPSAKES[s.keepsake] && !skills.includes(KEEPSAKES[s.keepsake].skill)) skills.push(KEEPSAKES[s.keepsake].skill);
  }
  return { max, pow, grd, wt: traits.includes('paid') ? 0 : Math.max(0, wt), cap, skills, traits, strike };
}

export function memberInit(s: Save, id: string): UnitInit {
  const c = CHARS[id];
  const st = stats(s, id);
  const m = s.party[id];
  const spr = id === 'tare' && s.flags.tare_wt === 0 ? 'tare2' : id;
  return {
    def: id, name: c.name, side: 0, spr, hp: Math.min(m.hp, st.max), max: st.max, pow: st.pow, grd: st.grd,
    wt: st.wt, cap: st.cap, skills: st.skills, traits: st.traits, strike: st.strike,
  };
}

export function partyInits(s: Save): UnitInit[] {
  return s.active.map((id) => memberInit(s, id));
}

/** The level each chapter's ordinary fights were built for. */
const CH_LV = [0, 3, 6, 9, 12, 14, 17, 20, 23, 26];

/** How many levels the party is past the level a fight was built for, up to four. */
export function overLevel(s: Save, e: EncDef): number {
  const want = e.lv ?? CH_LV[Math.max(1, Math.min(9, s.ch))];
  return Math.max(0, Math.min(4, (s.party.tare?.lv ?? 1) - want));
}

/** Extra experience for a party under the level a volume two fight was built for: a fifth more per level, up to four levels. */
export function catchUp(s: Save, e: EncDef | undefined): number {
  if (!s.flags.v2 || !e) return 0;
  const want = e.lv ?? CH_LV[Math.max(1, Math.min(9, s.ch))];
  return 0.2 * Math.max(0, Math.min(4, want - (s.party.tare?.lv ?? 1)));
}

/** Builds the enemy side. Each level the party is over adds health and power, so errands never make the story a walkover. */
export function enemyInits(e: EncDef, over = 0): UnitInit[] {
  const hk = 1 + (e.boss ? 0.07 : 0.05) * over, pk = 1 + (e.boss ? 0.045 : 0.03) * over;
  const count: Record<string, number> = {};
  const total: Record<string, number> = {};
  for (const id of e.foes) total[id] = (total[id] ?? 0) + 1;
  return e.foes.map((id) => {
    const d = ENEMIES[id];
    count[id] = (count[id] ?? 0) + 1;
    return {
      def: id, name: total[id] > 1 ? d.name + ' ' + 'ABCD'[count[id] - 1] : d.name, side: 1 as const, spr: id + '#' + count[id],
      hp: Math.round(d.hp * hk), max: Math.round(d.hp * hk), pow: Math.round(d.pow * pk), grd: d.grd, wt: d.wt, cap: d.cap, skills: d.skills, traits: d.traits ?? [],
      minWt: d.minWt, boss: d.boss, spd: d.spd,
    };
  });
}

export interface Reward { xp: number; gr: number; drops: string[]; ups: string[] }

/** Works out what a won fight pays. Enemies that floated away give experience and nothing else. */
export function rewardOf(b: Battle, bonus = 0): Reward {
  let xp = 0, gr = 0;
  const drops: string[] = [];
  for (const u of b.units) {
    if (u.side !== 1 || u.out === 0) continue;
    const d = ENEMIES[u.def];
    if (!d) continue;
    xp += d.xp;
    if (u.out === 2 && b.rules.kite) gr += d.gr;
    if (u.out === 1 || u.out === 3) {
      gr += d.gr;
      for (const [item, p] of d.drop ?? []) if (rnd(b) < p) drops.push(item);
    }
  }
  return { xp: Math.round(xp * (1 + bonus)), gr, drops, ups: [] };
}

/** Gives experience to every member of the roster. Returns one line per level gained or skill learned. */
export function gainXp(s: Save, xp: number): string[] {
  const out: string[] = [];
  for (const id of s.roster) {
    const m: Member = s.party[id];
    m.xp += xp;
    while (m.lv < MAX_LV && m.xp >= xpNeed(m.lv)) {
      m.xp -= xpNeed(m.lv);
      const before = learned(id, m.lv);
      m.lv++;
      out.push(CHARS[id].name + ' is level ' + m.lv + '.');
      for (const sk of learned(id, m.lv)) if (!before.includes(sk)) out.push(CHARS[id].name + ' learns ' + (SKILLS[sk]?.name ?? sk) + '.');
    }
  }
  return out;
}

/** Writes fight results back to the save: health carries over, the fallen stand up at 1, and everyone catches their breath. */
export function applyBattle(s: Save, b: Battle): void {
  for (const u of b.units) {
    if (u.side !== 0 || !s.party[u.def]) continue;
    const max = stats(s, u.def).max;
    s.party[u.def].hp = Math.min(max, Math.max(1, u.hp) + Math.round(max * (b.rules.cowhitch ? 0.45 : 0.25)));
  }
  s.inv = { ...b.inv };
}

export function healAll(s: Save): void {
  for (const id of s.roster) s.party[id].hp = stats(s, id).max;
}
