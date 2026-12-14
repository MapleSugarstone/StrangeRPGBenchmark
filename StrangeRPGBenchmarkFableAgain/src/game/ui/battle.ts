import type { App, Scene } from '../../app.ts';
import type { FB } from '../../core/fb.ts';
import { textW, wrap } from '../../core/font.ts';
import { densityOf, isPerson, sprite } from '../../gfx/sprites.ts';
import { WALLS, tileSprite } from '../../gfx/tiles.ts';
import { drawLender, drawSky } from '../../gfx/backdrop.ts';
import { DOWN, SHADE } from '../../core/palette.ts';
import type { Action, Battle, Ev, Skill, Unit } from '../types.ts';
import { act, advance, answer, atPar, calcDmg, canBrace, lineHolds, floating, foes, friends, has, heaviest, held, living, mkBattle, upcoming, usable } from '../battle/engine.ts';
import { OFFERS } from '../data/offers.ts';
import { REMARKS } from '../data/remarks.ts';
import { ENC, ENEMIES, ITEMS, SKILLS, Z } from '../data/index.ts';
import { applyBattle, catchUp, enemyInits, gainXp, healAll, overLevel, partyInits, rewardOf, tiedKnots } from '../party.ts';
import { bar, list, listMove, panel, titled, type ListState, type Row } from '../../ui.ts';

export interface BattleOpts {
  story: boolean;
  tips: string[];
  zone?: string;
  back?: string;
  /** Sky behind the fight: see drawSky. Empty means a roof. */
  sky?: string;
  onEnd: (res: 'win' | 'fled') => void;
}

interface Vis {
  hp: number; wt: number; x: number; y: number;
  /** 0 standing, 1 down, 2 floated away. */
  out: number;
  gone: number;
  shake: number; hop: number;
  pop: string; popT: number; popC: number;
  rope: number;
  st: Record<string, number>;
  debt: number;
  wind: boolean;
}

type Phase = 'tips' | 'anim' | 'cmd' | 'items' | 'target' | 'offer' | 'won' | 'lost';

const ST_MARK: Record<string, [string, number]> = {
  braced: ['B', 12], rattled: ['r', 6], pinned: ['P', 4], leak: ['l', 23], lien: ['$', 8], seal: ['x', 16],
  quick: ['q', 10], taunt: ['!', 6], marked: ['m', 4], exposed: ['E', 8], ready: ['R', 9],
};
const ST_NAME: Record<string, string> = {
  braced: 'braced', rattled: 'rattled', pinned: 'pinned', leak: 'leaking', lien: 'lien', seal: 'sealed',
  quick: 'quick', taunt: 'drawing hits', marked: 'marked', exposed: 'exposed', ready: 'ready for a stop',
};

const lastCmd: Record<string, number> = {};

function yOf(wt: number): number {
  return 80 - Math.max(0, Math.min(12, 12 - wt)) * 4 + Math.min(2, Math.floor(Math.max(0, wt - 12) / 12));
}

/** The fight screen. It plays back what the rules engine reports and collects the player's orders. */
export class BattleScene implements Scene {
  opaque = true;
  b!: Battle;
  vis: Vis[] = [];
  private queue: Ev[] = [];
  private hold = 0;
  phase: Phase = 'anim';
  private log: string[] = [];
  private tips: string[];
  private tipPages: string[][] = [];
  private cmd: ListState = { sel: 0, top: 0 };
  private itemSt: ListState = { sel: 0, top: 0 };
  private rows: { a: Partial<Action>; row: Row; s?: Skill }[] = [];
  private pend: { s?: string; item?: string; tg: string; picked: number[] } | null = null;
  private cands: number[] = [];
  private cur = 0;
  private line: number[] = [];
  private snap: string;
  private result: string[] = [];
  private resultSel = 0;
  private turnU = -1;
  private seedBump = 0;
  private envT = 0;
  private envName = '';
  offerSel = 0;
  private spoke = new Set<string>();
  /** Small moving bits: weight that falls onto a unit or lifts off it, and sparks from a hit. */
  private bits: { x: number; y: number; vx: number; vy: number; t: number; c: number; big: boolean }[] = [];

  private app: App;
  private encId: string;
  private o: BattleOpts;

  constructor(app: App, encId: string, o: BattleOpts) {
    this.app = app; this.encId = encId; this.o = o;
    this.snap = JSON.stringify(app.save);
    this.tips = o.tips.slice();
    this.begin();
  }

  private begin(): void {
    const app = this.app, s = app.save;
    const e = ENC[this.encId];
    const zone = e.zone ?? (this.o.zone ? Z[this.o.zone] : undefined) ?? {};
    const seed = (s.frames * 131 + s.steps * 17 + this.seedBump * 7919 + 5) | 0;
    this.b = mkBattle(this.encId, partyInits(s), enemyInits(e, overLevel(s, e)), zone, seed, s.inv, e.ropes ?? [], !!e.noFlee || this.o.story, tiedKnots(s));
    const b = this.b;
    const pn = b.units.filter((u) => u.side === 0).length, en = b.units.length - pn;
    let pi = 0, ei = 0;
    this.vis = b.units.map((u) => {
      // Four to a side stand 19 apart, which leaves room for a two-figure weight beside each.
      const x = u.side === 1 ? (en >= 4 ? 4 + ei++ * 19 : 12 + ei++ * 24) : pn >= 4 ? 83 + pi++ * 19 : 98 + pi++ * 20;
      if (u.side === 1) s.seen[u.def] = 1;
      return { hp: u.hp, wt: u.wt, x, y: yOf(u.wt), out: u.out, gone: 0, shake: 0, hop: 0, pop: '', popT: 0, popC: 1, rope: u.rope, st: {}, debt: 0, wind: false };
    });
    s.stats.fights = (s.stats.fights ?? 0) + 1;
    this.log = [];
    this.spoke = new Set();
    this.queue = advance(b).slice();
    this.phase = 'anim';
    if (this.tips.length) {
      this.tipPages = this.tips.map((t) => wrap(t, 148));
      this.tips = [];
      this.phase = 'tips';
    }
    app.music(e.music ?? (e.boss ? 'boss' : 'battle'));
    app.tune('intensity', 0);
  }

  private name(i: number): string { return this.b.units[i]?.name ?? '?'; }

  private say(s: string): void {
    for (const l of wrap(s, 148)) this.log.push(l);
    while (this.log.length > 5) this.log.shift();
  }

  /** Tells the music how the fight stands. It rises as the enemy falls and as the party is hurt. */
  private tension(): void {
    let eh = 0, em = 0, ph = 0, pm = 0;
    for (const u of this.b.units) {
      if (has(u, 'bystander')) continue;
      const hp = u.out ? 0 : Math.max(0, this.vis[u.i].hp);
      if (u.side === 1) { em += u.max; eh += hp; } else { pm += u.max; ph += hp; }
    }
    this.app.tune('intensity', Math.max(em ? 1 - eh / em : 0, pm ? (1 - ph / pm) * 0.8 : 0));
  }

  /** Lets one party member say a short line about what just happened. Two lines a fight at most. */
  private remark(kind: string, about: number): void {
    if (this.spoke.size >= 2) return;
    const b = this.b;
    const pool = b.units.filter((u) => u.side === 0 && u.out === 0 && REMARKS[u.def]?.[kind] && (kind === 'low' ? u.i === about : u.i !== about));
    if (!pool.length) return;
    const u = pool[(b.acts + about + 7) % pool.length];
    const key = u.def + '.' + kind;
    if (this.spoke.has(key)) return;
    const st = this.app.save.stats;
    const n = (st['rm.' + key] = (st['rm.' + key] ?? 0) + 1);
    const boss = !!ENC[this.encId]?.boss;
    // Random fights stay quiet two times in three.
    if (!boss && n % 3 !== 1) return;
    this.spoke.add(key);
    const lines = REMARKS[u.def][kind];
    const l = lines[Math.floor((n - 1) / (boss ? 1 : 3)) % lines.length];
    this.say(l[0] === '*' ? l.slice(1) : u.name + ': "' + l + '"');
  }

  private pop(i: number, s: string, c: number): void {
    const v = this.vis[i];
    if (!v) return;
    v.pop = s; v.popT = 34; v.popC = c;
  }

  /** Plays one reported event and returns how many frames to hold before the next. */
  private play(e: Ev): number {
    const st = this.app.save.stats;
    switch (e.e) {
      case 'turn': this.turnU = e.u; return 0;
      case 'use': {
        this.vis[e.u].hop = 10;
        this.say(this.name(e.u) + ': ' + e.name + '.');
        if (e.say) this.say('"' + e.say + '"');
        this.app.sfx(this.b.units[e.u].side === 0 ? 'act' : 'eact');
        return 22;
      }
      case 'tele':
        this.vis[e.u].wind = true;
        {
          // A move wound up at one member names it, and says so when the two are level.
          const tu = e.t && e.t.length === 1 ? this.b.units[e.t[0]] : null;
          const at = tu && tu.side !== this.b.units[e.u].side ? tu : null;
          this.say(this.name(e.u) + ' winds up ' + e.name + (at ? ' at ' + at.name : '') + '!');
          if (at && atPar(this.b, this.b.units[e.u], at)) this.say('They are level. It will land double.');
        }
        this.pop(e.u, '!', 6);
        this.app.sfx('warn');
        return 34;
      case 'dmg': {
        const v = this.vis[e.u];
        v.hp = e.hp; v.shake = 10;
        this.pop(e.u, String(e.n), 4);
        for (let k = 0; k < 5; k++) this.bits.push({ x: v.x + 4, y: v.y + 4, vx: [2, -2, 1.2, -1.2, 0][k], vy: [-1, -1, 1.4, 1.4, -2][k], t: 7, c: k & 1 ? 4 : 1, big: false });
        const pre = e.via === 'rope' ? 'Rope: ' : e.via === 'debt' ? 'Debt: ' : e.via === 'land' ? 'Landing: ' : e.via === 'par' ? 'At par: ' : e.via === 'line' ? 'The line pulls. ' : '';
        if (e.via === 'par') { this.envT = 22; this.envName = 'PAR'; if (this.turnU >= 0 && this.b.units[this.turnU]?.side === 0) st.par = (st.par ?? 0) + 1; }
        this.say(pre + this.name(e.u) + ' takes ' + e.n + '.');
        this.app.sfx(e.via === 'rope' ? 'rope' : 'hit');
        if (this.b.units[e.u].side === 0 && e.hp > 0 && e.hp < this.b.units[e.u].max * 0.3) this.remark('low', e.u);
        return 16;
      }
      case 'heal': this.vis[e.u].hp = e.hp; this.pop(e.u, '+' + e.n, 10); this.say(this.name(e.u) + ' heals ' + e.n + '.'); this.app.sfx('heal'); return 16;
      case 'wt': {
        this.vis[e.u].wt = e.wt;
        this.pop(e.u, '¤' + (e.d > 0 ? '+' : '') + e.d, 8);
        for (let k = 0; k < Math.min(4, Math.abs(e.d)); k++) {
          const v = this.vis[e.u];
          this.bits.push({ x: v.x + 1 + k * 2, y: e.d > 0 ? v.y - 20 - k * 3 : v.y + 2, vx: 0, vy: e.d > 0 ? 1.5 : -1.3, t: e.d > 0 ? 13 + k * 2 : 16, c: e.d > 0 ? 8 : 9, big: true });
        }
        this.say(this.name(e.u) + (e.d > 0 ? ' gains ' : ' loses ') + Math.abs(e.d) + ' weight.');
        if (this.turnU >= 0 && this.b.units[this.turnU]?.side === 0) st.moved = (st.moved ?? 0) + Math.abs(e.d);
        this.app.sfx(e.d > 0 ? 'heavy' : 'light');
        return 14;
      }
      case 'st': {
        const v = this.vis[e.u];
        if (e.on) {
          v.st[e.id] = 1;
          this.pop(e.u, ST_NAME[e.id] ?? e.id, ST_MARK[e.id]?.[1] ?? 1);
          const boss = this.b.units[e.u].side === 1 && this.b.units[e.u].boss;
          if (boss && e.id === 'exposed' && this.b.zone.heap) this.remark('over', e.u);
          if (boss && e.id === 'ready') this.remark('ready', e.u);
          return 10;
        }
        delete v.st[e.id];
        return 0;
      }
      case 'rope': {
        if (e.on) {
          this.vis[e.a].rope = e.b; this.vis[e.b].rope = e.a;
          this.say(this.name(e.a) + ' and ' + this.name(e.b) + ' are roped.');
          st.ropes = (st.ropes ?? 0) + 1;
        } else { this.vis[e.a].rope = -1; this.vis[e.b].rope = -1; this.say('A rope comes off.'); }
        this.app.sfx('rope');
        return 14;
      }
      case 'ko': {
        const v = this.vis[e.u];
        v.out = 1; v.hp = 0; v.wind = false;
        this.say(this.name(e.u) + ' is down.');
        if (this.b.units[e.u].side === 0) { st.kos = (st.kos ?? 0) + 1; this.remark('ko', e.u); }
        this.app.sfx('ko');
        return 20;
      }
      case 'away': {
        const v = this.vis[e.u];
        v.out = 2; v.wind = false;
        this.say(this.name(e.u) + ' floats away.');
        if (this.b.units[e.u].side === 1) { st.floated = (st.floated ?? 0) + 1; this.remark('away', e.u); }
        this.app.sfx('float');
        return 36;
      }
      case 'bury': {
        const v = this.vis[e.u];
        v.out = 1; v.wind = false;
        this.say(this.name(e.u) + ' is buried.');
        if (this.b.units[e.u].side === 0) { st.kos = (st.kos ?? 0) + 1; this.remark('ko', e.u); }
        else { st.buried = (st.buried ?? 0) + 1; this.remark('pin', e.u); }
        this.app.sfx('thud');
        return 30;
      }
      case 'sink':
        this.pop(e.u, e.held ? 'held' : 'sinking', e.held ? 12 : 4);
        this.say(e.held ? (e.by !== undefined ? this.name(e.by) + ' holds ' + this.name(e.u) + ' up on the line.' : 'The line holds ' + this.name(e.u) + ' up.') : this.name(e.u) + ' holds too much and is sinking. ' + (e.left === 1 ? 'One turn left.' : 'Two turns left.'));
        this.app.sfx(e.held ? 'rope' : 'warn');
        if (this.b.units[e.u].side === 0) this.remark(e.held ? 'held' : 'sink', e.u);
        return 26;
      case 'pin': this.vis[e.u].st.pinned = 1; this.pop(e.u, 'pinned', 4); this.say(this.name(e.u) + ' is over its limit. Pinned.'); if (this.b.units[e.u].side === 1) this.remark('pin', e.u); this.app.sfx('thud'); return 20;
      case 'skip': delete this.vis[e.u].st.pinned; this.vis[e.u].wind = false; this.say(this.name(e.u) + (e.why === 'stopped' ? ' is stopped.' : ' loses the turn.')); return 16;
      case 'env': this.envT = 40; this.envName = e.id === 'landing' ? 'LANDING' : 'UPDRAFT'; this.say(e.id === 'landing' ? 'The fall catches up. Everything lands.' : 'An updraft takes 1 weight from everyone.'); this.app.sfx('thud'); return 26;
      case 'msg': this.say(e.s); return 20;
      case 'pull': this.pop(e.u, 'pulled', 16); this.say('The hit is pulled to ' + this.name(e.u) + '.'); return 12;
      case 'debt': this.vis[e.u].debt = e.owe; if (e.owe > 0) { this.pop(e.u, 'owes ' + e.owe, 8); this.say(this.name(e.u) + ' owes ' + e.owe + ' weight.'); return 14; } return 0;
      case 'offer': this.say(this.name(e.u) + ' offers terms.'); this.remark('offer', e.u); this.app.sfx('warn'); return 24;
      case 'pay': this.vis[e.u].debt = 0; this.say(this.name(e.u) + ' pays ' + e.n + '.' + (e.short ? ' Short by ' + e.short + '.' : '')); return 16;
      case 'end': return 20;
    }
    return 0;
  }

  private sync(): void {
    const b = this.b;
    b.units.forEach((u, i) => {
      const v = this.vis[i];
      v.hp = Math.max(0, u.hp); v.wt = u.wt; v.out = u.out; v.rope = u.rope; v.st = { ...u.st }; v.debt = u.debt; v.wind = !!u.wind;
    });
    this.line = upcoming(b, 9);
  }

  private openCmd(): void {
    const b = this.b, u = b.units[b.actor];
    this.rows = [];
    for (const id of u.skills) {
      const s = SKILLS[id];
      if (!s) continue;
      const ok = usable(b, u, s);
      this.rows.push({ a: { s: id }, s, row: { label: s.name, dim: !ok } });
    }
    this.rows.push({ a: { s: 'brace' }, s: SKILLS.brace, row: { label: 'Brace', dim: !canBrace(b, u) } });
    const hasItems = Object.keys(b.inv).some((k) => b.inv[k] > 0 && ITEMS[k]);
    this.rows.push({ a: { item: '?' }, row: { label: 'Items', dim: !hasItems } });
    if (!b.noFlee) this.rows.push({ a: { s: 'flee' }, row: { label: 'Run' } });
    this.cmd = { sel: Math.min(lastCmd[u.def] ?? 0, this.rows.length - 1), top: 0 };
    listMove(this.cmd, this.app.input, this.rows.length, 5);
    this.phase = 'cmd';
  }

  private finish(a: Action): void {
    const b = this.b;
    this.pend = null;
    this.queue = act(b, a).slice();
    for (const e of advance(b)) this.queue.push(e);
    this.phase = 'anim';
  }

  private startTarget(p: { s?: string; item?: string; tg: string }): void {
    const b = this.b, u = b.units[b.actor];
    this.pend = { ...p, picked: [] };
    const tg = p.tg;
    if (tg === 'self') { this.finish({ s: p.s, item: p.item, t: [u.i] }); return; }
    this.setCands();
    if (!this.cands.length) { this.pend = null; this.phase = 'cmd'; this.app.sfx('bump'); return; }
    this.phase = 'target';
  }

  private setCands(): void {
    const b = this.b, u = b.units[b.actor], p = this.pend;
    if (!p) return;
    const tg = p.tg;
    let c: Unit[];
    if (tg === 'enemy' || tg === 'enemies') c = foes(b, u);
    else if (tg === 'ally' || tg === 'allies') c = friends(b, u);
    else if (tg === 'other') c = living(b).filter((x) => x !== u);
    else c = living(b);
    if (p.picked.length) c = c.filter((x) => !p.picked.includes(x.i));
    this.cands = c.sort((x, y) => this.vis[x.i].x - this.vis[y.i].x).map((x) => x.i);
    const wantFoe = tg === 'enemy' || ((tg === 'pair' || tg === 'pair2' || tg === 'any' || tg === 'other') && this.offensive(p));
    let k = this.cands.findIndex((i) => (b.units[i].side === 1) === wantFoe);
    if (k < 0) k = 0;
    if (tg === 'ally' && p.s !== 'carry') { const me = this.cands.indexOf(u.i); if (me >= 0) k = me; }
    // None starts on whoever carries the most over its own weight.
    if (p.s === 'none') {
      const over = (i: number): number => b.units[i].wt - b.units[i].base;
      const most = this.cands.reduce((q, i) => (over(i) > over(q) ? i : q), this.cands[0]);
      if (over(most) > 0) k = this.cands.indexOf(most);
    }
    this.cur = k;
  }

  private offensive(p: { s?: string; item?: string }): boolean {
    const id = p.s ?? p.item ?? '';
    return ['shoulder', 'takeall', 'lash', 'cut', 'handoff', 'knife', 'bladder', 'seize', 'sixfingers', 'weighin'].includes(id);
  }

  private multi(tg: string): boolean { return tg === 'enemies' || tg === 'allies' || tg === 'all'; }

  private preview(): string[] {
    const b = this.b, u = b.units[b.actor], p = this.pend;
    if (!p) return [];
    const out: string[] = [];
    const fx = p.s ? SKILLS[p.s].fx : ITEMS[p.item as string].fx;
    const tgt = b.units[this.cands[this.cur]];
    if (!tgt) return out;
    const d = fx.find((f) => f.t === 'dmg');
    if (d && d.t === 'dmg' && !this.multi(p.tg)) {
      let x = tgt;
      if (b.zone.pull && x.side !== u.side) { const h = heaviest(b, x.side, x); if (h && h !== x) { x = h; out.push('Pulled to ' + x.name); } }
      const k = p.s === 'strike' ? u.strike : d.k;
      let m = d.m;
      if (d.per === 'diff') m += 0.06 * Math.min(20, Math.max(0, x.wt - u.wt));
      if (d.per === 'light' && x.wt <= 3) m *= 1.5;
      if (atPar(b, u, x)) out.push(has(u, 'parstone') ? 'At par: 2.5 times' : 'At par: double');
      else if (has(x, 'sum')) out.push('Not at par: a quarter');
      out.push('Hit about ' + Math.max(1, Math.round(calcDmg(u, x, k, m, !!d.pierce, 1, !!d.flat, b))));
      if (x.rope >= 0) out.push('Half to ' + b.units[x.rope].name);
    }
    // Where the weight ends up, for the moves that carry it.
    // Each line fits the 16 characters the target box has room for.
    const holds = (x: Unit, n: number): string => {
      if (b.zone.heap && n > x.cap && !has(x, 'fixed')) return n + '/' + x.cap + (x.boss ? ': too much!' : ': sinks');
      return (x === u ? (x.name.length <= 6 ? x.name : 'Self') + ' holds ' : 'It holds ') + n + '/' + x.cap;
    };
    const blocked = tgt.side !== u.side && !!tgt.st.braced;
    for (const f of fx) {
      if (blocked || has(tgt, 'fixed') || has(tgt, 'paid')) break;
      if (f.t === 'drop') {
        const n = Math.min(Math.max(0, u.wt - u.base), 99 - tgt.wt);
        out.push(n > 0 ? holds(tgt, tgt.wt + n) : 'Nothing to drop');
      } else if (f.t === 'shed') {
        const n = Math.max(0, tgt.wt - Math.max(tgt.base, tgt.minWt));
        out.push(n > 0 ? 'Lets go of ' + n : 'Nothing extra');
      } else if (f.t === 'take' && !f.to) {
        const room = f.fill ? Math.max(0, u.cap - u.wt) : 99;
        const n = Math.max(0, Math.min(f.n, room, tgt.wt - tgt.minWt));
        out.push(holds(u, u.wt + n));
      } else if (f.t === 'give' && tgt !== u) {
        const n = Math.max(0, Math.min(f.n, u.wt - u.minWt));
        out.push(holds(tgt, tgt.wt + n));
      }
    }
    return out;
  }

  update(app: App): void {
    const inp = app.input;
    for (const v of this.vis) {
      if (v.shake > 0) v.shake--;
      if (v.hop > 0) v.hop--;
      if (v.popT > 0) v.popT--;
      if (v.out === 2 && v.gone < 120) v.gone += 2;
      if (v.out === 1 && v.gone < 20) v.gone++;
      const ty = yOf(v.wt);
      if (v.y !== ty) v.y += Math.sign(ty - v.y);
    }
    if (this.envT > 0) this.envT--;
    for (const p of this.bits) { p.x += p.vx; p.y += p.vy; p.t--; }
    if (this.bits.length) this.bits = this.bits.filter((p) => p.t > 0);
    if (this.phase === 'tips') {
      if (inp.pressed('a')) { this.tipPages.shift(); app.sfx('next'); if (!this.tipPages.length) this.phase = 'anim'; }
      return;
    }
    if (this.phase === 'anim') {
      const fast = inp.down('a') || inp.down('b');
      let budget = fast ? 4 : 1;
      while (budget-- > 0) {
        if (this.hold > 0) { this.hold--; continue; }
        const e = this.queue.shift();
        if (e) { this.hold = this.play(e); if (e.e === 'dmg' || e.e === 'heal' || e.e === 'ko' || e.e === 'away') this.tension(); continue; }
        this.sync();
        const b = this.b;
        if (b.over === 1) this.win();
        else if (b.over === 2) { this.phase = 'lost'; this.resultSel = 0; app.sfx('lose'); app.music(null); }
        else if (b.over === 3) { applyBattle(app.save, b); this.leave('fled'); }
        else if (b.offer) { this.phase = 'offer'; this.offerSel = 0; }
        else if (b.actor >= 0) this.openCmd();
        else { this.queue = advance(b).slice(); if (!this.queue.length && !b.over) { b.over = 2; } }
        break;
      }
      return;
    }
    if (this.phase === 'offer') {
      if (inp.rep('up') || inp.rep('down')) { this.offerSel ^= 1; app.sfx('move'); }
      if (inp.pressed('a')) {
        app.sfx('ok');
        const st = app.save.stats;
        if (this.offerSel === 0) st.signed = (st.signed ?? 0) + 1; else st.refused = (st.refused ?? 0) + 1;
        this.queue = answer(this.b, this.offerSel === 0).slice();
        for (const e of advance(this.b)) this.queue.push(e);
        this.phase = 'anim';
      }
      return;
    }
    if (this.phase === 'cmd') {
      if (listMove(this.cmd, inp, this.rows.length, 5)) app.sfx('move');
      if (inp.pressed('a')) {
        const r = this.rows[this.cmd.sel];
        const u = this.b.units[this.b.actor];
        if (r.row.dim) { app.sfx('bump'); return; }
        lastCmd[u.def] = this.cmd.sel;
        app.sfx('ok');
        if (r.a.item) { this.openItems(); return; }
        if (r.a.s === 'flee' || r.a.s === 'brace') { this.finish({ s: r.a.s, t: [u.i] }); return; }
        this.startTarget({ s: r.a.s, tg: (r.s as Skill).tg });
      }
      return;
    }
    if (this.phase === 'items') {
      const ids = this.itemIds();
      if (listMove(this.itemSt, inp, ids.length, 5)) app.sfx('move');
      if (inp.pressed('b')) { this.phase = 'cmd'; app.sfx('back'); return; }
      if (inp.pressed('a') && ids.length) { app.sfx('ok'); this.startTarget({ item: ids[this.itemSt.sel], tg: ITEMS[ids[this.itemSt.sel]].tg }); }
      return;
    }
    if (this.phase === 'target') {
      const p = this.pend as { s?: string; item?: string; tg: string; picked: number[] };
      const n = this.cands.length;
      if (!this.multi(p.tg)) {
        if (inp.rep('left') || inp.rep('up')) { this.cur = (this.cur + n - 1) % n; app.sfx('move'); }
        if (inp.rep('right') || inp.rep('down')) { this.cur = (this.cur + 1) % n; app.sfx('move'); }
      }
      if (inp.pressed('b')) {
        app.sfx('back');
        if (p.picked.length) { p.picked.pop(); this.setCands(); return; }
        this.phase = p.item ? 'items' : 'cmd';
        this.pend = null;
        return;
      }
      if (inp.pressed('a')) {
        app.sfx('ok');
        if (this.multi(p.tg)) { this.finish({ s: p.s, item: p.item, t: this.cands.slice() }); return; }
        p.picked.push(this.cands[this.cur]);
        if ((p.tg === 'pair' || p.tg === 'pair2') && p.picked.length < 2) { this.setCands(); if (!this.cands.length) { p.picked.pop(); this.setCands(); } return; }
        this.finish({ s: p.s, item: p.item, t: p.picked.slice() });
      }
      return;
    }
    if (this.phase === 'won') {
      if (inp.pressed('a')) { app.sfx('next'); this.result.splice(0, 4); if (!this.result.length) this.leave('win'); }
      return;
    }
    if (this.phase === 'lost') {
      if (inp.rep('up') || inp.rep('down')) { this.resultSel ^= 1; app.sfx('move'); }
      if (inp.pressed('a')) {
        app.sfx('ok');
        // A retry starts rested and shows the fight's tips again.
        if (this.resultSel === 0) { app.save = JSON.parse(this.snap); healAll(app.save); this.seedBump++; this.tips = this.o.tips.slice(); this.begin(); }
        else { app.save = JSON.parse(this.snap); app.onTitle?.(); }
      }
    }
  }

  private itemIds(): string[] { return Object.keys(this.b.inv).filter((k) => this.b.inv[k] > 0 && ITEMS[k]); }

  private openItems(): void {
    const ids = this.itemIds();
    if (this.itemSt.sel >= ids.length) this.itemSt = { sel: 0, top: 0 };
    this.phase = 'items';
  }

  private win(): void {
    const app = this.app, s = app.save, b = this.b;
    const rw = rewardOf(b, catchUp(s, ENC[b.id]));
    applyBattle(s, b);
    s.grains += rw.gr;
    for (const d of rw.drops) s.inv[d] = (s.inv[d] ?? 0) + 1;
    const ups = gainXp(s, rw.xp);
    s.stats.wins = (s.stats.wins ?? 0) + 1;
    this.result = ['Won. ' + rw.xp + ' experience, ' + rw.gr + ' grains.'];
    const got: Record<string, number> = {};
    for (const d of rw.drops) got[d] = (got[d] ?? 0) + 1;
    for (const d of Object.keys(got)) this.result.push('Found ' + ITEMS[d].name + (got[d] > 1 ? ' x' + got[d] : '') + '.');
    for (const u of ups) this.result.push(u);
    this.phase = 'won';
    app.sfx('win');
    app.music(null);
  }

  private leave(res: 'win' | 'fled'): void {
    this.app.pop(this);
    this.o.onEnd(res);
  }

  // ---- drawing

  private backdrop(fb: FB, frame: number): void {
    const z = this.b.zone, ch = this.app.save.ch;
    const back = (this.o.back ?? (z.floor ? 'sky,3,2 rock,3,2 floor,28,13' : 'sky,23,1 cloud,3,2 sky,23,1')).split(' ').map((e) => e.split(','));
    const mid = back[1], gr = back[2];
    const wallT = WALLS.has(back[0][0]) ? back[0] : mid;
    const sky = z.landing ? 'fall' : z.pull ? 'deep' : z.heap ? 'heap' : this.o.sky ?? (z.floor ? '' : 'drift');
    if (sky) drawSky(fb, sky, 700, 200, frame, ch);
    if (z.pull) drawLender(fb, 80, 34, 13, 17, 30);
    // Under a roof the far wall shows, dim, with gaps in it.
    if (!sky) {
      for (let i = 0; i < 20; i++) {
        if ((i * 37 + 11) % 7 >= 5) continue;
        fb.spr(tileSprite(wallT[0], +wallT[1], +wallT[2], i & 7, 0, 2), i * 8, 44, false, true, SHADE[0][0]);
        fb.spr(tileSprite(wallT[0], +wallT[1], +wallT[2], (i + 2) & 7, 0, 1), i * 8, 52, false, true, SHADE[0][0]);
      }
    }
    if (z.floor) {
      for (let i = 0; i < 20; i++) {
        fb.spr(tileSprite(gr[0], +gr[1], +gr[2], i & 7, 0), i * 8, 88);
        fb.spr(tileSprite(gr[0], +gr[1], +gr[2], (i + 3) & 7, 0), i * 8, 96, false, true, SHADE[0][1]);
      }
      fb.rect(0, 88, 160, 1, DOWN[+gr[1]]);
    } else {
      // In open air a few pieces of the place hang below.
      for (let i = 0; i < 20; i++) if ((i * 5 + 3) % 4 === 0) fb.spr(tileSprite(mid[0], +mid[1], +mid[2], i & 7, 0), i * 8, 94 + (((frame >> 5) + i) & 1), false, false, SHADE[0][1]);
    }
    // A scale on the left edge: a unit stands higher the less it weighs.
    for (let w = 0; w <= 12; w += 2) fb.rect(0, yOf(w) + 7, w % 4 === 0 ? 3 : 2, 1, 24);
  }

  draw(app: App, fb: FB): void {
    fb.clear(0);
    const b = this.b, frame = app.frame;
    this.backdrop(fb, frame);
    const quake = this.envT > 20 ? ((this.envT * 3) % 3) - 1 : 0;
    const tgtSet = new Set<number>();
    if (this.phase === 'target' && this.pend) {
      if (this.multi(this.pend.tg)) for (const i of this.cands) tgtSet.add(i);
      else tgtSet.add(this.cands[this.cur]);
      for (const i of this.pend.picked) tgtSet.add(i);
    }
    b.units.forEach((u, i) => {
      const v = this.vis[i];
      if (v.out === 1 && v.gone >= 20) return;
      if (v.out === 2 && v.gone >= 120) return;
      if (v.out === 1 && (v.gone >> 1) & 1) return;
      const sx = v.shake > 0 ? ((v.shake * 5) % 3) - 1 : 0;
      const hop = v.hop > 5 ? 10 - v.hop : v.hop;
      const x = v.x + sx + (u.side === 0 ? -hop : hop);
      // A unit with no weight bobs in the air.
      const bob = v.out === 0 && v.wt <= 0 && ((frame + i * 13) >> 4) & 1 ? 1 : 0;
      const y = v.y - (v.out === 2 ? v.gone : 0) + quake - bob;
      const person = isPerson(u.spr);
      const den = has(u, 'paid') ? 'd' : densityOf(v.wt);
      const fr = v.hop > 0 ? 1 + ((v.hop >> 2) & 1) : (frame + i * 41) % 210 < 7 ? 3 : 0;
      if (v.out === 0 && v.wt > 0 && !has(u, 'paid')) {
        // Weight casts a shadow on the ground line, wider for a heavier unit.
        const w = Math.min(10, 2 + Math.ceil(v.wt / 3));
        for (let i = 0; i < w; i++) for (let j = 0; j < (v.wt >= 12 ? 2 : 1); j++) fb.set(x + 4 - (w >> 1) + i, 88 + j, 0);
      }
      fb.fig(sprite(u.spr, den, person ? (u.side === 0 ? 2 : 3) : 0, fr), x, y, !person && u.side === 0);
    });
    // Bars, weights, and marks go over every sprite, so a neighbor never hides a number.
    b.units.forEach((u, i) => {
      const v = this.vis[i];
      if (v.out) return;
      bar(fb, v.x - 2, v.y + 10, 12, v.hp / u.max, u.side === 0 ? 12 : 4);
      fb.text(String(v.wt), v.x + 10, v.y + 1, v.wt > u.cap ? 4 : 8);
      // The two-line mark: this unit weighs what the one choosing weighs.
      if (b.zone.par && this.phase !== 'anim' && b.actor >= 0 && i !== b.actor && atPar(b, b.units[b.actor], u)) { fb.rect(v.x + 10, v.y + 9, 5, 1, 8); fb.rect(v.x + 10, v.y + 11, 5, 1, 8); }
      const marks = Object.keys(v.st).filter((k) => ST_MARK[k]);
      let mx = v.x - 1;
      if (v.wind && (frame >> 3) & 1) { fb.text('!', mx, v.y - 8, 6); mx += 4; }
      if (this.phase !== 'anim' && this.adrift(u) && (frame >> 3) & 1) { fb.text('\u25b4', mx, v.y - 8, 4); mx += 6; }
      for (const k of marks.slice(0, 2)) { fb.text(ST_MARK[k][0], mx, v.y - 8, ST_MARK[k][1]); mx += textW(ST_MARK[k][0]) + 2; }
      if (v.debt > 0) fb.text('-' + v.debt, mx, v.y - 8, 16);
      if (this.phase !== 'anim' && i === b.actor) fb.text('▾', v.x + 2, v.y - 15 + ((frame >> 4) & 1), 12);
      if (tgtSet.has(i) && (frame >> 2) & 1) fb.frame(v.x - 2, v.y - 2, 12, 12, 8);
    });
    // Ropes go over the sprites so a rope between neighbors still shows.
    this.vis.forEach((v, i) => {
      if (v.rope > i && v.out === 0 && this.vis[v.rope] && this.vis[v.rope].out === 0) {
        const w = this.vis[v.rope];
        // A rope hangs in a curve between the two ends.
        const ax = v.x + 4, ay = v.y + 7, bx = w.x + 4, by = w.y + 7;
        const n = Math.max(8, Math.abs(bx - ax) + Math.abs(by - ay));
        const sag = 5 + (Math.abs(bx - ax) >> 3);
        for (let k = 0; k <= n; k++) {
          const t = k / n;
          const px = Math.round(ax + (bx - ax) * t), py = Math.round(ay + (by - ay) * t + sag * 4 * t * (1 - t));
          fb.set(px, py, ((k + (frame >> 3)) & 3) < 2 ? 9 : 26);
        }
      }
    });
    for (const p of this.bits) {
      if (p.big) fb.rect(Math.round(p.x), Math.round(p.y), 2, 2, p.c); else fb.set(Math.round(p.x), Math.round(p.y), p.c);
    }
    this.vis.forEach((v) => {
      if (v.popT <= 0) return;
      const w = textW(v.pop);
      const px = Math.max(1, Math.min(159 - w, v.x + 4 - (w >> 1)));
      const py = v.y - 10 - ((34 - v.popT) >> 2);
      fb.rect(px - 1, py - 1, w + 2, 9, 0);
      fb.text(v.pop, px, py, v.popC);
    });
    // timeline
    fb.rect(0, 0, 160, 11, 0);
    fb.text('NEXT', 2, 2, 2);
    this.line.forEach((i, k) => {
      const x = 26 + k * 14;
      if (i < 0) { fb.text(b.zone.landing ? '▾' : '▴', x + 2, 2, 6); return; }
      const u = b.units[i];
      const person = isPerson(u.spr);
      fb.spr(sprite(u.spr, 'n', person ? 0 : 0), x, 1, false, true);
      fb.rect(x, 10, 8, 1, u.side === 0 ? 12 : 4);
    });
    if (this.envT > 0) { const w = textW(this.envName); fb.rect(80 - (w >> 1) - 3, 40, w + 6, 11, 0); fb.frame(80 - (w >> 1) - 3, 40, w + 6, 11, 6); fb.text(this.envName, 80 - (w >> 1), 42, 6); }
    this.drawPanel(fb, frame);
  }

  /** True when the unit is weightless and nothing holds it, so it will drift out of the fight. */
  private adrift(u: Unit): boolean {
    return u.out === 0 && floating(this.b, u) && !has(u, 'paid') && !has(u, 'driftborn') && !held(this.b, u);
  }

  private info(fb: FB, u: Unit, x: number, y: number): void {
    const v = this.vis[u.i];
    fb.text(u.name, x, y, u.side === 0 ? 12 : 4);
    fb.text('♥' + v.hp + '/' + u.max, x, y + 9, 1);
    fb.text('¤' + v.wt + ((u.side === 0 || this.b.zone.heap) && u.cap < 99 ? '/' + u.cap : ''), x, y + 18, v.wt > u.cap ? 4 : 8);
    const sts = Object.keys(v.st).filter((k) => ST_NAME[k]).map((k) => ST_NAME[k]);
    if (v.debt > 0) sts.push('owes ' + v.debt);
    if (this.b.zone.heap && u.out === 0 && v.wt > u.cap && !u.boss) sts.push(lineHolds(this.b, u) ? 'held by the line' : 'sinking');
    if (this.adrift(u)) sts.push('adrift, ' + Math.max(0, 2 - u.zero) + (u.zero === 1 ? ' turn' : ' turns'));
    else if (floating(this.b, u) && !has(u, 'paid')) sts.push('floating');
    if (u.rope >= 0) sts.push('roped');
    if (sts.length) fb.text(sts.slice(0, 2).join(', '), x, y + 27, 2);
  }

  private drawPanel(fb: FB, frame: number): void {
    const b = this.b;
    const Y = 104;
    if (this.phase === 'tips') {
      panel(fb, 0, Y, 160, 56, 8);
      (this.tipPages[0] ?? []).slice(0, 5).forEach((l, i) => fb.text(l, 6, Y + 6 + i * 9, 1));
      if ((frame >> 4) & 1) fb.text('▾', 150, 151, 8);
      return;
    }
    if (this.phase === 'anim') {
      panel(fb, 0, Y, 160, 56, 3);
      this.log.slice(-5).forEach((l, i, a) => fb.text(l, 6, Y + 6 + i * 9, i === a.length - 1 ? 1 : 2));
      return;
    }
    if (this.phase === 'offer' && b.offer) {
      // Terms cover the middle of the screen: the boss's words, two answers, and what the chosen answer does.
      const o = OFFERS[b.offer.id];
      const note = wrap(this.offerSel === 0 ? o.yesNote : o.noNote, 148);
      const said: string[] = [];
      for (const l of o.lines) for (const w of wrap(l, 136)) said.push(w);
      const top = 22;
      panel(fb, 4, top, 152, 14 + said.length * 9 + 4, 8);
      fb.rect(8, top - 3, textW(o.title) + 6, 7, 0);
      fb.text(o.title, 11, top - 3, 8);
      said.forEach((l, i) => fb.text(l, 11, top + 8 + i * 9, 1));
      panel(fb, 0, Y, 160, 56, 8);
      [o.yesLabel, o.noLabel].forEach((l, i) => {
        if (i === this.offerSel) fb.text('▸', 6, Y + 6 + i * 10, 8);
        fb.text(l, 13, Y + 6 + i * 10, i === this.offerSel ? 8 : 1);
      });
      note.slice(0, 3).forEach((l, i) => fb.text(l, 6, Y + 28 + i * 9, 2));
      return;
    }
    if (this.phase === 'won') {
      panel(fb, 0, Y, 160, 56, 10);
      this.result.slice(0, 4).forEach((l, i) => fb.text(l, 6, Y + 6 + i * 10, i === 0 ? 10 : 1));
      if ((frame >> 4) & 1) fb.text('▾', 150, 151, 10);
      return;
    }
    if (this.phase === 'lost') {
      panel(fb, 0, Y, 160, 56, 4);
      fb.text('Everyone is down.', 6, Y + 6, 4);
      ['Try again', 'To the title'].forEach((o, i) => {
        if (i === this.resultSel) fb.text('▸', 6, Y + 22 + i * 10, 8);
        fb.text(o, 13, Y + 22 + i * 10, i === this.resultSel ? 8 : 1);
      });
      return;
    }
    const u = b.units[b.actor];
    titled(fb, 0, Y - 3, 72, 59, u.name, 12, 12);
    panel(fb, 73, Y, 87, 56, 3);
    if (this.phase === 'cmd' || this.phase === 'target') {
      list(fb, 3, Y + 9, 66, 5, this.rows.map((r) => r.row), this.cmd, this.phase === 'cmd');
    } else if (this.phase === 'items') {
      const ids = this.itemIds();
      list(fb, 3, Y + 9, 66, 5, ids.map((id) => ({ label: ITEMS[id].name, right: 'x' + b.inv[id] })), this.itemSt, true);
    }
    if (this.phase === 'target' && this.pend) {
      const p = this.pend;
      if (this.multi(p.tg)) {
        fb.text(p.tg === 'enemies' ? 'All enemies' : p.tg === 'allies' ? 'All allies' : 'Everyone', 77, Y + 5, 8);
        fb.text('A: confirm', 77, Y + 41, 2);
      } else {
        const t = b.units[this.cands[this.cur]];
        if (t) this.info(fb, t, 77, Y + 4);
        const pv = this.preview();
        if ((p.tg === 'pair' || p.tg === 'pair2') && !pv.length) fb.text(p.picked.length ? 'Pick the second' : 'Pick the first', 77, Y + 45, 8);
        else if (pv.length) fb.text(pv[pv.length > 1 ? (frame >> 6) % pv.length : 0], 77, Y + 45, 8);
      }
      return;
    }
    let desc = '';
    let tag = '';
    const r0dim = this.phase !== 'items' && !!this.rows[this.cmd.sel]?.row.dim;
    if (this.phase === 'items') {
      const ids = this.itemIds();
      desc = ids.length ? ITEMS[ids[this.itemSt.sel]].desc : 'Nothing to use.';
    } else {
      const r = this.rows[this.cmd.sel];
      if (r.s) {
        desc = r.s.desc;
        const k = r.s.id === 'strike' ? u.strike : r.s.kind;
        tag = (k === 'heavy' ? 'Heavy' : k === 'light' ? 'Light' : '') + ((r.s.sp ?? 1) < 0.85 ? (k && k !== 'plain' ? ', quick' : 'Quick') : (r.s.sp ?? 1) > 1.15 ? (k && k !== 'plain' ? ', slow' : 'Slow') : '');
        if (r.row.dim) tag = u.st.seal ? 'Sealed' : u.used[r.s.id] ? 'Not ready' : 'Needs weight';
      } else if (r.a.item) desc = 'Use something from the pack.';
      else desc = 'Try to get away.';
    }
    wrap(desc, 79).slice(0, tag ? 4 : 5).forEach((l, i) => fb.text(l, 77, Y + 4 + i * 9, 1));
    if (tag) fb.text(tag, 77, Y + 45, r0dim ? 4 : 8);
    void ENEMIES;
  }
}
