// Scene stack + game bootstrap glue. Scenes are objects with enter/update/draw.
import { Input } from "./input.ts";
import type { GameState } from "./state.ts";

export interface Scene {
  enter(ctx: SceneCtx): void;
  update(dt: number): void;
  draw(ctx: CanvasRenderingContext2D): void;
}

export interface SceneCtx {
  canvas: HTMLCanvasElement;
  g: CanvasRenderingContext2D;
  input: Input;
  state: GameState;
  game: Game;
}

export class Game {
  canvas: HTMLCanvasElement;
  g: CanvasRenderingContext2D;
  input: Input;
  state: GameState;
  stack: Scene[] = [];
  private last = 0;
  private running = false;

  constructor(canvas: HTMLCanvasElement, state: GameState) {
    this.canvas = canvas;
    const g = canvas.getContext("2d");
    if (!g) throw new Error("no 2d context");
    this.g = g;
    this.g.imageSmoothingEnabled = false;
    this.input = new Input();
    this.input.attach();
    this.state = state;
  }

  push(scene: Scene) {
    this.stack.push(scene);
    scene.enter(this.ctx());
  }
  pop() {
    if (this.stack.length > 1) this.stack.pop();
  }
  replace(scene: Scene) {
    this.stack[this.stack.length - 1] = scene;
    scene.enter(this.ctx());
  }
  top(): Scene { return this.stack[this.stack.length - 1]; }

  ctx(): SceneCtx { return { canvas: this.canvas, g: this.g, input: this.input, state: this.state, game: this }; }

  start() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    const frame = (t: number) => {
      const dt = Math.min(0.05, (t - this.last) / 1000);
      this.last = t;
      const top = this.top();
      if (top) top.update(dt);
      this.g.fillStyle = "#050508";
      this.g.fillRect(0, 0, 240, 240);
      if (top) top.draw(this.g);
      this.input.endFrame();
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
}