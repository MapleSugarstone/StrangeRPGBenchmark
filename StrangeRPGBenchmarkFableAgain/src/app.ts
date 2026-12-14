import { FB } from './core/fb.ts';
import { Input } from './core/input.ts';
import type { Platform } from './core/platform.ts';
import type { Save } from './game/types.ts';
import { newSave, SAVE_VERSION } from './game/party.ts';

export interface Scene {
  /** Scenes under an opaque scene are not drawn. */
  opaque?: boolean;
  update(app: App): void;
  draw(app: App, fb: FB): void;
}

const KEY = 'tare.save.';

/** Owns the screen, the input, the save, and a stack of scenes. Only the top scene updates. */
export class App {
  fb = new FB();
  input = new Input();
  stack: Scene[] = [];
  frame = 0;
  save: Save = newSave();
  /** Save file in use. Tests use 9. Zero means nothing is written. */
  slot = 0;
  plat: Platform;
  /** Set by the entry point: drops every scene and shows the title screen. */
  onTitle: (() => void) | null = null;

  constructor(plat: Platform) { this.plat = plat; }

  push(s: Scene): void { this.stack.push(s); }
  pop(s?: Scene): void {
    if (!s) { this.stack.pop(); return; }
    const i = this.stack.lastIndexOf(s);
    if (i >= 0) this.stack.splice(i, 1);
  }
  get top(): Scene | undefined { return this.stack[this.stack.length - 1]; }

  tick(): void {
    const t = this.top;
    if (t) t.update(this);
    this.input.endFrame();
    this.frame++;
    this.save.frames++;
  }

  draw(): void {
    const fb = this.fb;
    fb.ox = 0; fb.oy = 0;
    let i = this.stack.length - 1;
    while (i > 0 && !this.stack[i].opaque) i--;
    if (i < 0 || !this.stack[i].opaque) fb.clear(0);
    for (i = Math.max(0, i); i < this.stack.length; i++) { fb.ox = 0; fb.oy = 0; this.stack[i].draw(this, fb); }
  }

  /** Runs n ticks and draws once. Tests and the debug handle use it. */
  step(n = 1): void {
    for (let i = 0; i < n; i++) this.tick();
    this.draw();
  }

  store(): void {
    if (this.slot > 0) this.plat.store(KEY + this.slot, JSON.stringify(this.save));
  }

  peek(slot: number): Save | null {
    const raw = this.plat.load(KEY + slot);
    if (!raw) return null;
    try {
      const s = JSON.parse(raw) as Save;
      return s && s.v === SAVE_VERSION ? s : null;
    } catch { return null; }
  }

  erase(slot: number): void { this.plat.remove(KEY + slot); }

  sfx(name: string): void { this.plat.sfx(name); }
  music(name: string | null): void { this.plat.music(name); }
  tune(key: string, value: number): void { this.plat.tune?.(key, value); }
}
