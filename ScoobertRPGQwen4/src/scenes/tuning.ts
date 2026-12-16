// Lamp Tuning: a Margin lamp-post minigame. A 5-note sequence plays from the
// lamp; the player replays it on 3 dials (up/down cycles pitch, confirm sets).
// Success re-inks the area, pays Embers, and opens the lamp for fast travel.
// Uses the music engine's note synth so it sounds like the game.
import type { Scene, SceneCtx } from "../core/scene.ts";
import { drawText } from "../render.ts";
import { getSequencer } from "../audio/music.ts";
import { saveGame } from "../core/state.ts";
import { trackMechanic } from "../core/telemetry.ts";

// Pentatonic-ish dial pitches (A minor pentatonic, two octaves-ish).
const DIAL_NOTES = [57, 60, 62, 64, 67, 69, 72]; // A C D E G A C
const SEQ_LEN = 3; // one note per dial: the lamp sings, the player replays.

function seedFor(lampId: string): number {
  let h = 2166136261;
  for (let i = 0; i < lampId.length; i++) { h ^= lampId.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0 || 1;
}

function makeSeq(lampId: string): number[] {
  let x = seedFor(lampId);
  const out: number[] = [];
  let prev = -1;
  for (let i = 0; i < SEQ_LEN; i++) {
    // xorshift, then avoid immediate repeats so the melody is singable
    x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0;
    let n = x % DIAL_NOTES.length;
    if (n === prev) n = (n + 1) % DIAL_NOTES.length;
    out.push(n);
    prev = n;
  }
  return out;
}

export class TuningScene implements Scene {
  ctx!: SceneCtx;
  lampId: string;
  seq: number[];
  dials: number[] = [0, 0, 0];
  sel = 0;
  phase: "listen" | "input" | "success" | "fail" = "listen";
  private t = 0;
  private listenIdx = -1;
  private msg = "";
  private paid = false;

  constructor(ctx: SceneCtx, lampId: string) {
    this.ctx = ctx;
    this.lampId = lampId;
    this.seq = makeSeq(lampId);
  }

  enter(ctx: SceneCtx) { this.ctx = ctx; this.phase = "listen"; this.t = 0; this.listenIdx = -1; }

  update(dt: number) {
    this.t += dt;
    const inp = this.ctx.input;

    if (inp.justPressed("cancel")) { this.ctx.game.pop(); return; }

    if (this.phase === "listen") {
      // Play the sequence one note per 0.55s, highlighting the dial.
      const idx = Math.floor(this.t / 0.55);
      if (idx < SEQ_LEN) {
        if (idx !== this.listenIdx) {
          this.listenIdx = idx;
          this.sel = idx % 3;
          getSequencer().blip(DIAL_NOTES[this.seq[idx]], "triangle", 0.3, 0.4);
        }
      } else {
        this.phase = "input";
        this.msg = "YOUR TURN. UP/DOWN TUNE. Z SETS.";
      }
      return;
    }

    if (this.phase === "input") {
      if (inp.repeat("left", dt)) this.sel = (this.sel + 2) % 3;
      if (inp.repeat("right", dt)) this.sel = (this.sel + 1) % 3;
      if (inp.justPressed("up")) { this.dials[this.sel] = (this.dials[this.sel] + 1) % DIAL_NOTES.length; getSequencer().blip(DIAL_NOTES[this.dials[this.sel]], "square", 0.2, 0.15); }
      if (inp.justPressed("down")) { this.dials[this.sel] = (this.dials[this.sel] + DIAL_NOTES.length - 1) % DIAL_NOTES.length; getSequencer().blip(DIAL_NOTES[this.dials[this.sel]], "square", 0.2, 0.15); }
      if (inp.justPressed("confirm")) this.check();
      return;
    }

    if (this.phase === "success" || this.phase === "fail") {
      if (inp.justPressed("confirm") || this.t > 3) {
        if (this.phase === "success") { this.ctx.game.pop(); return; }
        this.phase = "listen"; this.t = 0; this.listenIdx = -1; this.msg = "";
      }
      return;
    }
  }

  // Z rings the lamp: compare all three dials against the sequence.
  private check() {
    const ok = this.dials.every((d, i) => d === this.seq[i]);
    if (ok) {
      this.phase = "success";
      this.t = 0;
      const s = this.ctx.state;
      // Embers pay out on a lamp's first tuning only.
      this.paid = !s.flags["tuned_" + this.lampId];
      if (this.paid) s.embers = (s.embers ?? 0) + 2;
      s.flags["tuned_" + this.lampId] = true;
      trackMechanic(s, "lamp_tuning");
      saveGame(s);
      getSequencer().blip(81, "triangle", 0.3, 0.6);
    } else {
      this.phase = "fail";
      this.t = 0;
      getSequencer().blip(45, "sawtooth", 0.15, 0.3);
    }
  }

  draw(g: CanvasRenderingContext2D) {
    const s = this.ctx.state;
    g.fillStyle = "#0a0a10";
    g.fillRect(0, 0, 240, 240);
    drawText(g, "LAMP TUNING", 84, 16, "#ffd75e");
    drawText(g, this.lampId.replace("_", " ").toUpperCase(), 76, 28, "#55555f");

    // The lamp's sequence: shown while listening, hidden (memory!) during input.
    drawText(g, this.phase === "listen" ? "THE LAMP SINGS:" : "REPLAY IT:", 12, 52, "#9a9aa8");
    for (let i = 0; i < SEQ_LEN; i++) {
      const x = 40 + i * 36;
      const on = this.phase === "listen" && this.listenIdx === i;
      g.fillStyle = on ? "#ffd75e" : "#22222c";
      g.fillRect(x, 64, 28, 20);
      if (this.phase === "listen") {
        drawText(g, String(this.seq[i] + 1), x + 10, 70, on ? "#0a0a10" : "#55555f");
      } else {
        drawText(g, "?", x + 11, 70, "#55555f");
      }
    }

    // The three dials.
    drawText(g, "YOUR DIALS:", 12, 100, "#9a9aa8");
    for (let i = 0; i < 3; i++) {
      const x = 40 + i * 60;
      const sel = i === this.sel && this.phase === "input";
      g.fillStyle = sel ? "#ffd75e" : "#2a2a33";
      g.fillRect(x, 112, 44, 34);
      drawText(g, String(this.dials[i] + 1), x + 18, 122, sel ? "#0a0a10" : "#c8c8d4");
      if (sel) drawText(g, "V", x + 18, 150, "#ffd75e");
    }

    // Ember balance + status line.
    drawText(g, `EMBERS: ${s.embers ?? 0}`, 12, 180, "#e8b84b");
    if (this.phase === "success") {
      drawText(g, this.paid ? "THE LAMP REMEMBERS. +2 EMBERS." : "THE LAMP REMEMBERS.", 40, 200, "#6da84f");
      drawText(g, "Z: CONTINUE", 84, 214, "#55555f");
    } else if (this.phase === "fail") {
      drawText(g, "THE LAMP DIMS. NO PENALTY. TRY AGAIN.", 24, 200, "#c2452d");
      drawText(g, "Z: RE-LISTEN", 84, 214, "#55555f");
    } else if (this.msg) {
      drawText(g, this.msg, 12, 200, "#9a9aa8");
    }
    drawText(g, "X: CANCEL", 170, 228, "#3a3a44");
  }
}