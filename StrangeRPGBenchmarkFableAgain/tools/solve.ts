// Solves a puzzle room by search over the same rules the field plays by: stones, floats, crates, plates, pans, thin walks,
// currents, loans, and piles. The answer is a list of moves the driver can replay through the real game.
import '../src/game/data/index.ts';
import { MAPS } from '../src/game/data/world.ts';
import { loadMap, type Loaded, type TileDef } from '../src/game/world/map.ts';

const DX = [0, 0, -1, 1];
const DY = [1, -1, 0, 0];
const WIND: Record<string, number> = { windd: 0, windu: 1, windl: 2, windr: 3 };

interface Item { k: 's' | 'c' | 'f'; w: number; lift: number; loan: number; home: number }
interface State { x: number; y: number; carry: Item[]; props: Map<number, Item>; loans: number[]; latched: number[]; solved: number[] }

export interface Answer { moves: string[] | null; states: number; capped: boolean }

const item = (k: Item['k'], w: number): Item => ({ k, w, lift: 0, loan: 0, home: -1 });
const wtOf = (p: Item | undefined): number => (!p ? 0 : p.k === 'c' ? Math.max(0, p.w - p.lift) : p.w);
const ser = (p: Item): string => p.k + p.w + (p.lift ? 'l' + p.lift : '') + (p.loan ? 't' + p.loan + 'h' + p.home : '');

class Room {
  m: Loaded;
  w: number;
  plates: { i: number; need: number; g: number; latch: boolean }[] = [];
  pans: { i: number; g: number }[] = [];
  noCrate = new Set<number>();
  fixed = new Set<number>();
  own: number;

  constructor(id: string, own: number) {
    this.m = loadMap(MAPS[id]);
    this.w = this.m.w;
    this.own = own;
    const def = this.m.def;
    for (const ch of [...Object.keys(def.exits ?? {}), ...Object.keys(def.triggers ?? {})]) for (const p of this.m.pts[ch] ?? []) this.noCrate.add(p.y * this.w + p.x);
    // Chests, signs, things to use, and people who stay put block like walls.
    for (const ch of [...Object.keys(def.chests ?? {}), ...Object.keys(def.signs ?? {}), ...Object.keys(def.use ?? {})]) for (const p of this.m.pts[ch] ?? []) this.fixed.add(p.y * this.w + p.x);
    for (const a of def.actors ?? []) if (!a.ghost && !a.if) for (const p of this.m.pts[a.at] ?? []) this.fixed.add(p.y * this.w + p.x);
  }

  tile(x: number, y: number): TileDef | null { return x < 0 || y < 0 || x >= this.w || y >= this.m.h ? null : this.m.tiles[y * this.w + x]; }

  start(at: { x: number; y: number }): State {
    const base = this.m.legend[this.m.def.base];
    const s: State = { x: at.x, y: at.y, carry: [], props: new Map(), loans: [], latched: [], solved: [] };
    this.m.tiles.forEach((t, i) => {
      if (t.kind === 'stone') { s.props.set(i, item('s', t.n || 1)); this.m.tiles[i] = base; }
      else if (t.kind === 'crate') { s.props.set(i, item('c', t.n || 1)); this.m.tiles[i] = base; }
      else if (t.kind === 'float') { s.props.set(i, item('f', -1)); this.m.tiles[i] = base; }
      else if (t.kind === 'pan') this.pans.push({ i, g: t.n });
      else if (t.kind === 'plate' || t.kind === 'latch') this.plates.push({ i, need: t.n || 1, g: t.g, latch: t.kind === 'latch' });
    });
    this.press(s);
    return s;
  }

  carryWt(s: State): number { let n = 0; for (const p of s.carry) n += p.w; return Math.max(0, n); }

  /** Which gate groups are open. It also records latches and groups that stay solved. */
  press(s: State): Set<number> {
    const here = s.y * this.w + s.x;
    const groups = new Map<number, boolean>();
    for (const pl of this.plates) {
      let wt = wtOf(s.props.get(pl.i));
      if (pl.i === here) wt += this.carryWt(s) + this.own;
      let on = wt >= pl.need;
      if (pl.latch) { if (on && !s.latched.includes(pl.i)) s.latched = [...s.latched, pl.i].sort((a, b) => a - b); on = s.latched.includes(pl.i); }
      groups.set(pl.g, (groups.get(pl.g) ?? true) && on);
    }
    const sets = new Map<number, number[]>();
    for (const pn of this.pans) {
      let wt = wtOf(s.props.get(pn.i));
      if (pn.i === here) wt += this.carryWt(s);
      sets.set(pn.g, [...(sets.get(pn.g) ?? []), Math.max(0, wt)]);
    }
    for (const [g, ws] of sets) groups.set(g, (groups.get(g) ?? true) && ws[0] > 0 && ws.every((w) => w === ws[0]));
    const open = new Set<number>();
    for (const [g, on] of groups) {
      if (s.solved.includes(g)) open.add(g);
      else if (on) {
        open.add(g);
        if (!this.plates.some((pl) => pl.g === g && pl.i === here) && !this.pans.some((pn) => pn.g === g && pn.i === here)) s.solved = [...s.solved, g].sort((a, b) => a - b);
      }
    }
    return open;
  }

  solid(s: State, open: Set<number>, x: number, y: number): boolean {
    const t = this.tile(x, y);
    if (!t) return true;
    if (t.kind === 'gate') return !open.has(t.n);
    return t.solid;
  }

  blocked(s: State, open: Set<number>, x: number, y: number, forMe: boolean): boolean {
    if (this.solid(s, open, x, y)) return true;
    const t = this.tile(x, y) as TileDef;
    if (forMe && t.kind === 'thin' && this.carryWt(s) > t.n) return true;
    const i = y * this.w + x;
    return s.props.has(i) || this.fixed.has(i);
  }

  crateFree(s: State, open: Set<number>, x: number, y: number): boolean {
    if (this.solid(s, open, x, y)) return false;
    const i = y * this.w + x;
    return (this.tile(x, y) as TileDef).kind !== 'thin' && !s.props.has(i) && !this.fixed.has(i) && !this.noCrate.has(i);
  }

  drift(s: State, open: Set<number>, bx: number, by: number): void {
    // Crates go in map order, as in the field.
    for (const [i0, c] of [...s.props].filter((e) => e[1].k === 'c').sort((p, q) => p[0] - q[0])) {
      let x = i0 % this.w, y = Math.floor(i0 / this.w);
      for (let k = 0; k < 40; k++) {
        const t = this.tile(x, y) as TileDef;
        if (t.kind !== 'wind' || wtOf(c) >= t.n) break;
        const d = WIND[t.gen] ?? 0;
        const nx = x + DX[d], ny = y + DY[d];
        if (!this.crateFree(s, open, nx, ny) || (nx === bx && ny === by) || (s.x === nx && s.y === ny)) break;
        s.props.delete(y * this.w + x);
        x = nx; y = ny;
        s.props.set(y * this.w + x, c);
      }
    }
  }

  /** What happens when Tare comes to rest on a tile: loans tick, plates read, and a current may carry Tare on. */
  arrive(s: State): void {
    for (let guard = 0; guard < 60; guard++) {
      for (const [i, p] of [...s.props]) if (p.loan && --p.loan <= 0) { s.props.delete(i); s.loans = s.loans.filter((h) => h !== p.home); }
      s.carry = s.carry.filter((p) => { if (p.loan && --p.loan <= 0) { s.loans = s.loans.filter((h) => h !== p.home); return false; } return true; });
      const open = this.press(s);
      const t = this.tile(s.x, s.y) as TileDef;
      if (t.kind !== 'wind' || this.carryWt(s) >= t.n) return;
      const d = WIND[t.gen] ?? 0;
      const nx = s.x + DX[d], ny = s.y + DY[d];
      if (this.blocked(s, open, nx, ny, true)) return;
      s.x = nx; s.y = ny;
    }
  }

  clone(s: State): State {
    const props = new Map<number, Item>();
    for (const [i, p] of s.props) props.set(i, { ...p });
    return { x: s.x, y: s.y, carry: s.carry.map((p) => ({ ...p })), props, loans: s.loans, latched: s.latched, solved: s.solved };
  }

  key(s: State): string {
    const ps = [...s.props].sort((a, b) => a[0] - b[0]).map(([i, p]) => i + ser(p)).join(',');
    return s.x + ',' + s.y + '|' + s.carry.map(ser).join(',') + '|' + ps + '|' + s.loans.join(',') + '|' + s.latched.join(',') + '|' + s.solved.join(',');
  }

  /** Applies a move ("m" and a direction) or the action key toward a direction ("i"). Returns null when nothing changes. */
  apply(s0: State, a: string): State | null {
    const s = this.clone(s0);
    const d = +a[1];
    const open = this.press(s);
    const x = s.x + DX[d], y = s.y + DY[d];
    const i = y * this.w + x;
    if (!this.tile(x, y)) return null;
    const p = s.props.get(i);
    if (a[0] === 'm') {
      if (p && p.k === 'c') {
        const tx = x + DX[d], ty = y + DY[d];
        if (this.carryWt(s) < wtOf(p) || !this.crateFree(s, open, tx, ty)) return null;
        s.props.delete(i);
        s.props.set(ty * this.w + tx, p);
        this.drift(s, open, x, y);
      } else if (this.blocked(s, open, x, y, true)) return null;
      s.x = x; s.y = y;
      this.arrive(s);
      return s;
    }
    if (this.fixed.has(i)) return null;
    const t = this.tile(x, y) as TileDef;
    if (p) {
      if (p.k === 's' || p.k === 'f') {
        if (s.carry.length >= 3) return null;
        s.props.delete(i);
        s.carry.push(p);
      } else {
        const k = s.carry.findIndex((q) => q.k === 'f');
        if (k >= 0) { s.carry.splice(k, 1); p.lift++; }
        else if (p.lift && s.carry.length < 3) { p.lift--; s.carry.push(item('f', -1)); }
        else return null;
        this.drift(s, open, -1, -1);
      }
      this.press(s);
      return s;
    }
    if (t.kind === 'loan') {
      if (s.loans.includes(i) || s.carry.length >= 3) return null;
      s.loans = [...s.loans, i].sort((p1, p2) => p1 - p2);
      s.carry.push({ k: 's', w: t.n || 1, lift: 0, loan: (t.g || 3) * 10, home: i });
      return s;
    }
    if (t.kind === 'pile') {
      if (s.carry.length >= 3) return null;
      s.carry.push(item('s', t.n || 2));
      return s;
    }
    if (s.carry.length && !this.blocked(s, open, x, y, false) && t.kind !== 'thin' && t.kind !== 'wind') {
      s.props.set(i, s.carry.pop() as Item);
      this.press(s);
      return s;
    }
    return null;
  }
}

const MOVES = ['m0', 'm1', 'm2', 'm3', 'i0', 'i1', 'i2', 'i3'];

/** Finds the shortest list of moves from a point to the room's goal. own is 1 when Tare has a weight of Tare's own. */
export function solve(mapId: string, from: string, own = 0, cap = 1500000): Answer {
  const room = new Room(mapId, own);
  const def = room.m.def;
  const goal = room.m.pts[def.puzzle ?? '']?.[0];
  const at = room.m.pts[from]?.[0];
  if (!goal || !at) throw new Error(`map ${mapId}: no goal "${def.puzzle}" or start "${from}"`);
  const first = room.start(at);
  const seen = new Map<string, number>([[room.key(first), 0]]);
  const states: State[] = [first];
  const parent: number[] = [-1];
  const via: string[] = [''];
  for (let head = 0; head < states.length; head++) {
    const s = states[head];
    if (s.x === goal.x && s.y === goal.y) {
      const moves: string[] = [];
      for (let k = head; parent[k] >= 0; k = parent[k]) moves.unshift(via[k]);
      return { moves, states: states.length, capped: false };
    }
    if (states.length > cap) return { moves: null, states: states.length, capped: true };
    for (const a of MOVES) {
      const n = room.apply(s, a);
      if (!n) continue;
      const k = room.key(n);
      if (seen.has(k)) continue;
      seen.set(k, states.length);
      states.push(n); parent.push(head); via.push(a);
    }
  }
  return { moves: null, states: states.length, capped: false };
}

/** A short description of an answer: its length, and how many pushes, lifts, and puts are in it. */
export function describe(mapId: string, from: string, moves: string[], own = 0): string {
  const room = new Room(mapId, own);
  let s = room.start(room.m.pts[from][0]);
  let pushes = 0, hands = 0;
  for (const a of moves) {
    const before = [...s.props.keys()].join(',');
    const n = room.apply(s, a) as State;
    if (a[0] === 'i') hands++;
    else if (before !== [...n.props.keys()].join(',')) pushes++;
    s = n;
  }
  return `${moves.length} moves, ${pushes} pushes, ${hands} uses of the action key`;
}
