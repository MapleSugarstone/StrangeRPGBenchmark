import type { App, Scene } from '../../app.ts';
import type { FB } from '../../core/fb.ts';
import { sprite } from '../../gfx/sprites.ts';
import { tileSprite } from '../../gfx/tiles.ts';
import { drawLender, drawSky } from '../../gfx/backdrop.ts';
import { textW } from '../../core/font.ts';
import { healAll, newSave, removeMember } from '../party.ts';
import { loadMap, pointOf } from '../world/map.ts';
import { textC } from '../../ui.ts';
import { Field } from '../world/field.ts';
import { MAPS } from '../data/world.ts';

/** Title screen: three save files. An empty file starts a new game. */
export class TitleScene implements Scene {
  opaque = true;
  private sel = 0;
  private confirm = false;
  private t = 0;

  constructor(app: App) {
    for (let i = 1; i <= 3; i++) if (app.peek(i)) { this.sel = i - 1; break; }
    app.music('title');
  }

  private start(app: App, slot: number, fresh: boolean): void {
    app.slot = slot;
    const s = fresh ? null : app.peek(slot);
    app.save = s ?? newSave();
    app.stack.length = 0;
    // A finished file goes on to volume two: Tare alone at the core, a year on, with levels, knots, grains, and gear kept.
    const v2 = !!s && !!s.flags.ending && !s.flags.v2;
    if (v2 && s) {
      for (const id of s.roster.filter((x) => x !== 'tare')) removeMember(s, id);
      s.flags.v2 = 1;
      s.ch = 7;
      s.map = 'core2';
      const p = pointOf(loadMap(MAPS.core2), 'a');
      if (p) { s.x = p.x; s.y = p.y; }
      s.dir = 1;
      healAll(s);
    }
    const f = new Field(app);
    app.push(f);
    if (!s) f.run('intro');
    if (v2) f.run('v2_intro');
  }

  update(app: App): void {
    this.t++;
    const inp = app.input;
    if (this.confirm) {
      if (inp.pressed('a')) { app.sfx('ok'); app.erase(this.sel + 1); this.confirm = false; }
      if (inp.pressed('b')) { app.sfx('back'); this.confirm = false; }
      return;
    }
    if (inp.rep('up')) { this.sel = (this.sel + 2) % 3; app.sfx('move'); }
    if (inp.rep('down')) { this.sel = (this.sel + 1) % 3; app.sfx('move'); }
    if (inp.pressed('a')) { app.sfx('ok'); this.start(app, this.sel + 1, false); }
    if (inp.pressed('b') && app.peek(this.sel + 1)) { app.sfx('move'); this.confirm = true; }
  }

  draw(app: App, fb: FB): void {
    fb.clear(0);
    const f = app.frame;
    // A finished file changes the sky: the Lender shows a second color once the loan is paid.
    let rim = 17;
    for (let i = 1; i <= 3; i++) if (app.peek(i)?.flags.ending === 1) rim = 12;
    drawSky(fb, 'sky', 0, 0, f, -1);
    drawLender(fb, 80, 14, 13, rim);
    for (let y = 0; y < 5; y++) fb.spr(tileSprite('tether', 9, 7, y, f >> 4), 76, 28 + y * 8, false, false);
    for (let x = 5; x < 15; x++) fb.spr(tileSprite('rock', 3, 2, x, 0, x > 5 && x < 14 ? 2 : 0), x * 8, 68);
    for (let x = 6; x < 14; x++) fb.spr(tileSprite('rock', 3, 2, x + 3, 0, 1), x * 8, 76);
    fb.spr(tileSprite('lamp', 2, 8, 0, f >> 4), 104, 60);
    fb.fig(sprite('tare', 'n', 0, f % 240 < 8 ? 3 : 0), 64, 60);
    fb.fig(sprite('killick', 's'), 88, 60);
    fb.fig(sprite('gram', 'n', 0, (f + 90) % 300 < 8 ? 3 : 0), 52, 60);
    fb.fig(sprite('ounce', 'h', 3, (f >> 5) & 1 ? 1 : 0), 40, 60);
    // The name takes a band of light now and then.
    const name = 'T  A  R  E';
    const nx = Math.round(80 - textW(name) / 2);
    fb.text(name, nx, 90, 9);
    const sweep = (f % 260) - 20;
    for (let y = 90; y < 97; y++) for (let x = nx; x < nx + textW(name); x++) {
      if (fb.get(x, y) !== 9) continue;
      const k = x - nx + (y - 90);
      fb.set(x, y, k > sweep && k < sweep + 7 ? 1 : 8);
    }
    textC(fb, 'everything heavy is on loan', 80, 101, 2);
    for (let i = 0; i < 3; i++) {
      const s = app.peek(i + 1);
      const y = 115 + i * 11;
      if (i === this.sel) fb.text('▸', 14, y, 8);
      const next = s && s.flags.ending && !s.flags.v2;
      const label = !s ? 'File ' + (i + 1) + '  New game' : next ? 'File ' + (i + 1) + '  Volume two  L' + s.party.tare.lv : 'File ' + (i + 1) + '  Ch.' + s.ch + '  L' + s.party.tare.lv + '  ' + (MAPS[s.map]?.name ?? '');
      fb.text(label, 22, y, i === this.sel ? 8 : s ? 1 : 2);
    }
    if (this.confirm) { fb.rect(0, 147, 160, 13, 0); fb.text('Erase this file? Z: yes  X: no', 14, 151, 4); }
    else fb.text('Z: choose   X: erase', 34, 151, 3);
  }
}
