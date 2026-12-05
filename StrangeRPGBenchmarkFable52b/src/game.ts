// The saved state of a run and the values derived from it.
import { levelFor } from './rules/progress';
import { NAMES, type Tradition } from './rules/tuning';

export type Flow<T = void> = Generator<void, T, void>;

export interface State {
  v: 1;
  ch: number; year: number; lee0: number;
  map: string; x: number; y: number;
  flags: Record<string, number>;
  seen: Record<string, number>;
  /** For each map, the year the Stone left each tile. Settlements grow from these. */
  visited: Record<string, Record<number, number>>;
  path: Record<string, number[]>;
  legend: number; offerings: number; mass: number; jar: number;
  names: string[]; name: string;
  carvings: string[]; slots: string[]; deep: string[]; passives: string[];
  acc: string[]; worn: string[];
  keeper: boolean; us: boolean; again: boolean; count: boolean; quicken: boolean;
  lessons: string[]; tradition: Tradition;
  dread: number; grace: number;
  losses: Record<string, number>;
  againAt: number; countZero: number; countShown: number;
  steps: number; waits: number; fights: number; chSteps: number;
  strata: number[];
  /** A line cut by an earlier finished game, shown worn on this one. */
  older: string;
}

export function fresh(): State {
  return {
    v: 1, ch: 1, year: 0, lee0: -1, map: 'valley', x: 9, y: 36,
    flags: {}, seen: {}, visited: {}, path: {},
    legend: 0, offerings: 0, mass: 1, jar: 2,
    names: [], name: '', carvings: [], slots: [], deep: [], passives: [], acc: [], worn: [],
    keeper: false, us: false, again: false, count: false, quicken: false,
    lessons: [], tradition: 'harry', dread: 0, grace: 0, losses: {},
    againAt: -1, countZero: -1, countShown: -1,
    steps: 0, waits: 0, fights: 0, chSteps: 0, strata: [], older: '',
  };
}

/** `mode` and `info` say what the game is waiting for. `auto` names a scripted player that takes the fight menus, for tests. */
export const G: { s: State; backdrop: () => void; frame: number; muted: boolean; mode: string; info: string[]; auto: string; events: string[]; dirty: boolean } =
  { s: fresh(), backdrop: () => {}, frame: 0, muted: false, mode: '', info: [], auto: '', events: [], dirty: false };

export const fmt = (n: number): string => Math.round(n).toLocaleString('en-US');

/** The current Keeper's number. One Keeper per 25 years since Lee was born. */
export function keeperNo(s: State = G.s): number {
  return s.lee0 < 0 ? 0 : 1 + Math.floor(Math.max(0, s.year - s.lee0) / 25);
}

/** The Keepers' oath as this generation says it. */
export function oath(s: State = G.s): string {
  if (s.ch >= 6) return 'Stalm.';
  if (s.ch === 1) return keeperNo(s) <= 8 ? "Stay till you're home." : 'Stay till home.';
  if (s.ch === 2) return 'Stay till home.';
  if (s.ch === 3) return 'Staytilhome.';
  return s.flags.gate_open ? 'Stattlum.' : 'Stattilom.';
}

/** The number the Count says. It reaches zero only when the story says so. */
export function countNow(s: State = G.s): number {
  if (s.countShown >= 0) return s.countShown;
  if (s.countZero < 0) return 240000;
  return Math.max(s.ch === 6 ? 300 : 100, Math.round((s.countZero - s.year) / 100) * 100);
}

export const AGAIN_PERIOD = 1200;
/** Steps until Again's next pass. Zero on the step it passes. */
export function againIn(s: State = G.s): number {
  if (!s.again || s.againAt < 0) return -1;
  const since = (((s.year - s.againAt) % AGAIN_PERIOD) + AGAIN_PERIOD) % AGAIN_PERIOD;
  return since === 0 ? 0 : Math.ceil((AGAIN_PERIOD - since) / 100);
}

export const level = (s: State = G.s): number => levelFor(s.legend).lv;
export const stoneName = (s: State = G.s): string => (s.name && NAMES[s.name] ? NAMES[s.name].title : 'Stone');
export const slotCount = (s: State = G.s): number => (s.ch >= 6 ? 5 : s.ch >= 4 ? 4 : 3);

const KEY = 'erratic.v1.';
let space = 'save';
/** Tests use their own slot so they never touch a player's save. */
export const setSaveSpace = (name: string): void => { space = name; };

export function save(): void {
  try { localStorage.setItem(KEY + space, JSON.stringify(G.s)); } catch { /* storage may be unavailable */ }
}
export function load(): State | null {
  try {
    const raw = localStorage.getItem(KEY + space);
    if (!raw) return null;
    const s = JSON.parse(raw) as State;
    return s && s.v === 1 ? { ...fresh(), ...s } : null;
  } catch { return null; }
}
export function wipe(): void { try { localStorage.removeItem(KEY + space); } catch { /* nothing to remove */ } }

export interface Meta { first: number; line: string; lineAt: number; done: number }
/** Facts that outlast a run: the first launch day and the last line a player cut. */
export function meta(): Meta {
  try {
    const raw = localStorage.getItem(KEY + 'meta');
    if (raw) return JSON.parse(raw) as Meta;
  } catch { /* fall through to a new record */ }
  const m: Meta = { first: Date.now(), line: '', lineAt: 0, done: 0 };
  setMeta(m);
  return m;
}
export function setMeta(m: Meta): void { try { localStorage.setItem(KEY + 'meta', JSON.stringify(m)); } catch { /* ignore */ } }

/** A cut line loses letters as real days pass. The same letters go every time for a given age. */
export function weather(line: string, days: number): string {
  let out = '';
  for (let i = 0; i < line.length; i++) {
    const h = (Math.imul(i + 7, 2654435761) >>> 0) % 100;
    out += line[i] !== ' ' && h < Math.min(85, days * 6) ? '.' : line[i];
  }
  return out;
}
