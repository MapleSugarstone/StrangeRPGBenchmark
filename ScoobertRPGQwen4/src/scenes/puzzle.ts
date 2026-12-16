// PuzzleScene: the Margin's text-space mechanisms (riddle / grammar / sigil /
// ink). Failures cost nothing; solving pays Embers and an item sometimes.
// Everything is drawn in the 240x240 square with the game's tiny font.
import type { Scene, SceneCtx } from "../core/scene.ts";
import { drawText, textWidth, wrapText } from "../render.ts";
import { PUZZLES, type Puzzle } from "../world/puzzles.ts";
import { saveGame } from "../core/state.ts";
import { trackMechanic } from "../core/telemetry.ts";
import { playSfx } from "../audio/sfx.ts";

function seedFor(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0 || 1;
}

// Deterministic shuffle so a puzzle looks the same each visit.
function shuffled<T>(arr: T[], seed: number): T[] {
  const out = [...arr];
  let x = seed;
  for (let i = out.length - 1; i > 0; i--) {
    x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0;
    const j = x % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export class PuzzleScene implements Scene {
  ctx!: SceneCtx;
  puzzle: Puzzle;
  sel = 0;
  placed: string[] = [];       // grammar
  pool: string[] = [];         // grammar (shuffled words not yet placed)
  grid: number[] = [];         // sigil: 9 toggles
  inkSel: boolean[] = [];      // ink: per-tile selection
  msg = "";
  solved = false;
  private t = 0;

  constructor(ctx: SceneCtx, puzzleId: string) {
    this.ctx = ctx;
    this.puzzle = PUZZLES[puzzleId] ?? PUZZLES.ch2_sigil;
    const p = this.puzzle;
    const seed = seedFor(p.id);
    this.pool = p.words ? shuffled(p.words, seed) : [];
    // Make sure the shuffle isn't already the solution.
    if (p.solution && this.pool.join("|") === p.solution.join("|") && this.pool.length > 1) {
      [this.pool[0], this.pool[1]] = [this.pool[1], this.pool[0]];
    }
    this.grid = p.target ? p.target.map(() => 0) : [];
    this.inkSel = p.tiles ? p.tiles.map(() => false) : [];
  }

  enter(ctx: SceneCtx) {
    this.ctx = ctx;
    this.t = 0;
    // Already solved? Show the solved/log state instead of the puzzle.
    const flag = this.puzzle.flag ?? ("solved_" + this.puzzle.id);
    if (this.ctx.state.flags[flag]) this.solved = true;
  }

  update(dt: number) {
    this.t += dt;
    const inp = this.ctx.input;
    const p = this.puzzle;

    if (this.solved) {
      if (inp.justPressed("confirm") || this.t > 4) this.ctx.game.pop();
      return;
    }
    if (inp.justPressed("cancel")) {
      // In grammar, X undoes the last placed word; with an empty board it leaves.
      if (p.kind === "grammar" && this.placed.length > 0) {
        this.pool.push(this.placed.pop()!);
        this.sel = Math.max(0, this.placed.length - 1);
      } else {
        this.ctx.game.pop();
      }
      return;
    }

    if (p.kind === "riddle") {
      const n = p.options?.length ?? 0;
      if (inp.repeat("up", dt)) this.sel = (this.sel + n - 1) % n;
      if (inp.repeat("down", dt)) this.sel = (this.sel + 1) % n;
      if (inp.justPressed("confirm")) {
        if (this.sel === p.answer) this.win();
        else { this.msg = "The lamp flickers. That is not it. Think in margins."; playSfx("cancel"); }
      }
      return;
    }

    if (p.kind === "grammar") {
      const sol = p.solution ?? [];
      if (inp.repeat("left", dt) && this.placed.length > 0) this.sel = Math.max(0, this.sel - 1);
      if (inp.repeat("right", dt) && this.placed.length > 0) this.sel = Math.min(this.placed.length - 1, this.sel + 1);
      // Swapping needs two placed words; on an empty board it wrote a hole into the list.
      if ((inp.justPressed("up") || inp.justPressed("down")) && this.placed.length > 1) {
        // cycle the word under the cursor through the remaining pool letters? no —
        // swap placed words with the next pool word for fine correction.
        const dir = inp.justPressed("down") ? 1 : -1;
        const i = this.sel;
        const j = (i + dir + this.placed.length) % this.placed.length;
        [this.placed[i], this.placed[j]] = [this.placed[j], this.placed[i]];
      }
      if (inp.justPressed("confirm")) {
        if (this.placed.length < sol.length && this.pool.length > 0) {
          this.placed.push(this.pool.shift()!);
          this.sel = this.placed.length - 1;
          playSfx("confirm");
        } else if (this.placed.length === sol.length) {
          if (this.placed.join(" ") === sol.join(" ")) this.win();
          else { this.msg = "The sentence refuses. The Margin is patient. Try another order."; playSfx("cancel"); }
        }
      }
      return;
    }

    if (p.kind === "sigil") {
      const n = p.target?.length ?? 9;
      if (inp.repeat("up", dt)) this.sel = (this.sel + 6) % 9;   // -3 mod 9
      if (inp.repeat("down", dt)) this.sel = (this.sel + 3) % 9;
      if (inp.repeat("left", dt)) this.sel = (this.sel + 8) % 9; // -1 mod 9
      if (inp.repeat("right", dt)) this.sel = (this.sel + 1) % 9;
      if (inp.justPressed("confirm")) {
        this.grid[this.sel] = this.grid[this.sel] ? 0 : 1;
        playSfx("confirm");
        if (this.grid.every((v, i) => v === p.target![i])) this.win();
      }
      return;
    }

    if (p.kind === "ink") {
      const n = p.tiles?.length ?? 0;
      if (inp.repeat("up", dt)) this.sel = (this.sel + n - 1) % n;
      if (inp.repeat("down", dt)) this.sel = (this.sel + 1) % n;
      if (inp.justPressed("confirm")) {
        this.inkSel[this.sel] = !this.inkSel[this.sel];
        playSfx("confirm");
        const want = new Set(p.inkAnswer ?? []);
        const got = new Set(this.inkSel.map((v, i) => (v ? i : -1)).filter(i => i >= 0));
        if (got.size === want.size && [...got].every(i => want.has(i))) this.win();
      }
      return;
    }
  }

  private win() {
    this.solved = true;
    this.t = 0;
    const p = this.puzzle;
    const s = this.ctx.state;
    const flag = p.flag ?? ("solved_" + p.id);
    if (!s.flags[flag]) {
      s.flags[flag] = true;
      s.embers = (s.embers ?? 0) + (p.embers ?? 0);
      if (p.item) s.inventory[p.item] = (s.inventory[p.item] ?? 0) + 1;
      trackMechanic(s, "puzzle:" + p.id);
      saveGame(s);
    }
    playSfx("victory");
  }

  draw(g: CanvasRenderingContext2D) {
    const p = this.puzzle;
    g.fillStyle = "#0a0a10";
    g.fillRect(0, 0, 240, 240);
    drawText(g, p.title.toUpperCase(), Math.max(4, 120 - textWidth(p.title.toUpperCase()) / 2), 10, "#ffd75e");

    // Prompt (wrapped, small).
    const lines = wrapText(p.prompt, 38);
    lines.forEach((l, i) => drawText(g, l, 8, 24 + i * 10, "#9a9aa8"));
    let y = 24 + lines.length * 10 + 8;

    if (this.solved) {
      drawText(g, "SOLVED.", 12, y + 8, "#6da84f");
      if (p.lore) wrapText(p.lore, 38).forEach((l, i) => drawText(g, l, 8, y + 22 + i * 10, "#c8c8d4"));
      drawText(g, p.embers ? `+${p.embers} EMBERS` : (p.item ? "+1 " + p.item.toUpperCase() : "+1 MEMORY"), 8, y + 22 + (p.lore ? wrapText(p.lore, 38).length * 10 : 0) + 8, "#e8b84b");
      drawText(g, "Z: CONTINUE", 84, 226, "#55555f");
      return;
    }

    if (p.kind === "riddle") {
      (p.options ?? []).forEach((o, i) => {
        const sel = i === this.sel;
        drawText(g, (sel ? "> " : "  ") + o, 16, y + i * 14, sel ? "#ffd75e" : "#c8c8d4");
      });
      y += (p.options?.length ?? 0) * 14 + 10;
    }

    if (p.kind === "grammar") {
      // Slots row.
      const sol = p.solution ?? [];
      const slotW = 40;
      const startX = Math.max(4, 120 - (sol.length * slotW) / 2);
      sol.forEach((_, i) => {
        const x = startX + i * slotW;
        g.fillStyle = i === this.sel && this.placed.length > 0 ? "#ffd75e" : "#22222c";
        g.fillRect(x, y, slotW - 4, 14);
        if (this.placed[i]) drawText(g, this.placed[i], x + 2, y + 4, i === this.sel ? "#0a0a10" : "#c8c8d4");
      });
      y += 22;
      // Pool row.
      drawText(g, "POOL:", 8, y, "#55555f");
      this.pool.forEach((w, i) => {
        drawText(g, w, 8 + (i % 3) * 60, y + 12 + Math.floor(i / 3) * 12, "#c8c8d4");
      });
      y += 12 + Math.ceil(this.pool.length / 3) * 12 + 6;
      drawText(g, "Z:PLACE  X:UNDO  UP/DN:SWAP", 8, y, "#55555f");
      y += 12;
    }

    if (p.kind === "sigil") {
      // Target pattern (small, top-right of the puzzle area).
      const t = p.target ?? [];
      drawText(g, "TARGET:", 8, y, "#55555f");
      t.forEach((v, i) => {
        const x = 60 + (i % 3) * 10, yy = y + Math.floor(i / 3) * 10;
        g.fillStyle = v ? "#e8b84b" : "#22222c";
        g.fillRect(x, yy, 8, 8);
      });
      // Playable 3x3.
      const gx = 120, gy = y;
      drawText(g, "RE-INK:", 8, gy + 34, "#55555f");
      for (let i = 0; i < 9; i++) {
        const x = gx + (i % 3) * 24, yy = gy + Math.floor(i / 3) * 24;
        g.fillStyle = this.grid[i] ? "#ffd75e" : "#1a1a22";
        g.fillRect(x, yy, 20, 20);
        if (i === this.sel) {
          g.fillStyle = "#c2452d";
          g.fillRect(x - 2, yy - 2, 24, 2); g.fillRect(x - 2, yy + 20, 24, 2);
          g.fillRect(x - 2, yy - 2, 2, 24); g.fillRect(x + 20, yy - 2, 2, 24);
        }
      }
      y = gy + 3 * 24 + 8;
      drawText(g, "ARROWS:MOVE  Z:TOGGLE", 8, y, "#55555f");
      y += 12;
    }

    if (p.kind === "ink") {
      (p.tiles ?? []).forEach((tile, i) => {
        const sel = i === this.sel;
        const on = this.inkSel[i];
        g.fillStyle = on ? "#ffd75e" : "#1a1a22";
        g.fillRect(12, y + i * 16, 12, 12);
        drawText(g, (sel ? "> " : "  ") + tile, 30, y + i * 16 + 2, sel ? "#ffd75e" : on ? "#c8c8d4" : "#55555f");
      });
      y += (p.tiles?.length ?? 0) * 16 + 8;
      drawText(g, "Z:RE-INK  (XED THINGS STAY XED)", 8, y, "#55555f");
      y += 12;
    }

    if (this.msg) {
      wrapText(this.msg, 38).forEach((l, i) => drawText(g, l, 8, 208 + i * 10, "#c2452d"));
    }
    drawText(g, "X: LEAVE", 180, 228, "#3a3a44");
  }
}