// Plays the real game without a browser: the same scenes and input code, driven by key presses.
// Fights are decided by a scripted player from the balance simulator.
import { App } from '../src/app.ts';
import type { Key } from '../src/core/input.ts';
import { memoryPlatform } from '../src/core/platform.ts';
import { W, H } from '../src/core/fb.ts';
import '../src/game/data/index.ts';
import { newSave } from '../src/game/party.ts';
import { Field } from '../src/game/world/field.ts';
import { BattleScene } from '../src/game/ui/battle.ts';
import { CardScene } from '../src/game/ui/card.ts';
import { MenuScene } from '../src/game/ui/menu.ts';
import { ShopScene } from '../src/game/ui/shop.ts';
import { TitleScene } from '../src/game/ui/title.ts';
import { SoundingScene } from '../src/game/ui/sounding.ts';
import { pilot } from '../src/game/sounding.ts';
import type { Policy } from '../sim/policy.ts';
import { competent } from '../sim/policy.ts';
import { writePng } from './png.ts';

const DX = [0, 0, -1, 1];
const DY = [1, -1, 0, 0];
const KEYS: Key[] = ['down', 'up', 'left', 'right'];

/* eslint-disable @typescript-eslint/no-explicit-any */
type Any = any;

export class Driver {
  plat = memoryPlatform();
  app: App;
  policy: Policy = competent;
  /** Answer by choice key: the option number to pick. Unlisted choices take the first option. */
  choices: Record<string, number> = {};
  shotDir: string;
  log: string[] = [];
  fights = 0;
  losses = 0;
  lastFight = '';
  lostIn: Record<string, number> = {};
  frames = 0;
  /** When set, the fight screen is driven by key presses through its menus instead of direct orders. */
  menuFights = false;
  onFightEnd: ((enc: string, won: boolean, rounds: number, minHp: number) => void) | null = null;
  /** Names for screenshots to take at the next times a fight waits for an order. */
  battleShots: string[] = [];
  /** Name for one screenshot of the target cursor, taken the next time a fight is driven through its menus. */
  targetShot: string | null = null;
  /** Screenshots to take when a fight's message box shows a line with the given text: [text, name]. */
  logShots: [string, string][] = [];
  /** Screenshots of the target cursor by skill id, taken when a fight is driven through its menus. */
  targetShots: Record<string, string> = {};
  /** Screenshots of a choice box by its key. */
  choiceShots: Record<string, string> = {};
  /** When set, every full-screen card is saved as a screenshot with this prefix. */
  cardShots: string | null = null;
  private cardSeen = new Set<object>();
  private cardN = 0;
  private fightMin = 1;
  private fightActs = 0;

  constructor(shotDir = 'shots') {
    this.shotDir = shotDir;
    this.app = new App(this.plat);
    this.app.slot = 9;
    this.app.onTitle = () => { this.app.stack.length = 0; this.app.push(new TitleScene(this.app)); };
  }

  /** Starts a new game in the test file and plays the opening scene. */
  newGame(): void {
    const app = this.app;
    app.save = newSave();
    app.stack.length = 0;
    const f = new Field(app);
    app.push(f);
    f.run('intro');
  }

  get field(): Field | null { const t = this.app.stack[0]; return t instanceof Field ? t : null; }
  get f(): Any { return this.field as Any; }

  step(n = 1): void { for (let i = 0; i < n; i++) { this.app.tick(); this.frames++; } }
  tap(k: Key): void { this.app.input.press(k); this.step(1); this.app.input.release(k); this.step(1); }
  shot(name: string): void { this.app.draw(); writePng(this.shotDir + '/' + name + '.png', this.app.fb.px, W, H, 3); }
  say(s: string): void { this.log.push(s); }

  idle(): boolean {
    const f = this.field;
    if (!f || this.app.top !== f) return false;
    const a = f as Any;
    return !f.busy && !a.fade && !f.me.ox && !f.me.oy && !f.me.path.length && !a.wantSave;
  }

  private battle(bs: BattleScene): void {
    const b = bs.b;
    const inp = this.app.input;
    const track = (): void => {
      let hp = 0, max = 0;
      for (const u of b.units) if (u.side === 0) { max += u.max; if (u.out === 0) hp += Math.max(0, u.hp); }
      if (max && hp / max < this.fightMin) this.fightMin = hp / max;
    };
    switch (bs.phase) {
      case 'tips': this.tap('a'); break;
      case 'offer': {
        const yes = this.policy.offer ? this.policy.offer(b) : true;
        this.say('terms ' + (b.offer?.id ?? '') + ': ' + (yes ? 'signed' : 'refused'));
        if ((bs.offerSel === 0) !== yes) this.tap('down');
        this.tap('a');
        break;
      }
      case 'anim': {
        inp.press('b');
        this.step(1);
        if (this.logShots.length) {
          const log: string[] = (bs as Any).log;
          const k = this.logShots.findIndex(([text]) => log.some((l) => l.includes(text)));
          if (k >= 0) this.shot(this.logShots.splice(k, 1)[0][1]);
        }
        break;
      }
      case 'cmd': {
        inp.release('b');
        track();
        if (this.battleShots.length) { this.step(1); this.shot(this.battleShots.shift() as string); }
        const u = b.units[b.actor];
        const act = this.policy(b, u);
        this.fightActs++;
        if (this.menuFights) this.viaMenu(bs, act);
        else (bs as Any).finish(act);
        break;
      }
      case 'won': {
        inp.release('b');
        if (this.lastFight !== b.id + ':' + this.fights) {
          this.fights++;
          this.lastFight = b.id + ':' + this.fights;
          track();
          const n = b.units.filter((u) => u.side === 0).length;
          this.onFightEnd?.(b.id, true, this.fightActs / Math.max(1, n), this.fightMin);
          this.fightMin = 1; this.fightActs = 0;
        }
        this.tap('a');
        break;
      }
      case 'lost': {
        inp.release('b');
        this.losses++;
        this.lostIn[b.id] = (this.lostIn[b.id] ?? 0) + 1;
        this.onFightEnd?.(b.id, false, 0, 0);
        this.fightMin = 1; this.fightActs = 0;
        if (this.lostIn[b.id] > 6) throw new Error('lost ' + b.id + ' seven times');
        this.tap('a');
        break;
      }
      default: this.step(1);
    }
  }

  /** Enters an order through the command list and the target cursor, the way a player does. */
  private viaMenu(bs: BattleScene, act: { s?: string; item?: string; t: number[] }): void {
    const s = bs as Any;
    const pressTo = (get: () => number, want: number, key: Key, n: number): void => {
      for (let i = 0; i < n + 2 && get() !== want; i++) this.tap(key);
    };
    if (act.item) {
      const row = s.rows.findIndex((r: Any) => r.a.item);
      pressTo(() => s.cmd.sel, row, 'down', s.rows.length);
      this.tap('a');
      const ids: string[] = s.itemIds();
      pressTo(() => s.itemSt.sel, ids.indexOf(act.item), 'down', ids.length);
      this.tap('a');
    } else {
      const row = s.rows.findIndex((r: Any) => r.a.s === act.s);
      if (row < 0) { s.finish(act); return; }
      pressTo(() => s.cmd.sel, row, 'down', s.rows.length);
      this.tap('a');
    }
    if (bs.phase === 'target' && this.targetShot) { this.step(1); this.shot(this.targetShot); this.targetShot = null; }
    if (bs.phase === 'target' && act.s && this.targetShots[act.s]) {
      const first = act.t[0];
      if (first !== undefined && !s.multi(s.pend.tg)) pressTo(() => s.cands[s.cur], first, 'right', s.cands.length);
      this.step(1);
      this.shot(this.targetShots[act.s]);
      delete this.targetShots[act.s];
    }
    for (const t of act.t) {
      if (bs.phase !== 'target') break;
      if (s.multi(s.pend.tg)) { this.tap('a'); break; }
      pressTo(() => s.cands[s.cur], t, 'right', s.cands.length);
      this.tap('a');
    }
    if ((bs.phase as string) === 'target' || bs.phase === 'cmd' || bs.phase === 'items') { s.pend = null; s.finish(act); }
  }

  /** Runs the game until the player can walk, answering text, choices, cards, shops, and fights on the way. */
  settle(max = 200000): string {
    const app = this.app;
    for (let i = 0; i < max; i++) {
      const top = app.top;
      if (top instanceof BattleScene) { this.battle(top); continue; }
      app.input.release('b');
      if (top instanceof CardScene) {
        if (this.cardShots && !this.cardSeen.has(top)) { this.cardSeen.add(top); this.step(70); this.shot(this.cardShots + '-' + ++this.cardN); }
        this.tap('a'); this.step(3);
        continue;
      }
      if (top instanceof SoundingScene) { this.sound(top); continue; }
      if (top instanceof ShopScene || top instanceof MenuScene) { this.tap('b'); continue; }
      if (top instanceof TitleScene) return 'title';
      const f = this.field;
      if (!f) return 'none';
      if (f.choice) {
        if (this.choiceShots[f.choice.key]) { this.step(1); this.shot(this.choiceShots[f.choice.key]); delete this.choiceShots[f.choice.key]; }
        const want = this.choices[f.choice.key] ?? 0;
        for (let k = 0; k < 6 && f.choice && f.choice.sel !== want; k++) this.tap('down');
        this.tap('a');
        continue;
      }
      if (f.box) { this.tap('a'); continue; }
      if (this.idle()) return 'idle';
      this.step(1);
    }
    throw new Error('the game did not settle: ' + this.where());
  }

  /** How deep the scripted player may take the plumb: 3 goes to the bottom, 1 hauls up after the first mark. */
  soundTo = 3;

  /** Plays a sounding run with the scripted player, by holding the same keys a player would. */
  sound(sc: SoundingScene): void {
    const inp = this.app.input;
    const set = (k: Key, on: boolean): void => { if (on) inp.press(k); else inp.release(k); };
    for (let n = 0; n < 40000 && this.app.top === sc; n++) {
      const s = sc.s;
      if (s.done) { for (const k of ['a', 'up', 'left', 'right'] as Key[]) inp.release(k); this.step(2); this.tap('a'); continue; }
      if (s.mark >= this.soundTo) { for (const k of ['a', 'up', 'left', 'right'] as Key[]) inp.release(k); this.tap('b'); continue; }
      const i = pilot(s);
      set('a', i.pay); set('up', i.reel); set('left', i.left); set('right', i.right);
      this.step(1);
    }
    this.say('sounded ' + sc.s.shaft.id + ' to mark ' + sc.s.mark);
  }

  where(): string {
    const f = this.f;
    const top = this.app.top;
    if (!f) return 'no field';
    return `${f.m.def.id} (${f.me.x},${f.me.y}) top=${top?.constructor.name} scene=${f.frames.map((x: Any) => x.id + '@' + x.ip).join('>')} box=${f.box ? f.box.pages[f.box.page].join(' ') : ''}`;
  }

  private pass(x: number, y: number, goal: boolean): boolean {
    const f = this.f;
    const m = f.m;
    if (x < 0 || y < 0 || x >= m.w || y >= m.h) return false;
    if (f.solidAt(x, y)) return false;
    const t = f.tile(x, y);
    const cw = f.carryWt();
    if (t.kind === 'thin' && cw > t.n) return false;
    if (t.kind === 'wind' && cw < t.n && !goal) return false;
    if (f.props.some((p: Any) => p.x === x && p.y === y)) return false;
    if (f.actors.some((a: Any) => a !== f.me && !a.hidden && a.solid && a.x === x && a.y === y)) return false;
    if (!goal) {
      for (const ch of Object.keys(m.def.exits ?? {})) if ((m.pts[ch] ?? []).some((p: Any) => p.x === x && p.y === y)) return false;
    }
    return true;
  }

  private path(tx: number, ty: number): number[] | null {
    const f = this.f;
    const m = f.m;
    const start = f.me.y * m.w + f.me.x, goal = ty * m.w + tx;
    if (start === goal) return [];
    const prev = new Int32Array(m.w * m.h).fill(-1);
    const dir = new Int8Array(m.w * m.h);
    prev[start] = start;
    const q = [start];
    for (let h = 0; h < q.length; h++) {
      const k = q[h];
      if (k === goal) break;
      const x = k % m.w, y = (k - x) / m.w;
      for (let d = 0; d < 4; d++) {
        const nx = x + DX[d], ny = y + DY[d];
        const nk = ny * m.w + nx;
        if (nx < 0 || ny < 0 || nx >= m.w || ny >= m.h || prev[nk] >= 0) continue;
        if (!this.pass(nx, ny, nk === goal)) continue;
        prev[nk] = k; dir[nk] = d;
        q.push(nk);
      }
    }
    if (prev[goal] < 0) return null;
    const out: number[] = [];
    for (let k = goal; k !== start; k = prev[k]) out.unshift(dir[k]);
    return out;
  }

  /** Walks the player to a tile. Scenes and fights on the way are played, then the walk resumes. */
  to(tx: number, ty: number): void {
    for (let tries = 0; tries < 400; tries++) {
      this.settle();
      const f = this.f;
      if (!f) return;
      const map = f.m.def.id;
      if (f.me.x === tx && f.me.y === ty) return;
      const p = this.path(tx, ty);
      if (!p) throw new Error(`no way to (${tx},${ty}) from ${this.where()}`);
      for (const d of p) {
        const bx = f.me.x, by = f.me.y;
        this.app.input.press(KEYS[d]);
        for (let i = 0; i < 12 && !(f.me.ox || f.me.oy) && f.me.x === bx && f.me.y === by && this.app.top === f && !f.busy; i++) this.step(1);
        this.app.input.release(KEYS[d]);
        for (let i = 0; i < 40 && (f.me.ox || f.me.oy); i++) this.step(1);
        this.step(1);
        if (!this.idle() || this.f !== f || f.m.def.id !== map) break;
        if (f.me.x === bx && f.me.y === by) break;
        if (f.me.x !== bx + DX[d] || f.me.y !== by + DY[d]) break;
      }
      this.settle();
      if (!this.f || this.f.m.def.id !== map) return;
    }
    throw new Error(`could not reach (${tx},${ty}): ${this.where()}`);
  }

  pt(name: string): { x: number; y: number } {
    const f = this.f;
    const ch = f.m.def.names?.[name] ?? name;
    const p = f.m.pts[ch]?.[0];
    if (p) return p;
    const a = f.actors.find((x: Any) => x.id === name && !x.hidden);
    if (a) return { x: a.x, y: a.y };
    throw new Error('no point or person ' + name + ' in ' + f.m.def.id);
  }

  toPt(name: string): void { const p = this.pt(name); this.to(p.x, p.y); }

  /** Stands next to a tile, faces it, and presses the action key. */
  useAt(tx: number, ty: number): void {
    this.settle();
    let best: number[] | null = null, bd = -1;
    for (let d = 0; d < 4; d++) {
      const sx = tx - DX[d], sy = ty - DY[d];
      const f = this.f;
      if (!(f.me.x === sx && f.me.y === sy) && !this.pass(sx, sy, true)) continue;
      const p = f.me.x === sx && f.me.y === sy ? [] : this.path(sx, sy);
      if (p && (!best || p.length < best.length)) { best = p; bd = d; }
    }
    if (!best) {
      // Across a counter: stand two tiles away.
      for (let d = 0; d < 4; d++) {
        const sx = tx - DX[d] * 2, sy = ty - DY[d] * 2;
        const p = this.path(sx, sy);
        if (p && (!best || p.length < best.length)) { best = p; bd = d; }
      }
      if (!best) throw new Error(`cannot stand by (${tx},${ty}): ${this.where()}`);
      this.to(tx - DX[bd] * 2, ty - DY[bd] * 2);
    } else this.to(tx - DX[bd], ty - DY[bd]);
    const f = this.f;
    if (f.me.dir !== bd) {
      // Turning toward a solid thing does not move the player.
      this.app.input.press(KEYS[bd]); this.step(2); this.app.input.release(KEYS[bd]); this.step(2);
      for (let i = 0; i < 40 && (f.me.ox || f.me.oy); i++) this.step(1);
    }
    this.settle();
    this.tap('a');
    this.settle();
  }

  use(name: string): void { const p = this.pt(name); this.useAt(p.x, p.y); }

  /** Chooses the test file on the title screen, the way the action key does. A finished file opens volume two. */
  openFile(): void {
    const t = this.app.top;
    if (!(t instanceof TitleScene)) throw new Error('not at the title screen');
    (t as Any).start(this.app, 9, false);
  }

  /** Sets the stone carried last down on a free tile beside the player. */
  putDown(): void {
    this.settle();
    const f = this.f;
    const n = f.carry.length;
    const def = f.m.def;
    const named = (set: Record<string, string> | undefined, x: number, y: number): boolean =>
      Object.keys(set ?? {}).some((ch) => (f.m.pts[ch] ?? []).some((q: Any) => q.x === x && q.y === y));
    const free = (x: number, y: number): boolean => {
      if (!this.pass(x, y, false)) return false;
      const kind = f.tile(x, y).kind;
      return !(kind === 'thin' || kind === 'wind' || kind === 'loan' || kind === 'pile' || named(def.use, x, y) || named(def.triggers, x, y));
    };
    const sides = (x: number, y: number): number => [0, 1, 2, 3].filter((d) => free(x + DX[d], y + DY[d])).length;
    // A stone set down on the last open side would wall the player in, so move to open ground first.
    if (sides(f.me.x, f.me.y) < 2) {
      const seen = new Set<number>([f.me.y * f.m.w + f.me.x]);
      const q: [number, number][] = [[f.me.x, f.me.y]];
      let spot: [number, number] | null = null;
      for (let h = 0; h < q.length && !spot; h++) {
        for (let d = 0; d < 4; d++) {
          const x = q[h][0] + DX[d], y = q[h][1] + DY[d];
          if (seen.has(y * f.m.w + x) || !free(x, y)) continue;
          seen.add(y * f.m.w + x);
          q.push([x, y]);
          if (sides(x, y) >= 3) { spot = [x, y]; break; }
        }
      }
      if (spot) this.to(spot[0], spot[1]);
    }
    for (let k = 0; k < 4; k++) {
      const dir = (f.me.dir + k) % 4;
      const x = f.me.x + DX[dir], y = f.me.y + DY[dir];
      if (!free(x, y)) continue;
      this.face(dir);
      this.tap('a');
      this.settle();
      if (f.carry.length < n) return;
    }
    throw new Error('nowhere to put a stone down: ' + this.where());
  }

  /** Turns the player in place: 0 down, 1 up, 2 left, 3 right. */
  face(dir: number): void {
    const f = this.f;
    if (f.me.dir === dir) return;
    this.app.input.press(KEYS[dir]); this.step(2); this.app.input.release(KEYS[dir]); this.step(2);
    for (let i = 0; i < 40 && (f.me.ox || f.me.oy); i++) this.step(1);
  }

  /** Replays an answer from tools/solve.ts: "m" and a direction is a step, "i" and a direction is the action key. */
  play(moves: string[]): void {
    for (const m of moves) {
      if (m[0] === 'm') this.go(+m[1]);
      else { this.settle(); this.face(+m[1]); this.tap('a'); this.settle(); }
    }
  }

  /** Holds the step-back key long enough to start a puzzle room again. */
  restart(): void { this.settle(); this.app.input.press('c'); this.step(44); this.app.input.release('c'); this.step(4); this.settle(); }

  /** Steps one tile in a direction without path finding: 0 down, 1 up, 2 left, 3 right. */
  go(d: number, n = 1): void {
    for (let i = 0; i < n; i++) {
      this.settle();
      const f = this.f;
      const bx = f.me.x, by = f.me.y;
      this.app.input.press(KEYS[d]);
      for (let k = 0; k < 12 && !(f.me.ox || f.me.oy) && f.me.x === bx && f.me.y === by && this.app.top === f && !f.busy; k++) this.step(1);
      this.app.input.release(KEYS[d]);
      for (let k = 0; k < 200 && (f.me.ox || f.me.oy); k++) this.step(1);
      this.step(1);
    }
    this.settle();
  }

  flag(k: string): number { return this.app.save.flags[k] ?? 0; }
}

void H;
