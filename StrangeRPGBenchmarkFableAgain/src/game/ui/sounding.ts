import type { App, Scene } from '../../app.ts';
import type { FB } from '../../core/fb.ts';
import { DOWN } from '../../core/palette.ts';
import { hash } from '../../core/rng.ts';
import { textW } from '../../core/font.ts';
import { sprite } from '../../gfx/sprites.ts';
import { tileSprite } from '../../gfx/tiles.ts';
import { panel, textC } from '../../ui.ts';
import { SW, fathoms, gapAt, moteAt, startSnd, stepSnd, type Shaft, type Snd } from '../sounding.ts';

/** Where the shaft's inside starts on the screen. */
const X0 = 32;
const ROMAN = ['I', 'II', 'III'];

/** The sounding screen: a shaft, a line, and Killick's plumb on the end of it. */
export class SoundingScene implements Scene {
  opaque = true;
  /** The state of the run. The scripted player in the tests reads it. */
  s: Snd;
  private cam = 0;
  private t = 0;
  private told = 0;
  private toldT = 0;
  private touched = false;
  private endT = 0;
  private done: (mark: number, grains: number, depth: number) => void;

  constructor(app: App, shaft: Shaft, done: (mark: number, grains: number, depth: number) => void) {
    this.s = startSnd(shaft);
    this.done = done;
    app.music('sounding');
  }

  update(app: App): void {
    const s = this.s, inp = app.input;
    this.t++;
    if (s.done) {
      if (++this.endT > 30 && inp.pressed('a')) { app.pop(this); this.done(s.mark, s.grains, fathoms(s.y)); }
      return;
    }
    const pay = inp.down('a') || inp.down('down');
    if (pay || inp.down('left') || inp.down('right') || inp.down('up')) this.touched = true;
    stepSnd(s, { left: inp.down('left'), right: inp.down('right'), pay, reel: inp.down('up') && !pay, haul: inp.pressed('b') });
    if (s.hit) app.sfx('hit');
    if (s.rang) app.sfx('chest');
    const f = fathoms(s.y);
    // The Sounding Lead said depths. The line still does, every ten fathoms.
    if (f >= this.told + 10) { this.told = f - (f % 10); this.toldT = 50; app.sfx('blip'); }
    if (this.toldT > 0) this.toldT--;
    if (s.done) { app.sfx(s.done === 2 ? 'lose' : s.mark ? 'win' : 'back'); this.endT = 0; }
    const want = Math.max(0, s.y - 56);
    this.cam += Math.sign(want - this.cam) * Math.min(3, Math.abs(want - this.cam));
  }

  draw(_app: App, fb: FB): void {
    const s = this.s, sh = s.shaft, cy = this.cam;
    fb.rect(0, 0, 160, 160, 0);
    // Dust in the shaft. It stays where it is while the plumb goes by.
    for (let k = 0; k < 40; k++) {
      const y = (hash('dust' + k) % 200) - (cy % 200);
      const yy = ((y % 200) + 200) % 200 - 20;
      fb.set(X0 + (hash('dx' + k) % SW), yy, DOWN[sh.wall[0]]);
    }
    const row0 = Math.floor(cy / 8);
    for (let r = -1; r < 22; r++) {
      const y = (row0 + r) * 8 - cy;
      const v = hash(sh.id + (row0 + r)) & 7;
      fb.spr(tileSprite('rock', sh.wall[0], sh.wall[1], v), X0 - 8, y);
      fb.spr(tileSprite('rock', sh.wall[0], sh.wall[1], v ^ 5), X0 + SW, y);
    }
    sh.marks.forEach((m, k) => {
      const y = m - cy;
      if (y < -8 || y > 168) return;
      fb.line(X0, y, X0 + SW - 1, y, k < s.mark ? 8 : 3, 2);
      fb.text(ROMAN[k], X0 - 8 - textW(ROMAN[k]) - 2, y - 4, k < s.mark ? 8 : 3);
    });
    if (sh.depth - cy < 170) fb.rect(X0, sh.depth - cy, SW, 170, sh.wall[1]);
    s.obs.forEach((o, k) => {
      const y = o.y - cy;
      if (y < -70 || y > 168) return;
      if (o.k === 'ledge') {
        for (let x = 0; x < o.w; x += 8) fb.spr(tileSprite('rock', sh.wall[0], sh.wall[1], (o.y + x) & 7), X0 + o.x + Math.min(x, o.w - 8), y);
      } else if (o.k === 'bar') {
        const g = gapAt(o, s.t);
        for (const [x0, x1] of [[0, g], [g + o.gap, SW]]) {
          if (x1 <= x0) continue;
          fb.rect(X0 + x0, y, x1 - x0, 8, sh.thing[0]);
          fb.rect(X0 + x0, y + 3, x1 - x0, 2, sh.thing[1]);
        }
        // The two-line mark at each lip of the gap, so the opening reads against the dark.
        fb.rect(X0 + g - 1, y, 1, 8, 8);
        fb.rect(X0 + g + o.gap, y, 1, 8, 8);
      } else if (o.k === 'mote') {
        fb.fig(sprite('mote', 'n', 0, (s.t >> 4) & 1), X0 + moteAt(o, s.t), y);
      } else if (o.k === 'wind') {
        for (let i = 0; i < 9; i++) {
          const yy = y + ((i * 13 + 5) % o.h);
          const xx = (((i * 37 + s.t * o.dx) % SW) + SW) % SW;
          fb.rect(X0 + xx, yy, 3, 1, 12);
        }
      } else if (!s.got[k]) {
        fb.rect(X0 + o.x + 1, y + 1, 4, 4, 8);
        fb.rect(X0 + o.x + 2, y + 2, 2, 2, 9);
      }
    });
    // The line is a rope, so it is dashed, and it ends on the plumb.
    const px = X0 + s.x, py = s.y - cy;
    const blink = s.safe > 0 && (this.t >> 2) & 1;
    fb.line(px + 4, 0, px + 4, py, blink ? 4 : 9, 2, this.t >> 2);
    if (!blink) fb.fig(sprite('plumbobj'), px, py);
    panel(fb, 1, 1, 30, 24, 2);
    fb.text('fathom', 3, 3, 3);
    fb.text(String(fathoms(s.y)), 3, 13, 1);
    // One pip for each strand left in the line.
    panel(fb, 137, 1, 22, 11, 2);
    for (let k = 0; k < 3; k++) fb.rect(140 + k * 6, 4, 4, 5, k < s.strands ? 9 : 3);
    if (this.toldT > 0 && !s.done) textC(fb, this.told + ' fathom', 80, 20, 8);
    if (!this.touched && !s.done) {
      panel(fb, 14, 128, 132, 30, 3);
      textC(fb, 'Z: pay out line. Arrows: swing.', 80, 131, 1);
      textC(fb, 'Up: reel in. X: haul up.', 80, 140, 1);
      textC(fb, 'A snag costs a strand.', 80, 149, 3);
    }
    if (s.done) {
      const f = fathoms(s.y);
      const head = s.done === 2 ? 'The line parted at ' + f + ' fathom.' : s.mark >= 3 ? 'The plumb is on the bottom.' : 'Hauled up from ' + f + ' fathom.';
      panel(fb, 10, 54, 140, 44, 8);
      textC(fb, head, 80, 59, 1);
      textC(fb, s.mark ? 'Marks reached: ' + s.mark + ' of 3.' : 'No mark reached.', 80, 70, 8);
      textC(fb, s.grains ? s.grains + ' grains on the line.' : 'Nothing on the line.', 80, 79, 3);
      if (this.endT > 30) textC(fb, 'Z: done', 80, 88, 3);
    }
  }
}
