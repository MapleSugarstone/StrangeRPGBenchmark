import { App } from './app.ts';
import { H, W } from './core/fb.ts';
import type { Key } from './core/input.ts';
import { RGB } from './core/palette.ts';
import type { Platform } from './core/platform.ts';
import { Audio } from './audio/audio.ts';
import './game/data/index.ts';
import { TitleScene } from './game/ui/title.ts';
import { Field } from './game/world/field.ts';
import { newSave } from './game/party.ts';

const KEYS: Record<string, Key> = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right',
  z: 'a', Z: 'a', ' ': 'a', Enter: 'a', x: 'b', X: 'b', Escape: 'b', Backspace: 'b', c: 'c', C: 'c',
};

const canvas = document.getElementById('game') as HTMLCanvasElement;
const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
const image = ctx.createImageData(W, H);

/** Sizes the square so that one game pixel covers a whole number of screen pixels. */
function fit(): void {
  const dpr = window.devicePixelRatio || 1;
  const room = Math.min(window.innerWidth, window.innerHeight - 70) * dpr;
  const k = Math.max(1, Math.min(Math.round((480 * dpr) / W), Math.floor(room / W)));
  canvas.style.width = canvas.style.height = (W * k) / dpr + 'px';
}
fit();
window.addEventListener('resize', fit);
const audio = new Audio();

const plat: Platform = {
  load: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  store: (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage may be off */ } },
  remove: (k) => { try { localStorage.removeItem(k); } catch { /* storage may be off */ } },
  sfx: (n) => audio.sfx(n),
  music: (n) => audio.music(n),
  tune: (k, v) => audio.tune(k, v),
};

const app = new App(plat);
app.onTitle = () => { app.stack.length = 0; app.push(new TitleScene(app)); };
app.onTitle();

function present(): void {
  const px = app.fb.px, out = image.data;
  for (let i = 0; i < px.length; i++) {
    const c = RGB[px[i]];
    const o = i * 4;
    out[o] = c[0]; out[o + 1] = c[1]; out[o + 2] = c[2]; out[o + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
}

window.addEventListener('keydown', (e) => {
  const k = KEYS[e.key];
  if (!k) return;
  e.preventDefault();
  audio.unlock();
  app.input.press(k);
});
window.addEventListener('keyup', (e) => {
  const k = KEYS[e.key];
  if (k) { e.preventDefault(); app.input.release(k); }
});
window.addEventListener('blur', () => app.input.clear());

for (const el of Array.from(document.querySelectorAll<HTMLElement>('[data-key]'))) {
  const k = el.dataset.key as Key;
  const down = (e: Event): void => { e.preventDefault(); audio.unlock(); app.input.press(k); };
  const up = (e: Event): void => { e.preventDefault(); app.input.release(k); };
  el.addEventListener('pointerdown', down);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointerleave', up);
}

let last = performance.now();
let acc = 0;
const STEP = 1000 / 60;
function loop(now: number): void {
  acc += Math.min(100, now - last);
  last = now;
  let n = 0;
  while (acc >= STEP && n < 5) { app.tick(); acc -= STEP; n++; }
  if (n) { app.draw(); present(); }
  requestAnimationFrame(loop);
}
app.draw();
present();
requestAnimationFrame(loop);

// Debug handle for tests: step(n) runs n ticks at once and draws.
(window as unknown as { game: unknown }).game = {
  app,
  step(n: number): void { for (let i = 0; i < n; i++) app.tick(); app.draw(); present(); },
  /** Starts a new game in a save file. Tests use file 9. */
  start(slot: number): void {
    app.slot = slot;
    app.save = newSave();
    app.stack.length = 0;
    const f = new Field(app);
    app.push(f);
    f.run('intro');
  },
};
