// Dialogue overlay scene: draws the in-square dialogue box over whatever is below.
import type { Scene, SceneCtx } from "../core/scene.ts";
import { drawSprite, drawText, wrapText, textWidth } from "../render.ts";
import { sprite, PAL, type Palette } from "../sprites.ts";
import { startDialogue, advanceText, confirmBeat, moveChoice, pickChoice, currentBeat, resolveScript, type DialogueRuntime, type Script } from "./dialogue.ts";
import { trackTalk, trackChoice } from "../core/telemetry.ts";

export interface DialogueResult {
  flags: string[];
  items: string[];
  joins: string[];
  battle?: { group: string[]; boss?: string; winFlag?: string; onWin?: string };
  heal?: boolean;
  chapterEnd?: boolean;
}

export class DialogueScene implements Scene {
  ctx!: SceneCtx;
  rt: DialogueRuntime;
  result: DialogueResult = { flags: [], items: [], joins: [] };
  private script: Script;
  private onDone: (r: DialogueResult) => void;
  private anim = 0;

  constructor(script: Script, onDone: (r: DialogueResult) => void) {
    this.script = script;
    this.rt = startDialogue(script);
    this.onDone = onDone;
  }

  enter(ctx: SceneCtx) {
    this.ctx = ctx;
    trackTalk(ctx.state);
    // Resolve req-gated beats/choices against live state, then restart the runtime.
    const s = ctx.state;
    this.rt = startDialogue(resolveScript(this.script, {
      flags: s.flags, chapter: s.chapter, inventory: s.inventory, roster: s.roster,
    }));
  }

  update(dt: number) {
    this.anim += dt;
    const inp = this.ctx.input;
    const b = currentBeat(this.rt);
    if (!b) { this.finish(); return; }

    // typewriter
    if (!this.rt.choosing) advanceText(this.rt, 3);

    if (this.rt.choosing && b.choices) {
      if (inp.repeat("up", dt)) moveChoice(this.rt, -1);
      if (inp.repeat("down", dt)) moveChoice(this.rt, 1);
      if (inp.justPressed("confirm")) {
        trackChoice(this.ctx.state);
        const c = pickChoice(this.rt);
        if (c) {
          if (c.setFlag) this.result.flags.push(c.setFlag);
          if (c.effect === "heal") this.result.heal = true;
        }
      }
      return;
    }

    if (inp.justPressed("confirm")) {
      const r = confirmBeat(this.rt);
      // apply effects of the beat we just left
      this.applyBeat(b);
      if (r === "end") this.finish();
    }
  }

  private applyBeat(b: ReturnType<typeof currentBeat> | null) {
    if (!b) return;
    if (b.setFlag) this.result.flags.push(b.setFlag);
    if (b.giveItem) this.result.items.push(b.giveItem);
    if (b.partyJoin) this.result.joins.push(b.partyJoin);
    if (b.battle) this.result.battle = b.battle;
    if (b.heal) this.result.heal = true;
    if (b.chapterEnd) this.result.chapterEnd = true;
  }

  private finish() {
    this.applyBeat(currentBeat(this.rt) ?? null);
    this.onDone(this.result);
  }

  draw(g: CanvasRenderingContext2D) {
    const b = currentBeat(this.rt);
    if (!b) return;
    const text = b.text ?? "";
    const shown = text.slice(0, this.rt.charIndex);
    const lines = wrapText(shown, 38);

    // box
    const boxH = 64;
    const boxY = 240 - boxH;
    g.fillStyle = "#0a0a12";
    g.fillRect(0, boxY, 240, boxH);
    g.fillStyle = "#e8e8f0";
    g.fillRect(0, boxY, 240, 1);
    g.fillRect(0, 239, 240, 1);

    // portrait
    if (b.portrait) {
      const pal = portraitPalette(b.portrait);
      drawSprite(g, sprite(b.portrait.startsWith("foe") ? "creature" : "npc", b.portrait, pal), pal, 6, boxY + 6, 2);
    }

    // name
    if (b.who) drawText(g, b.who, b.portrait ? 30 : 6, boxY + 5, "#ffd75e");

    // text (hidden while a choice is open so the options stay readable)
    const tx = b.portrait ? 30 : 6;
    if (!this.rt.choosing) {
      lines.slice(0, 4).forEach((ln, i) => drawText(g, ln, tx, boxY + 14 + i * 7, "#e8e8f0"));
    }

    // blink advance arrow
    if (!this.rt.choosing && this.rt.charIndex >= text.length && Math.floor(this.anim * 2) % 2 === 0) {
      drawText(g, "!", 230, boxY + boxH - 9, "#ffd75e");
    }

    // choices
    if (this.rt.choosing && b.choices) {
      b.choices.forEach((c, i) => {
        const sel = i === this.rt.choiceIndex;
        drawText(g, (sel ? "> " : "  ") + c.text, 10, boxY + 16 + i * 12, sel ? "#ffd75e" : "#9a9aa8");
      });
    }
  }
}

export function portraitPalette(id: string): Palette {
  const map: Record<string, Palette> = {
    wren: PAL.wren, mote: PAL.mote, ves: PAL.ves, osk: PAL.osk,
    null7: PAL.null7, chorus: PAL.chorus, echo_sun: PAL.radiant,
    quill: PAL.null7, unwritten_king: PAL.radiant,
    mayor: PAL.ves, shrine_echo: PAL.mote, fold_keeper: PAL.chorus, npc: PAL.npc,
  };
  return map[id] ?? PAL.npc;
}