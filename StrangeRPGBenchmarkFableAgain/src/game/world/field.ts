import type { App, Scene } from '../../app.ts';
import type { FB } from '../../core/fb.ts';
import { DOWN, SHADE } from '../../core/palette.ts';
import { RNG, hash } from '../../core/rng.ts';
import { textW, wrap } from '../../core/font.ts';
import { densityOf, hasSprite, isPerson, sprite } from '../../gfx/sprites.ts';
import { GLOW, GROUND, WALLS, tileSprite } from '../../gfx/tiles.ts';
import { LightMap, type Light } from '../../gfx/light.ts';
import { drawSky } from '../../gfx/backdrop.ts';
import { AREAS, CHARS, GEAR, ITEMS, KEEPSAKES } from '../data/index.ts';
import { MAPS, SCENES, SPEAKERS } from '../data/world.ts';
import { addKnot, addMember, healAll, removeMember, tiedKnots } from '../party.ts';
import { KNOTS, knotSlots } from '../data/knots.ts';
import { LOOKS } from '../data/looks.ts';
import { loadMap, pointOf, type Loaded, type TileDef } from './map.ts';
import { cond, type Op } from './script.ts';
import { BattleScene } from '../ui/battle.ts';
import { MenuScene } from '../ui/menu.ts';
import { ShopScene } from '../ui/shop.ts';
import { CardScene } from '../ui/card.ts';
import { SoundingScene } from '../ui/sounding.ts';
import { SHAFTS } from '../sounding.ts';
import { panel } from '../../ui.ts';

const DX = [0, 0, -1, 1];
const DY = [1, -1, 0, 0];
const DIRS: Record<string, number> = { down: 0, up: 1, left: 2, right: 3, d: 0, u: 1, l: 2, r: 3 };
const WIND: Record<string, number> = { windd: 0, windu: 1, windl: 2, windr: 3 };

type Variant = 'n' | 'h' | 'd' | 's';

export interface Actor {
  id: string;
  spr: string;
  v: Variant;
  x: number; y: number;
  /** Pixel offset from the tile it is moving to. */
  ox: number; oy: number;
  dir: number;
  speed: number;
  path: { x: number; y: number }[];
  solid: boolean;
  hidden: boolean;
  talk?: string;
  cond?: string;
  /** A party member that follows the player. */
  party: boolean;
  /** Height above its tile in pixels, negative is up. */
  alt: number;
  /** Vertical speed while floating away or dropping in. */
  fly: number;
  emote: string;
  emoteT: number;
  /** Lands without shaking the screen. */
  soft?: boolean;
  /** Phase of the blink, so people do not blink together. */
  ph: number;
  /** How far it wanders from its home tile. */
  roam: number;
  hx: number; hy: number;
  glow?: boolean;
}

interface Prop {
  kind: 'stone' | 'chest' | 'sign' | 'crate' | 'float';
  /** Floats tied to a crate. Each takes one off its weight. */
  lift?: number;
  x: number; y: number;
  id: string;
  wt: number;
  scene?: string;
  content?: string;
  open?: boolean;
  /** Steps left on a loaned stone, and where it goes back to. */
  loan?: number;
  home?: number;
}

interface Frame { ops: Op[]; ip: number; id: string }
interface Box { name: string; color: number; pages: string[][]; page: number; n: number; total: number; icon: string; who: string }

/** Speakers whose map figure has another name. */
const ICONS: Record<string, string> = { bailiff: 'bailiffnpc', auditor: 'auditornpc', clerk: 'clerknpc' };

/** The walking part of the game: one map, its people, the player, and the scene that is playing. */
export class Field implements Scene {
  opaque = true;
  m!: Loaded;
  actors: Actor[] = [];
  props: Prop[] = [];
  me!: Actor;
  trail: { x: number; y: number }[] = [];
  carry: Prop[] = [];
  private plates: { i: number; need: number; g: number }[] = [];
  private pans: { i: number; g: number }[] = [];
  /** Earlier states of a puzzle room, oldest first. */
  private hist: string[] = [];
  private undoT = 0;
  private wantBack = 0;
  private latched = new Set<number>();
  private groupOpen: Record<number, boolean> = {};
  private pressed = new Set<number>();
  private loans = new Set<number>();
  camX = 0; camY = 0;
  private camTo: { x: number; y: number } | Actor | null = null;
  frames: Frame[] = [];
  private wait = 0;
  private waitFor: (() => boolean) | null = null;
  box: Box | null = null;
  choice: { key: string; opts: string[]; sel: number } | null = null;
  private tips: string[] = [];
  private alias: Record<string, string> = {};
  since = 0;
  private fade = 0;
  private fadeDir = 0;
  private fadeDo: (() => void) | null = null;
  private banner = '';
  private bannerT = 0;
  private note = '';
  private noteT = 0;
  private shake = 0;
  private flash = 0;
  private savedT = 0;
  private bumpT = 0;
  private sliding = false;
  private turnT = 0;
  private landed = false;
  /** Night, 0 to 8: the map goes cold and dim, and lamps and windows show. */
  private dark = 0;
  /** What stands next to each tile: see tileSprite. */
  private nb = new Uint8Array(0);
  private blocksLight = new Uint8Array(0);
  private glows: Light[] = [];
  private lm: LightMap | null = null;
  private skyKind = '';
  wantSave = false;
  rng: RNG;
  private app: App;

  constructor(app: App) {
    this.app = app;
    this.rng = new RNG((app.save.frames * 31 + app.save.steps * 7 + 99) | 0);
    const s = app.save;
    this.enter(s.map, { x: s.x, y: s.y }, s.dir, true);
  }

  get save() { return this.app.save; }
  get busy(): boolean { return this.frames.length > 0 || !!this.box || !!this.choice || this.fade > 0; }
  /** What Tare carries. A float counts for less than nothing, and the total never goes under 0. */
  carryWt(): number { let n = 0; for (const p of this.carry) n += p.wt; return Math.max(0, n); }
  /** The weight lying on a tile: a stone, a float, or a crate less the floats tied to it. */
  private wtOn(x: number, y: number): number {
    const p = this.props.find((q) => q.x === x && q.y === y && (q.kind === 'stone' || q.kind === 'crate' || q.kind === 'float'));
    return p ? (p.kind === 'crate' ? Math.max(0, p.wt - (p.lift ?? 0)) : p.wt) : 0;
  }
  tile(x: number, y: number): TileDef { return this.m.tiles[y * this.m.w + x]; }
  find(id: string): Actor | undefined { return id === 'tare' || id === 'me' ? this.me : this.actors.find((a) => a.id === id); }

  private mk(id: string, spr: string, x: number, y: number, dir: number, v: Variant = 'n'): Actor {
    return { id, spr, v, x, y, ox: 0, oy: 0, dir, speed: 1, path: [], solid: true, hidden: false, party: false, alt: 0, fly: 0, emote: '', emoteT: 0, ph: hash(id) & 255, roam: 0, hx: x, hy: y };
  }

  private look(id: string): { spr: string; v: Variant } {
    if (id === 'tare') return this.save.flags.tare_wt === 0 ? { spr: 'tare2', v: 'h' } : { spr: 'tare', v: 'n' };
    const c = CHARS[id];
    if (!c) return { spr: id, v: 'n' };
    return { spr: id, v: c.traits?.includes('paid') ? 'd' : densityOf(c.wt) };
  }

  /** Loads a map and puts the player at a point or a position. */
  enter(mapId: string, at: string | { x: number; y: number }, dir = 0, first = false): void {
    const swap = MAPS[mapId]?.becomes?.split(':');
    if (swap && this.save.flags[swap[0]]) mapId = swap[1];
    const def = MAPS[mapId];
    if (!def) throw new Error('no map ' + mapId);
    const prevName = this.m?.def.name;
    const s = this.save;
    const m = loadMap(def);
    this.m = m;
    this.actors = []; this.props = []; this.carry = []; this.plates = []; this.pans = []; this.hist = []; this.undoT = 0; this.wantBack = 0;
    this.latched.clear(); this.loans.clear(); this.trail = [];
    const base = m.legend[def.base];
    for (let i = 0; i < m.tiles.length; i++) {
      const t = m.tiles[i];
      if (t.kind === 'stone') {
        this.props.push({ kind: 'stone', x: i % m.w, y: Math.floor(i / m.w), id: 'st' + i, wt: t.n || 1 });
        m.tiles[i] = base;
      } else if (t.kind === 'crate' || t.kind === 'float') {
        this.props.push({ kind: t.kind, x: i % m.w, y: Math.floor(i / m.w), id: t.kind + i, wt: t.kind === 'float' ? -1 : t.n || 1 });
        m.tiles[i] = base;
      } else if (t.kind === 'pan') this.pans.push({ i, g: t.n });
      else if (t.kind === 'plate' || t.kind === 'latch') this.plates.push({ i, need: t.n || 1, g: t.g });
    }
    this.buildLook();
    for (const ch of Object.keys(def.chests ?? {})) {
      (m.pts[ch] ?? []).forEach((p, k) => {
        const id = 'chest.' + def.id + '.' + ch + k;
        this.props.push({ kind: 'chest', x: p.x, y: p.y, id, wt: 0, content: (def.chests as Record<string, string>)[ch], open: !!s.flags[id] });
      });
    }
    for (const ch of Object.keys(def.signs ?? {})) {
      (m.pts[ch] ?? []).forEach((p, k) => this.props.push({ kind: 'sign', x: p.x, y: p.y, id: 'sign' + ch + k, wt: 0, scene: (def.signs as Record<string, string>)[ch] }));
    }
    for (const a of def.actors ?? []) {
      const p = pointOf(m, a.at);
      if (!p) continue;
      const act = this.mk(a.id, a.spr, p.x, p.y, a.dir ?? 0, a.v ?? 'n');
      act.talk = a.talk; act.cond = a.if; act.solid = !a.ghost; act.roam = a.roam ?? 0; act.glow = a.glow;
      act.hidden = !cond(s, a.if);
      this.actors.push(act);
    }
    const p = at === '@' ? { x: s.x, y: s.y } : typeof at === 'string' ? pointOf(m, at) ?? { x: 1, y: 1 } : at;
    const lk = this.look('tare');
    this.me = this.mk('tare', lk.spr, p.x, p.y, dir, lk.v);
    this.actors.push(this.me);
    this.followers();
    s.map = mapId; s.x = p.x; s.y = p.y; s.dir = dir;
    this.camTo = null;
    this.camera(true);
    this.press();
    if (def.name !== prevName) { this.banner = def.name; this.bannerT = 110; }
    this.app.music(def.music ?? null);
    this.app.tune('weight', s.flags.own_weight && s.flags.tare_wt ? 1 : 0);
    this.app.tune('intensity', 0.2);
    this.since = 0;
    if (!first) this.wantSave = true;
    if (def.enter && SCENES[def.enter]) this.run(def.enter);
  }

  /** Works out what stands next to each tile, where the lights are, and what the sky shows. */
  private buildLook(): void {
    const m = this.m, def = m.def;
    const n = m.w * m.h;
    this.nb = new Uint8Array(n);
    this.blocksLight = new Uint8Array(n);
    this.glows = [];
    const wall = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < m.w && y < m.h && WALLS.has(m.tiles[y * m.w + x].gen);
    for (let y = 0; y < m.h; y++) {
      for (let x = 0; x < m.w; x++) {
        const i = y * m.w + x, g = m.tiles[i].gen;
        if (WALLS.has(g)) {
          this.blocksLight[i] = g === 'window' ? 0 : 1;
          this.nb[i] = (wall(x, y - 1) ? 1 : 0) | (wall(x, y + 1) ? 2 : 0);
        } else if (wall(x, y - 1)) this.nb[i] = 1;
        const gl = GLOW[g];
        if (gl) this.glows.push({ x: x + 0.5, y: y + 0.5, r: gl[0], s: gl[1] });
        if (g === 'window') this.glows.push({ x: x + 0.5, y: y + 1.3, r: 2.8, s: 0.6 });
      }
    }
    this.skyKind = def.sky ?? (def.space ? (def.space.startsWith('streak') ? 'fall' : 'sky') : '');
    this.lm = null;
    this.relight();
  }

  /** Sets how dark the map is from its own light and the time of day. */
  private relight(): void {
    const def = this.m.def;
    const night = Math.min(1, this.dark / 8);
    const amb = Math.min(def.light ?? 1, 1 - 0.6 * night);
    if (amb >= 1) { this.lm = null; return; }
    const tint = night > 0 || def.tint === 'night' ? 1 : 0;
    if (!this.lm) this.lm = new LightMap(this.m.w, this.m.h, this.blocksLight, amb, tint, this.glows);
    else this.lm.setAmbient(amb, tint);
  }

  /** Rebuilds the line of party members behind the player. A map person with a member's id becomes that follower. */
  followers(): void {
    const s = this.save;
    const want = s.active.filter((id) => id !== 'tare');
    for (const a of this.actors) if (a.party && !want.includes(a.id)) { a.party = false; a.solid = false; }
    for (const id of want) {
      let a = this.actors.find((x) => x.id === id && !x.hidden);
      if (!a) {
        const lk = this.look(id);
        a = this.mk(id, lk.spr, this.me.x, this.me.y, this.me.dir, lk.v);
        this.actors.push(a);
      }
      a.party = true; a.solid = false; a.talk = undefined; a.cond = undefined; a.hidden = false;
    }
    const lk = this.look('tare');
    this.me.spr = lk.spr; this.me.v = lk.v;
  }

  private refresh(): void {
    for (const a of this.actors) if (a.cond !== undefined && !a.party) a.hidden = !cond(this.save, a.cond);
  }

  // ---- movement

  private moving(a: Actor): boolean { return !!(a.ox || a.oy || a.path.length || a.fly); }

  private go(a: Actor, x: number, y: number): void {
    const dx = x - a.x, dy = y - a.y;
    if (dx || dy) a.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 2 : 3) : dy < 0 ? 1 : 0;
    a.ox = (a.x - x) * 8; a.oy = (a.y - y) * 8;
    a.x = x; a.y = y;
  }

  private stepActor(a: Actor): boolean {
    if (a.fly) {
      a.alt += a.fly;
      if (a.fly < 0) { a.fly *= 1.05; if (a.alt < -170) { a.fly = 0; a.hidden = true; a.alt = 0; } }
      else { a.fly = Math.min(6, a.fly * 1.08); if (a.alt >= 0) { a.alt = 0; a.fly = 0; if (!a.soft) { this.shake = 10; this.app.sfx('thud'); } else this.app.sfx('put'); } }
      return false;
    }
    if (a.ox || a.oy) {
      const sp = a.speed;
      if (a.ox) a.ox -= Math.sign(a.ox) * Math.min(sp, Math.abs(a.ox));
      if (a.oy) a.oy -= Math.sign(a.oy) * Math.min(sp, Math.abs(a.oy));
      return !a.ox && !a.oy;
    }
    if (a.path.length) {
      const n = a.path.shift() as { x: number; y: number };
      this.go(a, n.x, n.y);
    } else if (a.speed !== 1 && a !== this.me && a.party) a.speed = 1;
    return false;
  }

  private solidAt(x: number, y: number): boolean {
    const m = this.m;
    if (x < 0 || y < 0 || x >= m.w || y >= m.h) return true;
    const t = this.tile(x, y);
    if (t.kind === 'gate') return !this.groupOpen[t.n];
    return t.solid;
  }

  /** True for a tile that does something when stepped on. Wanderers keep off those. */
  private marked(x: number, y: number): boolean {
    if (this.tile(x, y).kind) return true;
    const d = this.m.def;
    for (const set of [d.exits, d.triggers]) for (const ch of Object.keys(set ?? {})) if ((this.m.pts[ch] ?? []).some((p) => p.x === x && p.y === y)) return true;
    return false;
  }

  /** Lets idle wanderers take a step now and then, within a few tiles of where they started. */
  private roamAll(): void {
    const f = this.app.frame;
    for (const a of this.actors) {
      if (!a.roam || a.hidden || a.party || this.moving(a)) continue;
      if ((f + a.ph * 7) % 96) continue;
      const h = hash(a.id + ((f / 96) | 0));
      const d = (h >> 3) & 3;
      if (h % 3 === 0) { a.dir = d; continue; }
      const nx = a.x + DX[d], ny = a.y + DY[d];
      if (Math.abs(nx - a.hx) + Math.abs(ny - a.hy) > a.roam) continue;
      if (a.solid ? this.blocked(nx, ny, false) || (nx === this.me.x && ny === this.me.y) : this.solidAt(nx, ny)) continue;
      if (this.marked(nx, ny)) continue;
      a.speed = 0.5;
      this.go(a, nx, ny);
    }
  }

  /** Weight casts a shadow, so the Paid have none, and neither does Tare until Tare holds a weight of Tare's own. */
  private casts(a: Actor): boolean {
    if (a.hidden || a.alt < -60) return false;
    if (a.id === 'tare') return !!this.save.flags.own_weight && this.save.flags.tare_wt !== 0;
    return (a.v === 'n' || a.v === 's') && (a.solid || a.party);
  }

  /** Small loose things going up past the map. A place that is losing its weight sheds them all day. */
  private risers(fb: FB, cx: number, cy: number, frame: number, n: number): void {
    const ww = this.m.w * 8, wh = this.m.h * 8 + 40;
    for (let k = 0; k < Math.abs(n); k++) {
      const h = hash('r' + this.m.def.id + k);
      const sp = 2 + ((h >> 8) % 4);
      // A negative count is the far side, where loose things come down.
      const wy = n < 0 ? ((((frame / sp) | 0) + (h >> 11)) % wh) - 20 : wh - 20 - ((((frame / sp) | 0) + (h >> 11)) % wh);
      const x = (h % ww) - cx + ((((frame / 40) | 0) + k) & 1), y = wy - cy;
      const c = (n < 0 ? [3, 21, 24, 2] : [20, 2, 7, 1])[(h >> 16) & 3];
      const kind = (h >> 18) & 3;
      fb.set(x, y, c);
      if (kind === 0) fb.set(x + 1, y, c);
      else if (kind === 1) fb.set(x, y + 1, c);
      else if (kind === 2) { fb.set(x + 1, y, c); fb.set(x + 1, y + 1, c); }
    }
  }

  blocked(x: number, y: number, forMe: boolean): boolean {
    if (this.solidAt(x, y)) return true;
    const t = this.tile(x, y);
    if (forMe && t.kind === 'thin' && this.carryWt() > t.n) { this.say2('Too heavy to cross.'); return true; }
    if (this.props.some((p) => p.x === x && p.y === y)) return true;
    return this.actors.some((a) => a !== this.me && !a.hidden && a.solid && a.x === x && a.y === y);
  }

  /** Shortest walk between two tiles. People in the way are ignored, and so is everything when no way exists. */
  pathTo(ax: number, ay: number, tx: number, ty: number): { x: number; y: number }[] {
    const m = this.m;
    if (ax === tx && ay === ty) return [];
    const prev = new Int32Array(m.w * m.h).fill(-1);
    const start = ay * m.w + ax, goal = ty * m.w + tx;
    const q = [start];
    prev[start] = start;
    for (let h = 0; h < q.length; h++) {
      const k = q[h];
      if (k === goal) break;
      const x = k % m.w, y = (k - x) / m.w;
      for (let d = 0; d < 4; d++) {
        const nx = x + DX[d], ny = y + DY[d];
        if (nx < 0 || ny < 0 || nx >= m.w || ny >= m.h) continue;
        const nk = ny * m.w + nx;
        if (prev[nk] >= 0) continue;
        if (nk !== goal && (this.solidAt(nx, ny) || this.props.some((p) => p.x === nx && p.y === ny))) continue;
        prev[nk] = k;
        q.push(nk);
      }
    }
    const out: { x: number; y: number }[] = [];
    if (prev[goal] < 0) {
      let x = ax, y = ay;
      while (x !== tx) { x += Math.sign(tx - x); out.push({ x, y }); }
      while (y !== ty) { y += Math.sign(ty - y); out.push({ x, y }); }
      return out;
    }
    for (let k = goal; k !== start; k = prev[k]) out.unshift({ x: k % m.w, y: Math.floor(k / m.w) });
    return out;
  }

  private walkMe(nx: number, ny: number): void {
    const me = this.me;
    this.trail.unshift({ x: me.x, y: me.y });
    if (this.trail.length > 6) this.trail.length = 6;
    this.go(me, nx, ny);
    this.save.steps++;
    let k = 0;
    for (const a of this.actors) {
      if (!a.party) continue;
      const t = this.trail[k++];
      if (!t) continue;
      const far = Math.abs(a.x - t.x) + Math.abs(a.y - t.y);
      if (far === 0) continue;
      if (far === 1 && !a.ox && !a.oy) { a.path = []; a.speed = 1; this.go(a, t.x, t.y); }
      else { a.path = this.pathTo(a.x, a.y, t.x, t.y); a.speed = 2; }
    }
  }

  private press(): void {
    const m = this.m;
    this.pressed.clear();
    const groups: Record<number, boolean> = {};
    for (const pl of this.plates) {
      const x = pl.i % m.w, y = Math.floor(pl.i / m.w);
      let wt = this.wtOn(x, y);
      if (this.me && this.me.x === x && this.me.y === y) wt += this.carryWt() + (this.save.flags.tare_wt === 0 ? 0 : 1);
      let on = wt >= pl.need;
      if (this.tile(x, y).kind === 'latch') { if (on) this.latched.add(pl.i); on = this.latched.has(pl.i); }
      if (on) this.pressed.add(pl.i);
      groups[pl.g] = (groups[pl.g] ?? true) && on;
    }
    // A set of pans opens its gate when every pan weighs the same and none is empty. Tare counts for what Tare carries.
    const sets: Record<number, number[]> = {};
    for (const pn of this.pans) {
      const x = pn.i % m.w, y = Math.floor(pn.i / m.w);
      let wt = this.wtOn(x, y);
      if (this.me && this.me.x === x && this.me.y === y) wt += this.carryWt();
      (sets[pn.g] ??= []).push(Math.max(0, wt));
    }
    for (const g of Object.keys(sets)) {
      const ws = sets[+g];
      const on = ws[0] > 0 && ws.every((w) => w === ws[0]);
      groups[+g] = (groups[+g] ?? true) && on;
      if (on) for (const pn of this.pans) if (pn.g === +g) this.pressed.add(pn.i);
    }
    // A gate that something other than Tare has held open stays solved, so a way back never closes behind the player.
    const here = this.me ? this.me.y * m.w + this.me.x : -1;
    for (const g of Object.keys(groups)) {
      const key = 'g_' + m.def.id + '_' + g;
      if (this.save.flags[key]) groups[+g] = true;
      else if (groups[+g] && !this.plates.some((pl) => pl.g === +g && pl.i === here) && !this.pans.some((pn) => pn.g === +g && pn.i === here)) this.save.flags[key] = 1;
    }
    for (const g of Object.keys(groups)) {
      if (groups[+g] !== !!this.groupOpen[+g] && this.me) this.app.sfx(groups[+g] ? 'open' : 'close');
    }
    this.groupOpen = groups;
    const all = 'all_' + m.def.id;
    if (m.def.allDown && this.me && this.plates.length && !this.save.flags[all] && this.plates.every((pl) => this.pressed.has(pl.i) && pl.i !== here)) {
      this.save.flags[all] = 1;
      this.run(m.def.allDown);
    }
  }

  /** Tare weighs what Tare carries, and can push a crate that is no heavier. */
  private push(c: Prop, d: number): void {
    const w = Math.max(0, c.wt - (c.lift ?? 0));
    const tx = c.x + DX[d], ty = c.y + DY[d];
    const heavy = this.carryWt() < w;
    if (heavy || !this.crateFree(tx, ty)) {
      if (this.bumpT === 0) { this.app.sfx('bump'); this.bumpT = 16; if (heavy) this.say2('Too heavy to push. Carry ' + w + '.'); }
      return;
    }
    this.keep();
    const ox = c.x, oy = c.y;
    c.x = tx; c.y = ty;
    this.app.sfx('put');
    this.drift(ox, oy);
    this.walkMe(ox, oy);
  }

  /** True for a tile a crate can stand on. */
  private crateFree(x: number, y: number): boolean {
    if (this.solidAt(x, y) || this.tile(x, y).kind === 'thin') return false;
    if (this.props.some((p) => p.x === x && p.y === y)) return false;
    if (this.actors.some((a) => a !== this.me && !a.hidden && a.solid && a.x === x && a.y === y)) return false;
    const def = this.m.def;
    for (const ch of [...Object.keys(def.exits ?? {}), ...Object.keys(def.triggers ?? {})]) if ((this.m.pts[ch] ?? []).some((p) => p.x === x && p.y === y)) return false;
    return true;
  }

  /** A current carries any crate lighter than the current is strong, until the crate meets something. Tare's next tile counts as taken. */
  private drift(bx: number, by: number): void {
    // Crates go in map order, so the search in tools/solve.ts moves them the same way.
    const w0 = this.m.w;
    for (const c of this.props.filter((p) => p.kind === 'crate').sort((p, q) => p.y * w0 + p.x - (q.y * w0 + q.x))) {
      for (let k = 0; k < 40; k++) {
        const t = this.tile(c.x, c.y);
        if (t.kind !== 'wind' || Math.max(0, c.wt - (c.lift ?? 0)) >= t.n) break;
        const d = WIND[t.gen] ?? 0;
        const nx = c.x + DX[d], ny = c.y + DY[d];
        if (!this.crateFree(nx, ny) || (nx === bx && ny === by) || (this.me.x === nx && this.me.y === ny)) break;
        c.x = nx; c.y = ny;
      }
    }
  }

  /** Remembers a puzzle room as it stands, so the player can step back. The first entry is the room on arrival. */
  private keep(): void {
    if (!this.m.def.puzzle) return;
    this.hist.push(this.snap());
    if (this.hist.length > 300) this.hist.splice(1, 1);
  }

  private snap(): string {
    const me = this.me;
    return JSON.stringify({ x: me.x, y: me.y, d: me.dir, p: this.props.filter((q) => q.kind !== 'chest' && q.kind !== 'sign'), c: this.carry, l: [...this.loans], t: [...this.latched] });
  }

  /** Puts a puzzle room back one move, or back to how it was on arrival. */
  private back(all: boolean): void {
    if (!this.hist.length) return;
    const raw = all ? this.hist[0] : (this.hist.pop() as string);
    if (all) this.hist.length = 0;
    const s = JSON.parse(raw) as { x: number; y: number; d: number; p: Prop[]; c: Prop[]; l: number[]; t: number[] };
    this.props = [...this.props.filter((q) => q.kind === 'chest' || q.kind === 'sign'), ...s.p];
    this.carry = s.c;
    this.loans = new Set(s.l);
    this.latched = new Set(s.t);
    const me = this.me;
    me.x = s.x; me.y = s.y; me.dir = s.d; me.ox = me.oy = 0; me.path = [];
    this.trail = [];
    for (const a of this.actors) if (a.party) { a.x = s.x; a.y = s.y; a.ox = a.oy = 0; a.path = []; }
    this.save.x = s.x; this.save.y = s.y; this.save.dir = s.d;
    this.sliding = false;
    this.app.sfx(all ? 'close' : 'back');
    this.press();
  }

  private arrived(): void {
    const me = this.me, s = this.save, def = this.m.def;
    s.x = me.x; s.y = me.y; s.dir = me.dir;
    for (const p of [...this.props, ...this.carry]) {
      if (p.loan === undefined) continue;
      if (--p.loan <= 0) {
        this.props = this.props.filter((q) => q !== p);
        this.carry = this.carry.filter((q) => q !== p);
        this.loans.delete(p.home as number);
        this.say2('The loan came due.');
        this.app.sfx('close');
      }
    }
    this.press();
    if (this.busy) return;
    for (const ch of Object.keys(def.exits ?? {})) {
      if (!(this.m.pts[ch] ?? []).some((p) => p.x === me.x && p.y === me.y)) continue;
      const [dest, c] = (def.exits as Record<string, string>)[ch].split('?');
      if (!cond(s, c, this.carryWt())) continue;
      const [map, point, dir] = dest.split(':');
      this.travel(map, point, dir !== undefined ? DIRS[dir] ?? +dir : me.dir);
      return;
    }
    for (const ch of Object.keys(def.triggers ?? {})) {
      if (!(this.m.pts[ch] ?? []).some((p) => p.x === me.x && p.y === me.y)) continue;
      const [scene, c] = (def.triggers as Record<string, string>)[ch].split('?');
      if (!cond(s, c, this.carryWt())) continue;
      this.run(scene);
      this.runScript();
      if (this.busy) return;
    }
    const t = this.tile(me.x, me.y);
    if (t.kind === 'wind' && this.carryWt() < t.n) {
      const d = WIND[t.gen] ?? 0;
      const nx = me.x + DX[d], ny = me.y + DY[d];
      if (!this.blocked(nx, ny, true)) { const face = me.dir; this.walkMe(nx, ny); me.dir = face; me.speed = 2; this.sliding = true; return; }
    }
    this.sliding = false;
    me.speed = 1;
    if (def.area && AREAS[def.area]) {
      this.since++;
      if (this.since > 12 && this.rng.f() < 0.08) {
        const list = AREAS[def.area];
        this.fight(list[this.rng.int(list.length)], false);
      }
    }
  }

  travel(map: string, point: string, dir: number): void {
    this.app.sfx('door');
    this.fadeTo(() => this.enter(map, point, dir));
  }

  private fadeTo(f: () => void): void { this.fade = 1; this.fadeDir = 1; this.fadeDo = f; }

  fight(enc: string, story: boolean): void {
    const tips = this.tips;
    this.tips = [];
    this.since = 0;
    const zone = this.m.def.zone;
    const back = this.m.def.back;
    this.app.sfx('fight');
    this.fadeTo(() => {
      this.app.push(new BattleScene(this.app, enc, { story, tips, zone, back, sky: this.skyKind, onEnd: () => { this.fade = 16; this.fadeDir = -1; this.wantSave = true; this.app.music(this.m.def.music ?? null); this.followers(); } }));
    });
  }

  private interact(): void {
    const me = this.me, s = this.save;
    let x = me.x + DX[me.dir], y = me.y + DY[me.dir];
    if (x < 0 || y < 0 || x >= this.m.w || y >= this.m.h) return;
    if (['counter', 'table', 'desk'].includes(this.tile(x, y).gen) && !this.props.some((p) => p.x === x && p.y === y)) {
      const bx = x + DX[me.dir], by = y + DY[me.dir];
      if (this.actors.some((a) => !a.hidden && a.talk && a.x === bx && a.y === by)) { x = bx; y = by; }
    }
    const a = this.actors.find((q) => q !== me && !q.hidden && !q.party && q.x === x && q.y === y && q.talk);
    if (a) {
      if (isPerson(a.spr)) a.dir = me.dir ^ 1;
      this.run(a.talk as string);
      return;
    }
    const p = this.props.find((q) => q.x === x && q.y === y);
    if (p) {
      if (p.kind === 'sign' && p.scene) this.run(p.scene);
      else if (p.kind === 'chest') {
        if (p.open) return;
        p.open = true;
        s.flags[p.id] = 1;
        this.app.sfx('chest');
        this.grant(p.content ?? '', true);
      } else if (p.kind === 'stone' || p.kind === 'float') {
        if (this.carry.length >= 3) { this.say2('Hands full.'); return; }
        this.keep();
        this.props = this.props.filter((q) => q !== p);
        this.carry.push(p);
        this.app.sfx(p.kind === 'float' ? 'light' : 'lift');
        this.press();
      } else if (p.kind === 'crate') {
        // A float in hand is tied on. With no float in hand, one that is tied on comes off.
        const k = this.carry.findIndex((q) => q.kind === 'float');
        if (k >= 0) { this.keep(); this.carry.splice(k, 1); p.lift = (p.lift ?? 0) + 1; this.app.sfx('light'); }
        else if (p.lift) {
          if (this.carry.length >= 3) { this.say2('Hands full.'); return; }
          this.keep();
          p.lift--;
          this.carry.push({ kind: 'float', x: 0, y: 0, id: 'float' + this.app.frame, wt: -1 });
          this.app.sfx('heavy');
        } else { this.say2('A crate. It weighs ' + p.wt + '. Tare can push what is no heavier than Tare.'); return; }
        this.drift(-1, -1);
        this.press();
      }
      return;
    }
    for (const ch of Object.keys(this.m.def.use ?? {})) {
      if ((this.m.pts[ch] ?? []).some((q) => q.x === x && q.y === y)) { this.run((this.m.def.use as Record<string, string>)[ch]); return; }
    }
    const t = this.tile(x, y);
    if (t.kind === 'loan') {
      const k = y * this.m.w + x;
      if (this.loans.has(k)) { this.say2('One loan at a time.'); return; }
      if (this.carry.length >= 3) { this.say2('Hands full.'); return; }
      this.keep();
      this.loans.add(k);
      this.carry.push({ kind: 'stone', x: 0, y: 0, id: 'loan' + k, wt: t.n || 1, loan: (t.g || 3) * 10, home: k });
      this.app.sfx('lift');
      return;
    }
    // A pile never runs out, so a stone left on the wrong side of a current cannot strand the player.
    if (t.kind === 'pile') {
      if (this.carry.length >= 3) { this.say2('Hands full.'); return; }
      this.keep();
      this.carry.push({ kind: 'stone', x: 0, y: 0, id: 'pile' + this.app.frame, wt: t.n || 2 });
      this.app.sfx('lift');
      return;
    }
    if (this.carry.length && !this.blocked(x, y, false) && t.kind !== 'thin' && t.kind !== 'wind') {
      this.keep();
      const st = this.carry.pop() as Prop;
      st.x = x; st.y = y;
      this.props.push(st);
      this.app.sfx('put');
      this.press();
      return;
    }
    const lk = LOOKS[this.m.def.id + ':' + t.gen] ?? LOOKS[t.gen];
    if (lk) {
      const e = lk[hash(this.m.def.id + ':' + x + ',' + y) % lk.length];
      if (e[0] === '@') this.run(e.slice(1));
      else {
        let n = 0;
        for (let i = 0; i <= y * this.m.w + x; i++) if (this.m.tiles[i].gen === t.gen) n++;
        this.say('', e.split('{n}').join(String(n)));
      }
    }
  }

  /** Gives the player something described as "item:broth:2", "gear:hook", "grains:20", or "keepsake:ladle". */
  grant(what: string, tell: boolean): void {
    const s = this.save;
    const [kind, id, n] = what.split(':');
    let msg = '';
    if (kind === 'item' && ITEMS[id]) { const k = +(n ?? 1); s.inv[id] = (s.inv[id] ?? 0) + k; msg = 'Got ' + ITEMS[id].name + (k > 1 ? ' x' + k : '') + '.'; }
    else if (kind === 'gear' && GEAR[id]) { s.gear[id] = (s.gear[id] ?? 0) + 1; msg = 'Got ' + GEAR[id].name + '.'; }
    else if (kind === 'grains') { s.grains += +id; msg = 'Got ' + id + ' grains.'; }
    else if (kind === 'keepsake' && KEEPSAKES[id]) {
      if (!s.keepsakes.includes(id)) s.keepsakes.push(id);
      if (!s.keepsake) s.keepsake = id;
      msg = 'Got ' + KEEPSAKES[id].name + '.';
    }
    if (tell && msg) this.say('', msg);
  }

  // ---- scenes

  run(id: string): void {
    const ops = SCENES[id];
    if (!ops) { this.say2('(missing scene ' + id + ')'); return; }
    this.frames.push({ ops, ip: 0, id });
  }

  private say2(text: string): void { this.note = text; this.noteT = 60 + text.length * 2; }

  say(who: string, text: string): void {
    const sp = SPEAKERS[who];
    const name = who ? this.alias[who] ?? sp?.name ?? who[0].toUpperCase() + who.slice(1) : '';
    const s = this.save;
    const t = text.replace(/\{([a-z0-9_.]+)\}/g, (_m, k: string) => String(k === 'grains' ? s.grains : s.flags[k] ?? 0));
    const lines = wrap(t, 146);
    const pages: string[][] = [];
    for (let i = 0; i < lines.length; i += 3) pages.push(lines.slice(i, i + 3));
    let total = 0;
    for (const l of pages[0]) total += l.length;
    const icon = ICONS[who] ?? (hasSprite(who) ? who : '');
    this.box = { name, color: sp?.c ?? 2, pages, page: 0, n: 0, total, icon: who === 'tare' && this.save.flags.tare_wt === 0 ? 'tare2' : icon, who };
  }

  private updateBox(): void {
    const b = this.box as Box;
    const inp = this.app.input;
    const fast = inp.down('b');
    if (b.n < b.total) {
      b.n = Math.min(b.total, b.n + (fast ? 4 : 1));
      if (b.n % 3 === 0) this.app.sfx(b.who ? 'blip:' + b.who : 'blip');
      if (inp.pressed('a')) b.n = b.total;
      return;
    }
    if (inp.pressed('a') || (fast && this.app.frame % 4 === 0)) {
      if (b.page + 1 < b.pages.length) {
        b.page++; b.n = 0; b.total = 0;
        for (const l of b.pages[b.page]) b.total += l.length;
      } else this.box = null;
      this.app.sfx('next');
    }
  }

  private updateChoice(): void {
    const c = this.choice as { key: string; opts: string[]; sel: number };
    const inp = this.app.input;
    if (inp.rep('up')) { c.sel = (c.sel + c.opts.length - 1) % c.opts.length; this.app.sfx('move'); }
    if (inp.rep('down')) { c.sel = (c.sel + 1) % c.opts.length; this.app.sfx('move'); }
    if (inp.pressed('a')) { this.save.flags[c.key] = c.sel; this.choice = null; this.app.sfx('ok'); }
  }

  private runScript(): void {
    if (this.wait > 0) { this.wait--; return; }
    if (this.waitFor) { if (!this.waitFor()) return; this.waitFor = null; }
    let guard = 0;
    while (this.frames.length && guard++ < 300) {
      if (this.box || this.choice || this.fade > 0 || this.wait > 0 || this.waitFor || this.app.top !== this) return;
      const f = this.frames[this.frames.length - 1];
      if (f.ip >= f.ops.length) {
        this.frames.pop();
        if (!this.frames.length) { this.refresh(); this.camTo = null; this.alias = {}; }
        continue;
      }
      const op = f.ops[f.ip++];
      if (op.o === 'jmp') f.ip = op.to;
      else if (op.o === 'jf') { if (!cond(this.save, op.cond, this.carryWt())) f.ip = op.to; }
      else if (op.o === 'say') this.say(op.who, op.text);
      else this.cmd(op.c, op.a, op.raw);
    }
  }

  private pt(name: string): { x: number; y: number } {
    const p = pointOf(this.m, name);
    if (p) return p;
    const a = this.find(name);
    if (a) return { x: a.x, y: a.y };
    return { x: this.me.x, y: this.me.y };
  }

  private cmd(c: string, a: string[], raw: string): void {
    const s = this.save;
    const who = a[0] ? this.find(a[0]) : undefined;
    switch (c) {
      case 'walk': {
        if (!who) break;
        const p = this.pt(a[1]);
        who.hidden = false;
        who.path = this.pathTo(who.x, who.y, p.x, p.y);
        who.speed = a.includes('fast') ? 2 : a.includes('slow') ? 0.5 : 1;
        if (!a.includes('&')) this.waitFor = () => !this.moving(who);
        break;
      }
      case 'alt': {
        if (!who) break;
        const to = +(a[1] ?? 0);
        const sp = +(a[2] ?? 0.5);
        this.waitFor = () => { who.alt += Math.sign(to - who.alt) * Math.min(sp, Math.abs(to - who.alt)); return who.alt === to; };
        break;
      }
      case 'dark': this.dark = +(a[0] ?? 0); this.relight(); break;
      case 'step': {
        if (!who) break;
        const d = DIRS[a[1]] ?? 0;
        const n = +(a[2] ?? 1);
        who.path = [];
        for (let i = 1; i <= n; i++) who.path.push({ x: who.x + DX[d] * i, y: who.y + DY[d] * i });
        if (!a.includes('&')) this.waitFor = () => !this.moving(who);
        break;
      }
      case 'waitall': this.waitFor = () => !this.actors.some((x) => this.moving(x)); break;
      case 'wait': this.wait = +(a[0] ?? 30); break;
      case 'face': {
        if (!who) break;
        if (DIRS[a[1]] !== undefined) who.dir = DIRS[a[1]];
        else {
          const o = this.pt(a[1]);
          const dx = o.x - who.x, dy = o.y - who.y;
          who.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 2 : 3) : dy < 0 ? 1 : 0;
        }
        break;
      }
      case 'emote': if (who) { who.emote = a[1] ?? '!'; who.emoteT = +(a[2] ?? 50); this.wait = 24; this.app.sfx('emote'); } break;
      case 'set': s.flags[a[0]] = a[1] === undefined ? 1 : +a[1]; break;
      case 'add': s.flags[a[0]] = (s.flags[a[0]] ?? 0) + +(a[1] ?? 1); break;
      case 'once': if (s.flags[a[0]]) this.frames.pop(); else s.flags[a[0]] = 1; break;
      case 'stop': this.frames.pop(); break;
      case 'run': this.run(a[0]); break;
      case 'give': this.grant('item:' + a[0] + ':' + (a[1] ?? 1), !a.includes('quiet')); break;
      case 'gear': this.grant('gear:' + a[0], !a.includes('quiet')); break;
      case 'grains': if (a[0] === 'zero') s.grains = 0; else if (a[0] === 'half') s.grains = Math.floor(s.grains / 2); else this.grant('grains:' + a[0], !a.includes('quiet')); break;
      case 'pay': s.grains = Math.max(0, s.grains - +(a[0] ?? 0)); this.app.sfx('ok'); break;
      case 'keepsake': this.grant('keepsake:' + a[0], !a.includes('quiet')); break;
      case 'knot': {
        if (addKnot(s, a[0], false)) {
          this.app.sfx('join');
          const k = KNOTS[a[0]];
          const room = tiedKnots(s).length < knotSlots(s.ch);
          this.say('', k.name + ': a new knot for the line. ' + k.desc + (room ? '' : ' The line is full. Change knots under Line in the menu.'));
          if (room) {
            this.frames.push({ id: 'knot', ip: 0, ops: [
              { o: 'cmd', c: 'choice', a: ['q_knot'], raw: 'q_knot Tie it now. | Leave it loose.' },
              { o: 'jf', cond: 'q_knot=0', to: 3 },
              { o: 'cmd', c: 'tie', a: [a[0]], raw: a[0] },
            ] });
          }
        }
        break;
      }
      case 'tie': if (s.knots.includes(a[0]) && !s.tied.includes(a[0]) && tiedKnots(s).length < knotSlots(s.ch)) { s.tied.push(a[0]); this.app.sfx('equip'); } break;
      case 'losekeep':
        s.keepsakes = s.keepsakes.filter((k) => k !== a[0]);
        if (s.keepsake === a[0]) s.keepsake = s.keepsakes[0] ?? null;
        break;
      case 'take': s.inv[a[0]] = Math.max(0, (s.inv[a[0]] ?? 0) - +(a[1] ?? 1)); break;
      case 'join': {
        addMember(s, a[0], Math.max(1, s.party.tare.lv + +(a[1] ?? 0)));
        if (a[0] === 'dram' && !s.party.dram.charm && !s.flags.tag_given) { s.party.dram.charm = 'tag'; s.flags.tag_given = 1; }
        if (a[0] === 'killick' && !s.active.includes('killick')) s.active.push('killick');
        // On the far side the Bailiff fights as a fourth, for the one fight against his own weight.
        if (a[0] === 'hundredweight' && s.flags.v2 && !s.active.includes('hundredweight')) s.active.push('hundredweight');
        // Nought comes dressed in what Nought has: a shift and the chalk from the wall.
        if (a[0] === 'nought' && !s.flags.nought_kit) { s.flags.nought_kit = 1; s.party.nought.load = 'chalk'; s.party.nought.rig = 'shift'; }
        this.followers();
        this.app.sfx('join');
        break;
      }
      case 'leave': removeMember(s, a[0]); this.followers(); break;
      case 'uncharm': {
        const m = s.party[a[0]];
        if (m && m.charm === a[1]) m.charm = null;
        break;
      }
      case 'page': {
        const parts = raw.split('|').map((x) => x.trim());
        this.app.push(new CardScene(parts[0], '', parts.slice(1)));
        break;
      }
      case 'active': {
        // Puts a member into the walking party, in the last place.
        if (s.roster.includes(a[0]) && !s.active.includes(a[0])) {
          const rest = s.active.filter((x) => x !== 'tare' && x !== 'killick');
          if (rest.length >= 2) s.active = s.active.filter((x) => x !== rest[0]);
          s.active.push(a[0]);
        }
        this.followers();
        break;
      }
      case 'battle': this.fight(a[0], true); break;
      case 'tip': this.tips.push(raw); break;
      case 'map': this.fadeTo(() => this.enter(a[0], a[1], DIRS[a[2]] ?? 0)); break;
      case 'card': {
        const [t, sub] = raw.split('|').map((x) => x.trim());
        this.app.push(new CardScene(t, sub ?? ''));
        break;
      }
      case 'float': if (who) { who.fly = -0.3; who.v = 'd'; who.solid = false; if (!a.includes('&')) this.waitFor = () => who.hidden; this.app.sfx('float'); } break;
      case 'drop': {
        if (!who) break;
        const p = this.pt(a[1]);
        who.x = p.x; who.y = p.y; who.ox = 0; who.oy = 0; who.hidden = false; who.alt = -150; who.fly = 1.5; who.soft = a.includes('soft');
        this.waitFor = () => !who.fly;
        break;
      }
      case 'hide': if (who) { who.hidden = true; who.cond = undefined; } break;
      case 'show': {
        if (!who) break;
        const p = this.pt(a[1]);
        who.x = p.x; who.y = p.y; who.ox = 0; who.oy = 0; who.hidden = false; who.cond = undefined; who.alt = 0;
        if (DIRS[a[2]] !== undefined) who.dir = DIRS[a[2]];
        break;
      }
      case 'solid': if (who) who.solid = a[1] !== '0'; break;
      case 'shake': this.shake = +(a[0] ?? 12); this.app.sfx('thud'); break;
      case 'flash': this.flash = +(a[0] ?? 6); break;
      case 'sfx': this.app.sfx(a[0]); break;
      case 'music': this.app.music(a[0] === 'off' ? null : a[0]); break;
      case 'choice': {
        const key = a[0];
        const opts = raw.slice(key.length).split('|').map((x) => x.trim()).filter(Boolean);
        this.choice = { key, opts, sel: 0 };
        break;
      }
      case 'shop': this.app.push(new ShopScene(this.app, a[0])); break;
      case 'sound': {
        // The first reach of each mark pays once. Grains on the line pay only past the most the shaft has paid before.
        const sh = SHAFTS[a[0]];
        if (!sh) { this.say2('(no shaft ' + a[0] + ')'); break; }
        this.app.push(new SoundingScene(this.app, sh, (mark, grains, depth) => {
          this.app.music(this.m.def.music ?? null);
          const had = s.flags['snd_' + sh.id] ?? 0, paid = s.stats['sndg.' + sh.id] ?? 0;
          s.stats['snd.' + sh.id] = Math.max(s.stats['snd.' + sh.id] ?? 0, depth);
          if (grains > paid) { this.grant('grains:' + (grains - paid), true); s.stats['sndg.' + sh.id] = grains; }
          for (let k = had; k < mark; k++) {
            const pay = sh.pay[k];
            if (pay.startsWith('knot:')) this.cmd('knot', [pay.slice(5)], ''); else this.grant(pay, true);
          }
          if (mark > had) s.flags['snd_' + sh.id] = mark;
          this.wantSave = true;
        }));
        break;
      }
      case 'rest': healAll(s); this.flash = 4; this.app.sfx('rest'); break;
      case 'save': this.wantSave = true; break;
      case 'ch': s.ch = +a[0]; healAll(s); break;
      case 'cam': this.camTo = this.find(a[0]) ?? this.pt(a[0]); break;
      case 'camback': this.camTo = null; break;
      case 'tile': {
        const t = this.m.legend[a[1]];
        if (t) for (const p of this.m.pts[this.m.def.names?.[a[0]] ?? a[0]] ?? []) this.m.tiles[p.y * this.m.w + p.x] = t;
        this.buildLook();
        break;
      }
      case 'spr': if (who) { who.spr = a[1]; if (a[2]) who.v = a[2] as Variant; } break;
      case 'name': this.alias[a[0]] = raw.slice(a[0].length).trim(); break;
      case 'note': this.say2(raw); break;
      case 'look': this.followers(); break;
      case 'title': this.app.onTitle?.(); break;
      case 'ending': this.ending(a[0]); break;
      default: this.say2('(unknown @' + c + ')');
    }
  }

  /** Shows the last two cards, written as ledger entries, then returns to the title screen. */
  private ending(kind: string): void {
    const s = this.save, st = s.stats, app = this.app;
    const kept = [s.flags.ounce_kept ? 'Ounce' : '', s.flags.belayed ? 'the Bailiff' : '', s.flags.grain_kept ? 'Grain' : '', s.flags.gram_kept ? 'Gram' : ''].filter(Boolean);
    const head: Record<string, string[]> = {
      pay: ['Entry: Item One, set at the core. Held.', 'Entry: Settle, eleven houses, on the ground. Paid.', 'Entry: the Lender shows two colors.'],
      refuse: ['Entry: Item One, not collected. Struck.', 'Entry: Settle, eleven houses, adrift. Owes nothing.', 'Entry: kites, not counted.'],
      share: ['Entry: Item One, divided among 31 holders. No longer an item.', 'Entry: Settle, on one rope. No belts.', 'Entry: every holder, the same small weight.'],
      strike: ['Entry: the Lender. Struck.', 'Entry: every weight, with its holder. None on loan.', 'Entry: Settle, twelve houses, on the ground.'],
      collect: ['Entry: the Estate, collected entire.', 'Entry: two holders. Every weight there is.', 'Entry: all others, paid. Kites, not counted.'],
    };
    const v2 = kind === 'strike' || kind === 'collect';
    const deep = Object.keys(SHAFTS).reduce((n, id) => n + (st['snd.' + id] ?? 0), 0);
    const rooms = ['cache1', 'cache2', 'cache3', 'cache4', 'cache5', 'floatroom', 'house12', 'lastroom'].filter((id) => Object.keys(s.flags).some((k) => k.startsWith('g_' + id + '_'))).length;
    const mins = Math.floor(s.frames / 3600);
    const page = [
      'Ropes kept: ' + kept.length + ' of 4.',
      '  ' + (kept.join(', ') || 'none'),
      'Time carried: ' + Math.floor(mins / 60) + 'h ' + (mins % 60) + 'm. Steps: ' + s.steps + '.',
      'Fights: ' + (st.fights ?? 0) + '. Times down: ' + (st.kos ?? 0) + '.',
      'Weight moved: ' + (st.moved ?? 0) + '. Ropes tied: ' + (st.ropes ?? 0) + '.',
      'Sent floating: ' + (st.floated ?? 0) + '.',
    ];
    if (v2) {
      page.length = 2;
      page.push(
        'Time carried: ' + Math.floor(mins / 60) + 'h ' + (mins % 60) + 'm. Steps: ' + s.steps + '.',
        'Fights: ' + (st.fights ?? 0) + '. Times down: ' + (st.kos ?? 0) + '.',
        'Buried: ' + (st.buried ?? 0) + '. Hits at par: ' + (st.par ?? 0) + '.',
        'Fathoms sounded: ' + deep + '. Sealed rooms: ' + rooms + ' of 8.',
        'Lots sent up: ' + (s.flags.lots_sent ?? 0) + ' of 4.',
      );
      s.flags.ending2 = kind === 'strike' ? 1 : 2;
    } else {
      // The foot of a ledger page that runs on to the next one.
      page.push('Carried forward.');
      s.flags.ending = kind === 'pay' ? 1 : kind === 'refuse' ? 2 : 3;
    }
    app.store();
    app.music('title');
    const sub: Record<string, string> = { pay: 'paid', refuse: 'refused', share: 'shared', strike: 'struck', collect: 'collected' };
    app.push(new CardScene('TARE', sub[kind] ?? '', head[kind] ?? [], () => {
      app.push(new CardScene('YOUR PAGE', v2 ? 'Ledger, volume two' : 'Ledger, volume one', page, () => app.onTitle?.()));
    }, kind === 'pay' || kind === 'strike' ? 12 : 17));
  }

  // ---- frame

  private camera(snap: boolean): void {
    const t = this.camTo ?? this.me;
    const m = this.m;
    const mv = t as { ox?: number; oy?: number };
    const px = t.x * 8 + (mv.ox ?? 0), py = t.y * 8 + (mv.oy ?? 0);
    const tx = m.w * 8 <= 160 ? -Math.floor((160 - m.w * 8) / 2) : Math.max(0, Math.min(m.w * 8 - 160, px - 76));
    const ty = m.h * 8 <= 160 ? -Math.floor((160 - m.h * 8) / 2) : Math.max(0, Math.min(m.h * 8 - 160, py - 76));
    if (snap) { this.camX = tx; this.camY = ty; return; }
    const sp = this.camTo ? 2 : 4;
    this.camX += Math.sign(tx - this.camX) * Math.min(sp, Math.abs(tx - this.camX));
    this.camY += Math.sign(ty - this.camY) * Math.min(sp, Math.abs(ty - this.camY));
  }

  update(app: App): void {
    if (this.shake > 0) this.shake--;
    if (this.flash > 0) this.flash--;
    if (this.bannerT > 0) this.bannerT--;
    if (this.noteT > 0) this.noteT--;
    if (this.savedT > 0) this.savedT--;
    if (this.bumpT > 0) this.bumpT--;
    if (this.fade > 0) {
      this.fade += this.fadeDir * 2;
      if (this.fade >= 16 && this.fadeDir > 0) {
        this.fade = 16; this.fadeDir = -1;
        const f = this.fadeDo; this.fadeDo = null;
        if (f) f();
        if (app.top !== this) return;
      }
      if (this.fade <= 0) { this.fade = 0; this.fadeDir = 0; }
      return;
    }
    let landed = false;
    for (const a of this.actors) {
      if (a.emoteT > 0) a.emoteT--;
      const done = this.stepActor(a);
      if (done && a === this.me) landed = true;
    }
    if (this.m.def.puzzle && !this.busy) {
      // A tap of the key steps back one move. Holding it starts the room again.
      if (app.input.down('c')) { if (++this.undoT === 40) this.wantBack = 2; }
      else { if (this.undoT > 0 && this.undoT < 40) this.wantBack = 1; this.undoT = 0; }
    }
    if (!this.frames.length && !this.box && !this.choice) this.roamAll();
    this.landed = landed;
    if (landed) this.arrived();
    if (this.box) this.updateBox();
    else if (this.choice) this.updateChoice();
    else if (this.frames.length) this.runScript();
    else if (!this.fade && !this.moving(this.me)) {
      if (this.wantSave) { this.wantSave = false; app.store(); this.savedT = 40; }
      this.control(app);
    }
    this.camera(false);
  }

  private control(app: App): void {
    const me = this.me, inp = app.input;
    if (this.wantBack) { this.back(this.wantBack === 2); this.wantBack = 0; return; }
    if (inp.pressed('b')) { app.sfx('menu'); app.push(new MenuScene(app, () => this.followers())); return; }
    if (inp.pressed('a')) { this.interact(); return; }
    const d = inp.down('down') ? 0 : inp.down('up') ? 1 : inp.down('left') ? 2 : inp.down('right') ? 3 : -1;
    if (d < 0) { this.turnT = 0; return; }
    // A short press from a standstill turns in place, so a stone can be set down on any side.
    if (d !== me.dir) { me.dir = d; if (!this.landed) { this.turnT = 5; return; } }
    if (this.turnT > 0) { this.turnT--; return; }
    const nx = me.x + DX[d], ny = me.y + DY[d];
    const crate = this.props.find((p) => p.kind === 'crate' && p.x === nx && p.y === ny);
    if (crate) { this.push(crate, d); return; }
    if (this.blocked(nx, ny, true)) {
      if (this.bumpT === 0) { app.sfx('bump'); this.bumpT = 16; }
      return;
    }
    this.keep();
    this.walkMe(nx, ny);
  }

  draw(app: App, fb: FB): void {
    fb.clear(0);
    const m = this.m;
    const sx = this.shake > 0 ? ((this.shake * 7) % 5) - 2 : 0;
    const cx = Math.round(this.camX) + sx, cy = Math.round(this.camY);
    const tf = Math.floor(app.frame / 10);
    const x0 = Math.max(0, Math.floor(cx / 8)), y0 = Math.max(0, Math.floor(cy / 8));
    const x1 = Math.min(m.w - 1, Math.floor((cx + 159) / 8)), y1 = Math.min(m.h - 1, Math.floor((cy + 159) / 8));
    const lm = this.lm;
    const sky = this.skyKind;
    if (sky) drawSky(fb, sky, cx, cy, app.frame, this.save.ch, this.save.flags.ending === 1 ? 12 : 17);
    if (lm) {
      const me = this.me;
      const moving: Light[] = [];
      if (lm.amb < 0.75) {
        moving.push({ x: (me.x * 8 + me.ox + 4) / 8, y: (me.y * 8 + me.oy + 4) / 8, r: 3.4, s: 0.9 });
        for (const p of this.props) if (p.kind !== 'sign') moving.push({ x: p.x + 0.5, y: p.y + 0.5, r: 1.5, s: 0.5 });
        for (const a of this.actors) if (a.glow && !a.hidden) moving.push({ x: (a.x * 8 + a.ox + 4) / 8, y: (a.y * 8 + a.oy + 4) / 8, r: 2.3, s: 0.7 });
      }
      lm.setMoving(moving);
    }
    const shadeAt = (x: number, y: number): number[] | undefined => (lm ? SHADE[lm.tint][lm.level(x, y)] : undefined);
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const i = y * m.w + x;
        const t = m.tiles[i];
        let gen = t.gen;
        if (gen === 'void' || (sky && t.ch === ' ')) {
          // Open air under a floor shows the floor's underside.
          const up = sky && y > 0 ? m.tiles[i - m.w] : null;
          if (up && GROUND.has(up.gen) && !up.solid) fb.spr(tileSprite('under', DOWN[up.a], DOWN[DOWN[up.a]], x & 3), x * 8 - cx, y * 8 - cy, false, false, shadeAt(x, y - 1));
          continue;
        }
        if (t.kind === 'gate' && this.groupOpen[t.n]) gen = 'gateopen';
        else if ((t.kind === 'plate' || t.kind === 'latch') && this.pressed.has(i)) gen = 'plateon';
        else if (t.kind === 'pan' && this.pressed.has(i)) gen = 'panon';
        const lit = gen === 'window' && !!lm && lm.tint === 1;
        fb.spr(tileSprite(gen, t.a, lit ? 8 : t.b, (x * 7 + y * 13) & 7, tf, this.nb[i]), x * 8 - cx, y * 8 - cy, false, true, lit || GLOW[gen] ? undefined : shadeAt(x, y));
      }
    }
    for (const p of this.props) {
      const px = p.x * 8 - cx, py = p.y * 8 - cy;
      const sh = shadeAt(p.x, p.y);
      if (p.kind === 'stone') fb.fig(sprite('stoneobj', p.wt >= 3 ? 's' : p.wt === 2 ? 'n' : 'h'), px, py, false, sh);
      else if (p.kind === 'crate') {
        // Density is weight: a crate that floats have brought to nothing is dotted.
        const w = Math.max(0, p.wt - (p.lift ?? 0));
        fb.fig(sprite('crateobj', w >= 3 ? 's' : w === 2 ? 'n' : w === 1 ? 'h' : 'd'), px, py, false, sh);
        for (let k = 0; k < (p.lift ?? 0); k++) fb.fig(sprite('floatobj', 'h'), px - 2 + k * 4, py - 7, false, sh);
      } else if (p.kind === 'float') fb.fig(sprite('floatobj', 'h'), px, py - 1 - ((app.frame >> 4) & 1), false, sh);
      else if (p.kind === 'chest') fb.fig(tileSprite(p.open ? 'chestopen' : 'chest', 9, 8), px, py, false, sh);
      else fb.fig(tileSprite('sign', 7, 20), px, py, false, sh);
    }
    if (lm) lm.darken(fb, cx, cy);
    if (this.m.def.rise) this.risers(fb, cx, cy, app.frame, this.m.def.rise);
    const order = this.actors.filter((a) => !a.hidden).sort((a, b) => a.y * 8 + a.oy - (b.y * 8 + b.oy) || (a === this.me ? 1 : 0) - (b === this.me ? 1 : 0));
    for (const a of order) {
      const px = Math.floor(a.x * 8 + a.ox) - cx;
      const walking = !!(a.ox || a.oy);
      const gy = Math.floor(a.y * 8 + a.oy) - cy;
      const py = gy + Math.round(a.alt) - (walking && ((app.frame >> 3) & 1) ? 1 : 0);
      if (this.casts(a)) {
        // The shadow stays on the ground when its owner rises, and narrows.
        const k = a.alt < -8 ? 2 : a.alt < -2 ? 1 : 0;
        for (let i = 1 + k; i < 7 - k; i++) { const q = fb.get(px + i, gy + 8); if (q) fb.set(px + i, gy + 8, DOWN[q]); }
        if (!k) for (const i of [0, 7]) { const q = fb.get(px + i, gy + 7); if (q) fb.set(px + i, gy + 7, DOWN[q]); }
      }
      const person = isPerson(a.spr);
      const fr = walking ? 1 + ((app.frame >> 3) & 1) : (app.frame + a.ph * 3) % 250 < 7 ? 3 : 0;
      const sh = shadeAt(a.x, a.y);
      fb.fig(sprite(a.spr, a.v, person ? a.dir : 0, fr), px, py, !person && a.dir === 2, sh);
      if (a === this.me) this.carry.forEach((st, k) => fb.fig(st.kind === 'float' ? sprite('floatobj', 'h') : sprite('stoneobj', st.wt >= 3 ? 's' : st.wt === 2 ? 'n' : 'h'), px, py - 7 - k * 6, false, sh));
      if (a.emoteT > 0) {
        const w = textW(a.emote) + 4;
        fb.rect(px + 3 - (w >> 1), py - 10, w, 9, 0);
        fb.text(a.emote, px + 5 - (w >> 1), py - 9, 8);
      }
    }
    if (lm && lm.amb < 0.75) this.dust(fb, cx, cy, app.frame);
    if (this.flash > 0) fb.dith(0, 0, 160, 160, 1, Math.min(16, this.flash * 3));
    if (this.fade > 0) fb.dith(0, 0, 160, 160, 0, this.fade);
    if (this.carry.length) {
      const t = '¤' + this.carryWt();
      panel(fb, 160 - textW(t) - 8, 1, textW(t) + 7, 11, 3);
      fb.text(t, 160 - textW(t) - 4, 3, 8);
    }
    if (this.m.def.puzzle && !this.box && !this.choice && this.fade === 0 && !this.frames.length) {
      const t = 'C: step back. Hold: restart.';
      panel(fb, 2, 147, textW(t) + 7, 11, 3);
      fb.text(t, 6, 149, 3);
    }
    if (this.bannerT > 0 && !this.box && this.fade === 0) {
      const w = textW(this.banner) + 8;
      panel(fb, 2, 2, w, 12, 2);
      fb.text(this.banner, 6, 4, 1);
    }
    if (this.noteT > 0 && !this.box) {
      const lines = wrap(this.note, 148);
      let w = 0;
      for (const l of lines) w = Math.max(w, textW(l));
      panel(fb, 76 - (w >> 1), 20, w + 8, lines.length * 9 + 4, 3);
      lines.forEach((l, i) => fb.text(l, 80 - (w >> 1), 23 + i * 9, 1));
    }
    if (this.savedT > 0 && !this.box) fb.text('•', 154, 152, 3);
    if (this.box) this.drawBox(fb, app.frame);
    if (this.choice) {
      const c = this.choice;
      let w = 0;
      for (const o of c.opts) w = Math.max(w, textW(o));
      const h = c.opts.length * 9 + 5;
      const bx = 160 - w - 18, by = 114 - h;
      panel(fb, bx, by, w + 16, h, 8);
      c.opts.forEach((o, i) => {
        if (i === c.sel) fb.text('▸', bx + 3, by + 3 + i * 9, 8);
        fb.text(o, bx + 10, by + 3 + i * 9, i === c.sel ? 8 : 1);
      });
    }
  }

  /** Dust in lamplight. It rises. */
  private dust(fb: FB, cx: number, cy: number, frame: number): void {
    const lm = this.lm as LightMap, m = this.m;
    const ww = m.w * 8, wh = m.h * 8;
    for (let k = 0; k < 28; k++) {
      const h = hash('d' + k);
      const wx = h % ww;
      const wy = wh - 1 - ((((frame / (7 + (h >> 9) % 6)) | 0) + (h >> 12)) % wh);
      const x = wx - cx, y = wy - cy;
      if (x < 0 || y < 0 || x >= 160 || y >= 160) continue;
      if (lm.level(wx >> 3, wy >> 3) >= 2 && fb.get(x, y) === 0) fb.set(x, y, 20);
    }
  }

  private drawBox(fb: FB, frame: number): void {
    const b = this.box as Box;
    panel(fb, 0, 116, 160, 44, b.color);
    if (b.name) {
      const pad = b.icon ? 10 : 0;
      const w = textW(b.name) + 6 + pad;
      fb.rect(5, 111, w + 2, 11, 0);
      fb.frame(5, 111, w + 2, 11, b.color);
      if (b.icon) fb.spr(sprite(b.icon, 'n', 0, b.n < b.total && (frame >> 3) & 1 ? 0 : (frame % 200 < 6 ? 3 : 0)), 7, 113, false, false);
      fb.text(b.name, 9 + pad, 114, b.color);
    }
    let left = b.n;
    b.pages[b.page].forEach((l, i) => {
      if (left <= 0) return;
      const s = l.slice(0, left);
      left -= l.length;
      fb.text(s, 6, 126 + i * 10, 1);
    });
    if (b.n >= b.total && (frame >> 4) & 1) fb.text('▾', 150, 151, b.color);
  }
}
