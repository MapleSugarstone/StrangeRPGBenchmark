import type { App, Scene } from '../../app.ts';
import type { FB } from '../../core/fb.ts';
import { wrap } from '../../core/font.ts';
import { drawLender, drawSky } from '../../gfx/backdrop.ts';
import { tileSprite } from '../../gfx/tiles.ts';
import { textC } from '../../ui.ts';

/** Radius of the Lender on a chapter card. It is closer every chapter until the fall. */
const CARD_R = [6, 6, 8, 11, 15, 22, 9];

/** A full-screen card: a title and a line under it, with the Tether running up to the Lender. */
export class CardScene implements Scene {
  opaque = true;
  private t = 0;

  private title: string;
  private sub: string;
  private lines: string[];
  private onDone?: () => void;
  /** Rim color of the Lender. It is one color until the debt is paid. */
  private lender: number;

  constructor(title: string, sub: string, lines: string[] = [], onDone?: () => void, lender = 17) {
    this.title = title; this.sub = sub; this.lines = lines; this.onDone = onDone; this.lender = lender;
  }

  update(app: App): void {
    this.t++;
    const need = this.lines.length ? 60 : 40;
    if (this.t > need && (app.input.pressed('a') || (!this.lines.length && this.t > 200))) { app.pop(this); this.onDone?.(); }
  }

  draw(app: App, fb: FB): void {
    fb.clear(0);
    const n = Math.min(16, this.t >> 1);
    if (!this.lines.length) {
      const ch = Math.max(1, Math.min(6, app.save.ch));
      const r = CARD_R[ch];
      const down = r > 14 ? 16 : 0;
      drawSky(fb, ch === 6 ? 'fall' : 'sky', 0, 0, app.frame, -1);
      // The Tether climbs from the ground to the Lender and passes behind the title.
      for (let y = 0; y < Math.min(17, this.t >> 2); y++) fb.spr(tileSprite('tether', 9, 7, y, app.frame >> 4), 76, 152 - y * 8, false, false);
      drawLender(fb, 80, 6 + r, r, this.lender);
      fb.rect(0, 37 + down, 160, 28, 0);
      textC(fb, this.title, 80, 42 + down, 8);
      textC(fb, this.sub, 80, 54 + down, 1);
    } else {
      textC(fb, this.title, 80, 8, 8);
      if (this.sub) textC(fb, this.sub, 80, 18, 2);
      drawLender(fb, 150, 9, 6, this.lender);
      let y = 34;
      for (const l of this.lines) {
        for (const w of wrap(l, 148)) { fb.text(w, 6, y, l.startsWith('  ') ? 2 : 1); y += 9; }
        y += 2;
      }
    }
    if (n < 16) fb.dith(0, 0, 160, 160, 0, 16 - n);
    if (this.t > 60 && (app.frame >> 4) & 1) fb.text('▾', 150, 151, 2);
  }
}
