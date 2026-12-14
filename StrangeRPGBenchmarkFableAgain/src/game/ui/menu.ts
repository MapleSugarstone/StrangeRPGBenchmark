import type { App, Scene } from '../../app.ts';
import type { FB } from '../../core/fb.ts';
import { wrap } from '../../core/font.ts';
import { densityOf, sprite } from '../../gfx/sprites.ts';
import { CHARS, ENEMIES, GEAR, ITEMS, KEEPSAKES, SKILLS, xpNeed, MAX_LV } from '../data/index.ts';
import { stats, tiedKnots } from '../party.ts';
import { KNOTS, knotSlots } from '../data/knots.ts';
import { SHAFTS } from '../sounding.ts';
import { ERRANDS, type Errand } from '../data/errands.ts';
import { cond } from '../world/script.ts';
import type { GearDef } from '../types.ts';
import { bar, fit, list, listMove, panel, textR, titled, type ListState, type Row } from '../../ui.ts';

type Page = 'main' | 'party' | 'gearWho' | 'gearSlot' | 'gearPick' | 'items' | 'itemWho' | 'keep' | 'ledger' | 'skillsWho' | 'skills' | 'rules' | 'page' | 'line' | 'errands';

const MAIN = ['Party', 'Gear', 'Line', 'Skills', 'Items', 'Keepsake', 'Errands', 'Ledger', 'Rules', 'Your page'];
const NUMBER = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

/** The rules a player has met so far, by the chapter that teaches them. */
const RULES: [number, string, string][] = [
  [1, 'Turns', 'The row at the top of a fight shows who acts next. Lighter units act sooner. A quick move brings the next turn sooner still.'],
  [1, 'Weight', 'Heavy moves hit harder the more you weigh. Light moves hit harder the less you weigh. A heavier unit is harder to hurt. Tare can move weight between units.'],
  [1, 'Limits', 'A unit that holds more than its limit is pinned. It loses a turn and drops the extra.'],
  [1, 'Brace', 'Brace halves damage until your next turn. Enemies cannot move the weight of a braced unit. Brace when an enemy winds up a move.'],
  [2, 'Ropes', 'A hit on a roped unit hurts the other end for half. A unit has one rope. Rope two enemies and hit either. Cut a rope an enemy ties to you.'],
  [3, 'Floating', 'Where there is no floor, a unit at 0 weight floats. It cannot use heavy moves. An enemy that stays at 0 for two turns drifts out of the fight.'],
  [1, 'Knots', 'People tie knots on your line. A tied knot changes one rule of every fight. The line holds a few at a time. Change them under Line.'],
  [3, 'One line', 'Your party is on one line. Nobody drifts off while one of you still has weight. With all of you at 0, you drift off one by one.'],
  [4, 'Debt', 'Borrowed weight comes due after a few turns. The debtor pays in weight, and any part it cannot pay hurts. A debt can be cleared or moved to someone else.'],
  [5, 'Pull', 'Inside the Lender, a hit aimed at one side lands on the heaviest unit of that side. Moves that hit everyone are not pulled.'],
  [2, 'Terms', 'A boss may stop the fight once to offer terms. Each answer changes the rest of the fight, and the screen says how before you choose.'],
  [7, 'Burden', 'On the far side nothing floats and nothing is pinned. A unit that holds more than its limit sinks. If it starts a third turn that way, it is buried and out of the fight.'],
  [7, 'Held up', 'With two of you on one line, the line holds a sinking member up for as long as another member weighs 3 or less.'],
  [8, 'Par', 'Two units of the same weight are at par. A hit between them is doubled and ignores guard, both ways. The two-line mark shows who is at par with the one choosing.'],
  [6, 'Landing', 'In a fall, every unit is hurt by its own weight at each landing. The row at the top shows when the next one comes. Brace halves it.'],
];
const SLOTS = ['load', 'rig', 'charm'] as const;
const SLOT_NAME = { load: 'Load', rig: 'Rig', charm: 'Charm' };
const last = { main: 0 };

export function gearLine(g: GearDef): string {
  const p: string[] = [];
  if (g.kind) p.push(g.kind[0].toUpperCase() + g.kind.slice(1));
  if (g.pow) p.push('Pow+' + g.pow);
  if (g.grd) p.push('Grd+' + g.grd);
  if (g.hp) p.push('HP+' + g.hp);
  if (g.wt) p.push('¤' + (g.wt > 0 ? '+' : '') + g.wt);
  if (g.cap) p.push('Cap+' + g.cap);
  return p.join(' ');
}

/** The pause menu: party order, gear, skills, items, keepsake, the ledger of things met, and the player's own page. */
export class MenuScene implements Scene {
  opaque = true;
  private page: Page = 'main';
  private st: Record<string, ListState> = {};
  private who = '';
  private slot: (typeof SLOTS)[number] = 'load';
  private item = '';

  private app: App;
  private onClose: () => void;

  constructor(app: App, onClose: () => void) {
    this.app = app; this.onClose = onClose;
    this.s('main').sel = last.main;
  }

  private s(k: string): ListState { return (this.st[k] ??= { sel: 0, top: 0 }); }
  private get save() { return this.app.save; }

  private owned(slot: string): string[] {
    const s = this.save;
    return Object.keys(s.gear).filter((id) => s.gear[id] > 0 && GEAR[id]?.slot === slot);
  }

  private errands(): Errand[] { return ERRANDS.filter((e) => cond(this.save, e.start) || cond(this.save, e.done)); }

  private seen(): string[] { return Object.keys(ENEMIES).filter((id) => this.save.seen[id]); }

  private back(to: Page): void { this.page = to; this.app.sfx('back'); }

  update(app: App): void {
    const inp = app.input, s = this.save;
    const A = inp.pressed('a'), B = inp.pressed('b');
    const mv = (k: string, n: number, rows: number): void => { if (listMove(this.s(k), inp, n, rows)) app.sfx('move'); };
    switch (this.page) {
      case 'main':
        mv('main', MAIN.length, 10);
        if (B) { last.main = this.s('main').sel; app.sfx('back'); app.pop(this); this.onClose(); return; }
        if (A) {
          app.sfx('ok');
          this.page = (['party', 'gearWho', 'line', 'skillsWho', 'items', 'keep', 'errands', 'ledger', 'rules', 'page'] as Page[])[this.s('main').sel];
        }
        break;
      case 'party': {
        mv('party', s.roster.length, 7);
        if (B) return this.back('main');
        if (A) {
          const id = s.roster[this.s('party').sel];
          if (id === 'tare' || id === 'killick') { app.sfx('bump'); break; }
          const fixed = s.active.filter((x) => x === 'tare' || x === 'killick');
          const rest = s.active.filter((x) => x !== 'tare' && x !== 'killick');
          if (rest.includes(id)) rest.splice(rest.indexOf(id), 1);
          else { if (rest.length >= 2) rest.shift(); rest.push(id); }
          s.active = [fixed[0], ...rest, ...fixed.slice(1)];
          app.sfx('ok');
        }
        break;
      }
      case 'gearWho': case 'skillsWho': case 'itemWho': {
        mv('who', s.roster.length, 7);
        if (B) return this.back(this.page === 'itemWho' ? 'items' : 'main');
        if (A) {
          this.who = s.roster[this.s('who').sel];
          app.sfx('ok');
          if (this.page === 'gearWho') this.page = 'gearSlot';
          else if (this.page === 'skillsWho') { this.page = 'skills'; this.st.skills = { sel: 0, top: 0 }; }
          else {
            const it = ITEMS[this.item];
            const m = s.party[this.who];
            const max = stats(s, this.who).max;
            const f = it.fx[0];
            if (f.t === 'heal' && (s.inv[this.item] ?? 0) > 0) {
              const targets = it.tg === 'allies' ? s.roster : [this.who];
              if (targets.every((id) => s.party[id].hp >= stats(s, id).max)) { app.sfx('bump'); break; }
              for (const id of targets) { const mx = stats(s, id).max; s.party[id].hp = Math.min(mx, s.party[id].hp + Math.round(mx * f.pct)); }
              s.inv[this.item]--;
              app.sfx('heal');
              if (!s.inv[this.item]) this.page = 'items';
            }
            void m; void max;
          }
        }
        break;
      }
      case 'gearSlot': {
        mv('slot', 3, 3);
        if (B) return this.back('gearWho');
        if (A) {
          this.slot = SLOTS[this.s('slot').sel];
          if (CHARS[this.who].no?.includes(this.slot)) { app.sfx('bump'); break; }
          this.st.pick = { sel: 0, top: 0 };
          this.page = 'gearPick';
          app.sfx('ok');
        }
        break;
      }
      case 'gearPick': {
        const opts = ['', ...this.owned(this.slot)];
        mv('pick', opts.length, 6);
        if (B) return this.back('gearSlot');
        if (A) {
          const m = s.party[this.who];
          const old = m[this.slot];
          const id = opts[this.s('pick').sel];
          if (old) s.gear[old] = (s.gear[old] ?? 0) + 1;
          m[this.slot] = id || null;
          if (id) s.gear[id]--;
          m.hp = Math.min(m.hp, stats(s, this.who).max);
          app.sfx('equip');
          this.page = 'gearSlot';
        }
        break;
      }
      case 'items': {
        const ids = Object.keys(s.inv).filter((k) => s.inv[k] > 0 && ITEMS[k]);
        mv('items', ids.length, 9);
        if (B) return this.back('main');
        if (A && ids.length) {
          this.item = ids[this.s('items').sel];
          if (!ITEMS[this.item].field) { app.sfx('bump'); break; }
          app.sfx('ok');
          this.page = 'itemWho';
        }
        break;
      }
      case 'keep': {
        mv('keep', s.keepsakes.length, 6);
        if (B) return this.back('main');
        if (A && s.keepsakes.length) { s.keepsake = s.keepsakes[this.s('keep').sel]; app.sfx('equip'); }
        break;
      }
      case 'line': {
        mv('line', s.knots.length, 7);
        if (B) return this.back('main');
        if (A && s.knots.length) {
          const id = s.knots[this.s('line').sel];
          const on = tiedKnots(s);
          if (on.includes(id)) { s.tied = on.filter((k) => k !== id); app.sfx('equip'); }
          else if (on.length < knotSlots(s.ch)) { s.tied = [...on, id]; app.sfx('equip'); }
          else app.sfx('bump');
        }
        break;
      }
      case 'errands': mv('errands', this.errands().length, 6); if (B) return this.back('main'); break;
      case 'ledger': mv('ledger', this.seen().length, 9); if (B) return this.back('main'); break;
      case 'skills': mv('skills', stats(s, this.who).skills.length + 1, 7); if (B) return this.back('skillsWho'); break;
      case 'rules': mv('rules', RULES.filter((r) => r[0] <= s.ch).length, 10); if (B) return this.back('main'); break;
      case 'page': {
        if (B) return this.back('main');
        // The page has a second side once a shaft has been sounded.
        const any = Object.keys(SHAFTS).some((id) => (s.stats['snd.' + id] ?? 0) > 0);
        if (A) { if (!any) return this.back('main'); this.s('page').sel = 1 - this.s('page').sel; this.app.sfx('ok'); }
        break;
      }
    }
  }

  private member(fb: FB, id: string, x: number, y: number, w: number): void {
    const s = this.save, c = CHARS[id], m = s.party[id], st = stats(s, id);
    fb.spr(sprite(id === 'tare' && s.flags.tare_wt === 0 ? 'tare2' : id, st.traits.includes('paid') ? 'd' : densityOf(st.wt)), x, y);
    fb.text(c.name, x + 11, y, s.active.includes(id) ? 12 : 2);
    textR(fb, 'L' + m.lv, x + w, y, 2);
    bar(fb, x + 11, y + 9, w - 36, m.hp / st.max, 12);
    textR(fb, m.hp + '/' + st.max, x + w, y + 7, 1);
  }

  private whoList(fb: FB, k: string): void {
    const s = this.save, st = this.s(k);
    for (let i = 0; i < 7; i++) {
      const id = s.roster[st.top + i];
      if (!id) break;
      const y = 16 + i * 19;
      if (st.top + i === st.sel) fb.text('▸', 3, y + 3, 8);
      this.member(fb, id, 10, y, 86);
    }
  }

  draw(_app: App, fb: FB): void {
    const s = this.save;
    fb.clear(0);
    const head = (t: string): void => { fb.text(t, 4, 3, 8); textR(fb, s.grains + ' grains', 156, 3, 9); fb.rect(0, 12, 160, 1, 3); };
    switch (this.page) {
      case 'main': {
        head('Chapter ' + s.ch);
        list(fb, 4, 18, 56, 10, MAIN.map((label) => ({ label })), this.s('main'));
        fb.rect(64, 13, 1, 147, 3);
        s.active.forEach((id, i) => this.member(fb, id, 69, 18 + i * 21, 86));
        const carried = s.keepsake ? KEEPSAKES[s.keepsake].name : 'no keepsake';
        fb.text(fit(carried, 88), 69, 110, 9);
        fb.text('Arrows: move', 69, 126, 3);
        fb.text('Z: choose', 69, 135, 3);
        fb.text('X: back', 69, 144, 3);
        break;
      }
      case 'party': {
        head('Party: pick two to walk with Tare');
        this.whoList(fb, 'party');
        const id = s.roster[this.s('party').sel];
        panel(fb, 100, 14, 60, 146, 3);
        wrap(CHARS[id].cls + '. ' + CHARS[id].blurb, 52).slice(0, 8).forEach((l, i) => fb.text(l, 104, 18 + i * 9, 1));
        const st = stats(s, id);
        fb.text('Pow ' + st.pow, 104, 100, 2); fb.text('Grd ' + st.grd, 104, 109, 2);
        fb.text('¤' + st.wt + '/' + st.cap, 104, 118, 8);
        const m = s.party[id];
        if (m.lv < MAX_LV) fb.text('Next ' + (xpNeed(m.lv) - m.xp), 104, 127, 2);
        break;
      }
      case 'gearWho': case 'skillsWho': case 'itemWho': {
        head(this.page === 'gearWho' ? 'Gear: whose?' : this.page === 'skillsWho' ? 'Skills: whose?' : ITEMS[this.item].name + ': for whom?');
        this.whoList(fb, 'who');
        break;
      }
      case 'gearSlot': case 'gearPick': {
        const st = stats(s, this.who), m = s.party[this.who];
        head(CHARS[this.who].name + ': gear');
        const rows: Row[] = SLOTS.map((k) => ({
          label: SLOT_NAME[k] + ': ' + (CHARS[this.who].no?.includes(k) ? 'cannot use' : m[k] ? GEAR[m[k] as string].name : 'nothing'),
          dim: CHARS[this.who].no?.includes(k),
        }));
        list(fb, 4, 17, 152, 3, rows, this.s('slot'), this.page === 'gearSlot');
        fb.rect(0, 44, 160, 1, 3);
        fb.text('Pow ' + st.pow + '  Grd ' + st.grd + '  HP ' + st.max, 4, 48, 2);
        fb.text('¤' + st.wt + '/' + st.cap + '  Strike: ' + st.strike, 4, 57, 8);
        fb.rect(0, 67, 160, 1, 3);
        if (this.page === 'gearPick') {
          const opts = ['', ...this.owned(this.slot)];
          list(fb, 4, 71, 152, 6, opts.map((id) => ({ label: id ? GEAR[id].name : 'Nothing', right: id ? 'x' + s.gear[id] : '' })), this.s('pick'));
          const id = opts[this.s('pick').sel];
          if (id) { fb.text(gearLine(GEAR[id]), 4, 124, 8); wrap(GEAR[id].desc, 152).slice(0, 2).forEach((l, i) => fb.text(l, 4, 134 + i * 9, 1)); }
        } else {
          const cur = m[SLOTS[this.s('slot').sel]];
          if (cur) { fb.text(gearLine(GEAR[cur]), 4, 73, 8); wrap(GEAR[cur].desc, 152).slice(0, 3).forEach((l, i) => fb.text(l, 4, 83 + i * 9, 1)); }
          wrap('A load sets what kind of hit Strike is. Heavy hits grow with weight. Light hits grow as weight drops.', 152).forEach((l, i) => fb.text(l, 4, 120 + i * 9, 3));
        }
        break;
      }
      case 'skills': {
        const st = stats(s, this.who);
        head(CHARS[this.who].name + ': skills');
        const ids = [...st.skills, 'brace'];
        list(fb, 4, 17, 70, 7, ids.map((id) => ({ label: SKILLS[id].name })), this.s('skills'));
        const sk = SKILLS[ids[this.s('skills').sel]];
        panel(fb, 78, 14, 82, 80, 3);
        wrap(sk.desc, 74).slice(0, 8).forEach((l, i) => fb.text(l, 82, 18 + i * 9, 1));
        const next = CHARS[this.who].learn.find(([lv]) => lv > s.party[this.who].lv);
        if (next) fb.text('Next skill at level ' + next[0] + '.', 4, 100, 2);
        break;
      }
      case 'items': {
        head('Items');
        const ids = Object.keys(s.inv).filter((k) => s.inv[k] > 0 && ITEMS[k]);
        if (!ids.length) fb.text('The pack is empty.', 4, 18, 2);
        list(fb, 4, 17, 100, 9, ids.map((id) => ({ label: ITEMS[id].name, right: 'x' + s.inv[id], dim: !ITEMS[id].field })), this.s('items'));
        const id = ids[this.s('items').sel];
        if (id) {
          wrap(ITEMS[id].desc, 152).slice(0, 2).forEach((l, i) => fb.text(l, 4, 128 + i * 9, 1));
          if (!ITEMS[id].field) fb.text('Used in fights.', 4, 148, 3);
        }
        break;
      }
      case 'keep': {
        head('Keepsake: Tare carries one');
        if (!s.keepsakes.length) fb.text('Nothing to carry yet.', 4, 18, 2);
        list(fb, 4, 17, 152, 6, s.keepsakes.map((id) => ({ label: KEEPSAKES[id].name, right: s.keepsake === id ? 'carried' : '' })), this.s('keep'));
        const id = s.keepsakes[this.s('keep').sel];
        if (id) {
          const k = KEEPSAKES[id];
          wrap(k.desc, 152).slice(0, 2).forEach((l, i) => fb.text(l, 4, 84 + i * 9, 1));
          fb.text(SKILLS[k.skill].name, 4, 108, 8);
          wrap(SKILLS[k.skill].desc, 152).slice(0, 3).forEach((l, i) => fb.text(l, 4, 118 + i * 9, 2));
        }
        break;
      }
      case 'line': {
        const on = tiedKnots(s);
        head('Line: ' + on.length + ' of ' + knotSlots(s.ch) + ' knots tied');
        if (!s.knots.length) fb.text('No knots on the line yet.', 4, 18, 2);
        list(fb, 4, 17, 152, 7, s.knots.map((id) => ({ label: KNOTS[id].name, right: on.includes(id) ? 'tied' : '', color: on.includes(id) ? 1 : 2 })), this.s('line'));
        // The line itself, with a mark for each place a knot can go.
        for (let x = 4; x < 156; x++) fb.set(x, 78 + ((x >> 1) & 1), x % 4 < 2 ? 9 : 26);
        for (let i = 0; i < knotSlots(s.ch); i++) { const kx = 14 + i * 16; fb.rect(kx, 76, 4, 5, i < on.length ? 8 : 0); fb.frame(kx - 1, 75, 6, 7, 9); }
        const id = s.knots[this.s('line').sel];
        if (id) {
          const k = KNOTS[id];
          wrap(k.desc, 152).slice(0, 3).forEach((l, i) => fb.text(l, 4, 88 + i * 9, 1));
          fb.text('Tied by ' + k.by + '.', 4, 119, 2);
          if (s.roster.includes('dram')) fb.text('Dram: "' + (k.rate === 8 ? 'An' : 'A') + ' ' + NUMBER[k.rate] + '."', 4, 129, 6);
          fb.text(on.includes(id) ? 'Z: untie' : on.length < knotSlots(s.ch) ? 'Z: tie' : 'The line is full. Untie one first.', 4, 148, 3);
        }
        break;
      }
      case 'errands': {
        const es = this.errands();
        head('Errands: ' + es.filter((e) => cond(s, e.done)).length + ' of ' + es.length + ' done');
        if (!es.length) fb.text('Nobody has asked for anything yet.', 4, 18, 2);
        list(fb, 4, 17, 152, 6, es.map((e) => ({ label: e.name, right: cond(s, e.done) ? 'done' : '', color: cond(s, e.done) ? 2 : 1 })), this.s('errands'));
        const e = es[this.s('errands').sel];
        if (e) { fb.rect(0, 80, 160, 1, 3); wrap(cond(s, e.done) ? e.after : e.text, 152).slice(0, 7).forEach((l, i) => fb.text(l, 4, 86 + i * 9, 1)); }
        break;
      }
      case 'ledger': {
        const ids = this.seen();
        head('Ledger: ' + ids.length + ' of ' + Object.keys(ENEMIES).length);
        list(fb, 4, 17, 74, 9, ids.map((id) => ({ label: ENEMIES[id].name })), this.s('ledger'));
        const id = ids[this.s('ledger').sel];
        if (id) {
          const e = ENEMIES[id];
          panel(fb, 82, 14, 78, 80, 3);
          fb.spr(sprite(id, densityOf(e.wt)), 86, 18);
          fb.text('¤' + e.wt, 98, 18, 8);
          fb.text('♥' + e.hp, 122, 18, 4);
          wrap(e.entry, 70).slice(0, 7).forEach((l, i) => fb.text(l, 86, 30 + i * 9, 1));
          fb.text('Uses: ' + fit(e.skills.map((k) => SKILLS[k]?.name ?? k).join(', '), 126), 4, 100, 2);
        } else fb.text('Nothing entered yet.', 4, 18, 2);
        break;
      }
      case 'rules': {
        head('Rules');
        const known = RULES.filter((r) => r[0] <= s.ch);
        list(fb, 4, 17, 58, 10, known.map((r) => ({ label: r[1] })), this.s('rules'));
        fb.rect(64, 13, 1, 147, 3);
        const r = known[this.s('rules').sel];
        if (r) {
          fb.text(r[1], 69, 18, 8);
          wrap(r[2], 87).slice(0, 13).forEach((l, i) => fb.text(l, 69, 30 + i * 9, 1));
        }
        break;
      }
      case 'page': {
        head('Your page');
        const st = s.stats;
        const mins = Math.floor(s.frames / 3600);
        const v2 = !!s.flags.v2;
        const marks = Object.keys(SHAFTS).reduce((n, id) => n + (s.flags['snd_' + id] ?? 0), 0);
        const rows: [string, string][] = [
          ['Item', 'One'], ['Held by', 'Tare'], ['Time carried', Math.floor(mins / 60) + 'h ' + (mins % 60) + 'm'], ['Steps', String(s.steps)],
          ['Fights', String(st.fights ?? 0)], ['Won', String(st.wins ?? 0)], ['Weight moved', String(st.moved ?? 0)],
          v2 ? ['Buried', String(st.buried ?? 0)] : ['Ropes tied', String(st.ropes ?? 0)],
          v2 ? ['Hits at par', String(st.par ?? 0)] : ['Sent floating', String(st.floated ?? 0)],
          ['Times down', String(st.kos ?? 0)],
          ['Kept', String(s.keepsakes.length) + ' keepsakes, ' + s.knots.length + ' knots'],
          ['Marks sounded', marks + ' of ' + (v2 ? 21 : 12)],
        ];
        const sounded = Object.keys(SHAFTS).filter((id) => (st['snd.' + id] ?? 0) > 0);
        if (this.s('page').sel === 1 && sounded.length) {
          // The other side: each shaft sounded, its marks, and the deepest the plumb has been.
          titled(fb, 2, 14, 156, 133, 'SOUNDINGS', 9, 9);
          fb.text('Shaft', 8, 27, 3); textR(fb, 'marks  deepest', 152, 27, 3);
          sounded.forEach((id, i) => {
            const sh = SHAFTS[id];
            const y = 39 + i * 11;
            fb.text(sh.name, 8, y, 2);
            textR(fb, (s.flags['snd_' + id] ?? 0) + ' of 3  ' + String(st['snd.' + id] ?? 0).padStart(3, ' '), 152, y, (s.flags['snd_' + id] ?? 0) >= 3 ? 9 : 1);
          });
          fb.text(sounded.length + ' of ' + (v2 ? 7 : 4) + ' shafts found', 8, 39 + 7 * 11 + 6, 3);
          fb.text('Z: your page', 4, 150, 3);
          break;
        }
        titled(fb, 2, 14, 156, sounded.length ? 133 : 144, v2 ? 'LEDGER, VOL. 2' : 'LEDGER, VOL. 1', 9, 9);
        rows.forEach(([k, v], i) => { fb.text(k, 8, 26 + i * 10, 2); textR(fb, v, 152, 26 + i * 10, 1); });
        if (sounded.length) fb.text('Z: soundings', 4, 150, 3);
        break;
      }
    }
  }
}
