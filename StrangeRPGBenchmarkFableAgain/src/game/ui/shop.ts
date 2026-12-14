import type { App, Scene } from '../../app.ts';
import type { FB } from '../../core/fb.ts';
import { wrap } from '../../core/font.ts';
import { CHARS, GEAR, ITEMS, SHOPS } from '../data/index.ts';
import { stats } from '../party.ts';
import { list, listMove, textR, type ListState } from '../../ui.ts';
import { gearLine } from './menu.ts';

type Mode = 'tab' | 'buy' | 'sell' | 'who';
const TABS = ['Buy', 'Sell', 'Leave'];

/** A shop. Bought gear can go straight onto a party member, and the old piece goes into the pack. */
export class ShopScene implements Scene {
  opaque = true;
  private mode: Mode = 'tab';
  private tab: ListState = { sel: 0, top: 0 };
  private buy: ListState = { sel: 0, top: 0 };
  private sell: ListState = { sel: 0, top: 0 };
  private who: ListState = { sel: 0, top: 0 };
  private stock: string[];
  private bought = '';

  private app: App;
  private id: string;

  constructor(app: App, id: string) {
    this.app = app; this.id = id;
    const sh = SHOPS[id];
    this.stock = [...sh.gear, ...sh.items];
    this.mode = 'buy';
  }

  private price(id: string): number { return GEAR[id]?.price ?? ITEMS[id]?.price ?? 0; }
  private sellable(): string[] {
    const s = this.app.save;
    return Object.keys(s.gear).filter((k) => s.gear[k] > 0 && GEAR[k] && GEAR[k].price > 0);
  }
  private wearers(id: string): string[] {
    const g = GEAR[id];
    return ['', ...this.app.save.roster.filter((m) => !CHARS[m].no?.includes(g.slot))];
  }

  update(app: App): void {
    const inp = app.input, s = app.save;
    const A = inp.pressed('a'), B = inp.pressed('b');
    if (this.mode === 'tab') {
      if (listMove(this.tab, inp, 3, 3)) app.sfx('move');
      if (B || (A && this.tab.sel === 2)) { app.sfx('back'); app.pop(this); return; }
      if (A) { app.sfx('ok'); this.mode = this.tab.sel === 0 ? 'buy' : 'sell'; }
    } else if (this.mode === 'buy') {
      if (listMove(this.buy, inp, this.stock.length, 8)) app.sfx('move');
      if (B) { this.mode = 'tab'; app.sfx('back'); return; }
      if (A) {
        const id = this.stock[this.buy.sel];
        if (s.grains < this.price(id)) { app.sfx('bump'); return; }
        s.grains -= this.price(id);
        app.sfx('buy');
        if (ITEMS[id]) s.inv[id] = (s.inv[id] ?? 0) + 1;
        else { s.gear[id] = (s.gear[id] ?? 0) + 1; this.bought = id; this.who = { sel: 0, top: 0 }; this.mode = 'who'; }
      }
    } else if (this.mode === 'who') {
      const opts = this.wearers(this.bought);
      if (listMove(this.who, inp, opts.length, 8)) app.sfx('move');
      if (B) { this.mode = 'buy'; return; }
      if (A) {
        const m = opts[this.who.sel];
        if (m) {
          const g = GEAR[this.bought];
          const mem = s.party[m];
          const old = mem[g.slot];
          if (old) s.gear[old] = (s.gear[old] ?? 0) + 1;
          mem[g.slot] = this.bought;
          s.gear[this.bought]--;
          mem.hp = Math.min(mem.hp, stats(s, m).max);
          app.sfx('equip');
        }
        this.mode = 'buy';
      }
    } else {
      const ids = this.sellable();
      if (listMove(this.sell, inp, ids.length, 8)) app.sfx('move');
      if (B) { this.mode = 'tab'; app.sfx('back'); return; }
      if (A && ids.length) {
        const id = ids[this.sell.sel];
        s.gear[id]--;
        s.grains += Math.floor(GEAR[id].price / 2);
        app.sfx('buy');
      }
    }
  }

  draw(app: App, fb: FB): void {
    const s = app.save, sh = SHOPS[this.id];
    fb.clear(0);
    fb.text(sh.name, 4, 3, 8);
    textR(fb, s.grains + ' grains', 156, 3, 9);
    fb.rect(0, 12, 160, 1, 3);
    TABS.forEach((t, i) => {
      const on = (this.mode === 'tab' && this.tab.sel === i) || (this.mode !== 'tab' && ((this.mode === 'sell') === (i === 1)) && i < 2);
      fb.text(t, 6 + i * 34, 16, on ? 8 : 3);
      if (this.mode === 'tab' && this.tab.sel === i) fb.text('▸', i * 34, 16, 8);
    });
    fb.rect(0, 26, 160, 1, 3);
    let id = '';
    if (this.mode === 'sell') {
      const ids = this.sellable();
      if (!ids.length) fb.text('Nothing spare to sell.', 6, 31, 2);
      list(fb, 2, 30, 156, 8, ids.map((k) => ({ label: GEAR[k].name, right: String(Math.floor(GEAR[k].price / 2)) })), this.sell);
      id = ids[this.sell.sel] ?? '';
    } else if (this.mode === 'who') {
      fb.text('Who takes the ' + GEAR[this.bought].name + '?', 6, 31, 1);
      const opts = this.wearers(this.bought);
      const g = GEAR[this.bought];
      list(fb, 2, 42, 156, 8, opts.map((m) => {
        if (!m) return { label: 'Into the pack' };
        const cur = s.party[m][g.slot];
        return { label: CHARS[m].name, right: cur ? GEAR[cur].name : 'nothing' };
      }), this.who);
      id = this.bought;
    } else {
      list(fb, 2, 30, 156, 8, this.stock.map((k) => {
        const have = ITEMS[k] ? s.inv[k] ?? 0 : (s.gear[k] ?? 0) + s.roster.filter((m) => Object.values(s.party[m]).includes(k)).length;
        return { label: (GEAR[k] ?? ITEMS[k]).name + (have ? ' (' + have + ')' : ''), right: String(this.price(k)), dim: s.grains < this.price(k) };
      }), this.buy, this.mode === 'buy');
      id = this.stock[this.buy.sel];
    }
    fb.rect(0, 112, 160, 1, 3);
    if (id) {
      const g = GEAR[id];
      if (g) {
        fb.text(g.slot[0].toUpperCase() + g.slot.slice(1) + '. ' + gearLine(g), 4, 116, 8);
        wrap(g.desc, 152).slice(0, 3).forEach((l, i) => fb.text(l, 4, 126 + i * 9, 1));
      } else wrap(ITEMS[id].desc, 152).slice(0, 3).forEach((l, i) => fb.text(l, 4, 116 + i * 9, 1));
    }
  }
}
