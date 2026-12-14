import type { Spec } from '../gfx/sprites.ts';

export type Kind = 'heavy' | 'light' | 'plain';

/** Who a skill is aimed at. pair picks two units in any order, pair2 picks a first and a second. */
export type Tgt = 'enemy' | 'ally' | 'self' | 'any' | 'other' | 'enemies' | 'allies' | 'all' | 'pair' | 'pair2';

/** Overrides who an effect applies to. Without it the effect applies to the chosen targets. */
export type To = 'self' | 'foes' | 'friends' | 'all' | 'others' | 'partner';

export type Fx =
  | { t: 'dmg'; k: Kind; m: number; pierce?: boolean; flat?: boolean; per?: 'diff' | 'light' | 'load'; to?: To; hits?: number }
  | { t: 'heal'; pct: number; to?: To }
  | { t: 'wt'; n: number; to?: To }
  | { t: 'take'; n: number; to?: To; fill?: boolean }
  | { t: 'seize'; n: number }
  | { t: 'match'; keep?: boolean }
  | { t: 'own' }
  | { t: 'setwt'; n: number }
  | { t: 'give'; n: number }
  | { t: 'move'; n: number }
  | { t: 'rope' }
  | { t: 'cut'; m: number }
  | { t: 'st'; id: string; n: number; to?: To }
  | { t: 'delay'; n: number; to?: To }
  | { t: 'debt'; n: number; owe: number; due: number; to?: To }
  | { t: 'clear'; to?: To }
  | { t: 'sign' }
  | { t: 'even' }
  | { t: 'swap'; n: number }
  | { t: 'reset' }
  | { t: 'audit'; m: number }
  | { t: 'interest'; n: number }
  | { t: 'foreclose'; m: number }
  | { t: 'dmgpct'; pct: number; to?: To }
  | { t: 'cover' }
  | { t: 'unwind' }
  | { t: 'drop' }
  | { t: 'shed' }
  | { t: 'now' }
  | { t: 'offer'; id: string }
  | { t: 'flag'; id: string; n: number }
  | { t: 'merge'; add: number; due: number };

export interface Skill {
  id: string;
  name: string;
  desc: string;
  tg: Tgt;
  kind?: Kind;
  /** Multiplies the wait after using it. Below 1 is quick. */
  sp?: number;
  fx: Fx[];
  /** A telegraphed move: the unit announces it on one turn and uses it on the next. */
  wind?: boolean;
  /** Multiplies the wait between the announcement and the move. The default is 0.6. */
  ws?: number;
  /** Targeting hint for enemy AI: rand, low, heavy, light, norope, tare, hurt, self. */
  aim?: string;
  /** Line shown when an enemy uses it. */
  say?: string;
  /** Turns before it can be used again. */
  cd?: number;
}

export interface Zone {
  /** Near the ground no weight drops below 1 and nothing floats. */
  floor?: boolean;
  /** Ticks between updrafts. Each updraft takes 1 weight from every unit. */
  updraft?: number;
  /** Every aimed attack lands on the heaviest unit. */
  pull?: boolean;
  /** The far side. Nothing floats here, and a unit over its capacity sinks. It is buried at the third turn it starts that way. */
  heap?: boolean;
  /** A hit between two units of the same weight is doubled and ignores guard. */
  par?: boolean;
  /** Ticks between landings. Each landing hurts every unit by its weight times landK. */
  landing?: number;
  landK?: number;
}

export interface Unit {
  i: number;
  def: string;
  name: string;
  side: 0 | 1;
  spr: string;
  hp: number;
  max: number;
  pow: number;
  grd: number;
  wt: number;
  base: number;
  cap: number;
  minWt: number;
  skills: string[];
  traits: string[];
  next: number;
  /** 0 in the fight, 1 knocked out, 2 floated away, 3 buried. */
  out: 0 | 1 | 2 | 3;
  /** Turns in a row it has started over its capacity on the heap. */
  sink: number;
  st: Record<string, number>;
  rope: number;
  debt: number;
  due: number;
  zero: number;
  wind: { s: string; t: number[] } | null;
  cover: number;
  turn: number;
  used: Record<string, number>;
  boss: boolean;
  strike: Kind;
  /** Multiplies every wait. Bosses use it to act about once a round in spite of their weight. */
  spd: number;
  /** Multipliers on the heavy and light hits this unit deals. Knots set them. */
  mH: number;
  mL: number;
}

export interface Action { s?: string; item?: string; t: number[] }

export type Ev =
  | { e: 'turn'; u: number }
  | { e: 'use'; u: number; s: string; name: string; t: number[]; say?: string }
  | { e: 'tele'; u: number; s: string; name: string; t?: number[] }
  | { e: 'dmg'; u: number; n: number; hp: number; via?: string; k?: Kind }
  | { e: 'heal'; u: number; n: number; hp: number }
  | { e: 'wt'; u: number; d: number; wt: number }
  | { e: 'st'; u: number; id: string; on: boolean }
  | { e: 'rope'; a: number; b: number; on: boolean }
  | { e: 'ko'; u: number }
  | { e: 'away'; u: number }
  | { e: 'bury'; u: number }
  | { e: 'sink'; u: number; held: boolean; left: number; by?: number }
  | { e: 'pin'; u: number }
  | { e: 'skip'; u: number; why: string }
  | { e: 'env'; id: string }
  | { e: 'msg'; s: string }
  | { e: 'pull'; u: number }
  | { e: 'debt'; u: number; owe: number; due: number }
  | { e: 'pay'; u: number; n: number; short: number }
  | { e: 'offer'; u: number; id: string }
  | { e: 'end'; win: boolean };

export interface Battle {
  id: string;
  units: Unit[];
  t: number;
  seed: number;
  zone: Zone;
  envNext: number;
  /** 0 running, 1 won, 2 lost, 3 fled. */
  over: 0 | 1 | 2 | 3;
  /** Index of the party unit waiting for an order, or -1. */
  actor: number;
  cur: number;
  acts: number;
  inv: Record<string, number>;
  ev: Ev[];
  quiet: boolean;
  noFlee: boolean;
  /** Knots tied on the party's line. Each one changes a rule of the fight. */
  rules: Record<string, number>;
  /** Counters and one-time marks for this fight. */
  flags: Record<string, number>;
  /** Terms an enemy has offered. The fight waits until the party signs or refuses. */
  offer: { id: string; by: number } | null;
}

export interface UnitInit {
  def: string;
  name: string;
  side: 0 | 1;
  spr: string;
  hp: number;
  max: number;
  pow: number;
  grd: number;
  wt: number;
  cap: number;
  skills: string[];
  traits?: string[];
  minWt?: number;
  boss?: boolean;
  strike?: Kind;
  spd?: number;
}

export interface AiHelp {
  foes: Unit[];
  friends: Unit[];
  r: () => number;
  pick: <T>(a: T[]) => T;
  low: (a: Unit[]) => Unit;
  heavy: (a: Unit[]) => Unit;
  light: (a: Unit[]) => Unit;
  hpPct: number;
}

export interface EnemyDef {
  id: string;
  name: string;
  spr: Spec;
  hp: number;
  pow: number;
  grd: number;
  wt: number;
  cap: number;
  skills: string[];
  traits?: string[];
  /** Skill cycle. An entry "a|b" picks one at random. */
  pat?: string[];
  /** Skill cycle that counts only the turns the unit chose a move, so a wound-up move never skips an entry. */
  cyc?: string[];
  ai?: (b: Battle, u: Unit, h: AiHelp) => Action | null;
  xp: number;
  gr: number;
  drop?: [string, number][];
  /** Bestiary text, written as an Assessor's ledger entry. */
  entry: string;
  /** Effects applied when it is knocked out. Targets its rope partner, or its own side. */
  death?: Fx[];
  minWt?: number;
  boss?: boolean;
  /** Multiplies every wait. Below 1 acts more often. */
  spd?: number;
}

export interface CharDef {
  id: string;
  name: string;
  cls: string;
  spr: Spec;
  hp: [number, number];
  pow: [number, number];
  grd: [number, number];
  wt: number;
  cap: number;
  learn: [number, string][];
  traits?: string[];
  /** Gear slots this member cannot use. */
  no?: string[];
  strike: Kind;
  blurb: string;
}

export interface GearDef {
  id: string;
  name: string;
  slot: 'load' | 'rig' | 'charm';
  wt: number;
  pow?: number;
  grd?: number;
  hp?: number;
  cap?: number;
  kind?: Kind;
  trait?: string;
  price: number;
  desc: string;
}

export interface ItemDef {
  id: string;
  name: string;
  desc: string;
  tg: Tgt;
  fx: Fx[];
  price: number;
  /** Usable from the field menu. */
  field?: boolean;
}

export interface Member {
  id: string;
  lv: number;
  xp: number;
  hp: number;
  load: string | null;
  rig: string | null;
  charm: string | null;
}

export interface EncDef {
  id: string;
  foes: string[];
  /** Pairs of enemy positions that start roped together. */
  ropes?: [number, number][];
  zone?: Zone;
  boss?: boolean;
  noFlee?: boolean;
  music?: string;
  /** The party level this fight was built for. Left out, the chapter's level is used. */
  lv?: number;
}

export interface Save {
  v: number;
  ch: number;
  flags: Record<string, number>;
  party: Record<string, Member>;
  roster: string[];
  active: string[];
  inv: Record<string, number>;
  gear: Record<string, number>;
  grains: number;
  map: string;
  x: number;
  y: number;
  dir: number;
  keepsakes: string[];
  keepsake: string | null;
  steps: number;
  frames: number;
  seen: Record<string, number>;
  stats: Record<string, number>;
  log: number[][];
  /** Knots the party owns, and the ones tied on the line now. */
  knots: string[];
  tied: string[];
}
