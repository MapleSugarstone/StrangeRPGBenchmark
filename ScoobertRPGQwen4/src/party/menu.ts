// Party menu: view stats, swap bench members, craft sigils (ch2+), fuse resonance (ch6).
import type { Scene, SceneCtx } from "../core/scene.ts";
import { drawSprite, drawText, drawBar, wrapText } from "../render.ts";
import { PAL, sprite, type Palette } from "../sprites.ts";
import { CLASSES, statsAtLevel, SKILLS } from "../battle/data.ts";
import { PUZZLES } from "../world/puzzles.ts";
import { MUTTERS } from "../story/voices.ts";
import { QUESTS, questStatus, fragmentsFound } from "../story/quests.ts";
import type { PartyMember } from "../core/state.ts";

const TABS: Tab[] = ["party", "sigils", "fusion", "log"];

type Tab = "party" | "sigils" | "fusion" | "log";

const SIGIL_RECIPES: { a: string; b: string; out: string; name: string }[] = [
  { a: "glyph_a", b: "glyph_b", out: "sigil_ward", name: "Ward Sigil" },
  { a: "glyph_a", b: "glyph_c", out: "sigil_flare", name: "Flare Sigil" },
  { a: "glyph_b", b: "glyph_c", out: "sigil_anchor", name: "Anchor Sigil" },
];

const FUSION_RECIPES: { sigil: string; concept: string; out: string; name: string; desc: string }[] = [
  { sigil: "sigil_ward", concept: "void", out: "res_nullward", name: "Null-Ward", desc: "Absorb one concept-hit" },
  { sigil: "sigil_flare", concept: "echo", out: "res_dawnchorus", name: "Dawn Chorus", desc: "Full party heal" },
  { sigil: "sigil_anchor", concept: "light", out: "res_homegrav", name: "Gravity of Home", desc: "Guaranteed first strike" },
];

// Concepts a fusion can need; battle teaches each one (see BattleScene.resolveAction).
export const FUSION_CONCEPTS: string[] = FUSION_RECIPES.map(r => r.concept);

export function palForMember(id: string): Palette {
  const map: Record<string, Palette> = {
    wren: PAL.wren, mote: PAL.mote, ves: PAL.ves, osk: PAL.osk,
    null7: PAL.null7, chorus: PAL.chorus, echo_sun: PAL.radiant,
    quill: PAL.null7, unwritten_king: PAL.radiant,
  };
  return map[id] ?? PAL.wren;
}

export class MenuScene implements Scene {
  ctx!: SceneCtx;
  tab: Tab = "party";
  sel = 0;
  private msg = "";
  private msgT = 0;

  constructor(ctx: SceneCtx, initialTab: Tab = "party") {
    this.ctx = ctx;
    this.tab = initialTab;
  }

  enter(ctx: SceneCtx) { this.ctx = ctx; }

  update(dt: number) {
    this.msgT = Math.max(0, this.msgT - dt);
    const inp = this.ctx.input;
    const s = this.ctx.state;

    if (inp.repeat("left", dt)) this.tab = TABS[(TABS.indexOf(this.tab) + TABS.length - 1) % TABS.length];
    if (inp.repeat("right", dt)) this.tab = TABS[(TABS.indexOf(this.tab) + 1) % TABS.length];
    if (inp.repeat("up", dt)) this.sel = Math.max(0, this.sel - 1);
    if (inp.repeat("down", dt)) this.sel = this.sel + 1;

    if (inp.justPressed("cancel")) { this.ctx.game.pop(); return; }

    if (inp.justPressed("confirm")) {
      if (this.tab === "party") this.trySwap();
      else if (this.tab === "sigils") this.tryCraft();
      else if (this.tab === "fusion") this.tryFuse();
      else { this.msg = "THE MARGIN REMEMBERS YOUR EDITS"; this.msgT = 2; }
    }
  }

  private listLength(): number {
    const s = this.ctx.state;
    if (this.tab === "party") return s.party.length + Math.max(0, s.bench.length);
    if (this.tab === "sigils") return SIGIL_RECIPES.length;
    if (this.tab === "log") return 1 + QUESTS.length + Object.keys(PUZZLES).length; // embers + quests + puzzles
    return FUSION_RECIPES.length;
  }

  private trySwap() {
    const s = this.ctx.state;
    const total = s.party.length + s.bench.length;
    if (this.sel < s.party.length) {
      if (s.party.length > 1) {
        const out = s.party.splice(this.sel, 1)[0];
        s.bench.push(out.id);
        // Save level to rosterLevels when benched
        s.rosterLevels[out.id] = { level: out.level, xp: out.xp };
        this.msg = `${out.name} rests`;
        this.msgT = 2;
        this.sel = Math.min(this.sel, s.party.length - 1);
      }
    } else {
      const benchIdx = this.sel - s.party.length;
      const id = s.bench[benchIdx];
      if (s.party.length < 3) {
        s.bench.splice(benchIdx, 1);
        const member = s.roster.find(r => r === id);
        if (member) {
          const lvl = s.rosterLevels[id] ?? { level: 1, xp: 0 };
          s.party.push({ id, name: nameFor(id), classId: classFor(id), level: lvl.level, xp: lvl.xp, hp: 99, mp: 99 });
        }
        this.msg = `${nameFor(id)} joins!`;
        this.msgT = 2;
      } else {
        this.msg = "Party full (3)";
        this.msgT = 2;
      }
    }
  }

  private tryCraft() {
    const s = this.ctx.state;
    const r = SIGIL_RECIPES[this.sel];
    if (!r) return;
    const haveA = (s.inventory[r.a] ?? 0) > 0;
    const haveB = (s.inventory[r.b] ?? 0) > 0;
    if (haveA && haveB) {
      s.inventory[r.a]--; s.inventory[r.b]--;
      s.sigils.push(r.out);
      s.flags["crafted_first_sigil"] = true; // gates Ves's recruitment in ch2
      this.msg = `Crafted ${r.name}!`;
      this.msgT = 2;
    } else {
      this.msg = `Need ${r.a} + ${r.b}`;
      this.msgT = 2;
    }
  }

  private tryFuse() {
    const s = this.ctx.state;
    const r = FUSION_RECIPES[this.sel];
    if (!r) return;
    if ((s.sigils ?? []).includes(r.sigil) && s.flags["concept_" + r.concept]) {
      s.sigils = s.sigils.filter(x => x !== r.sigil);
      s.flags["fuse_" + r.out] = true;
      this.msg = `RESONANCE: ${r.name}!`;
      this.msgT = 3;
    } else {
      this.msg = `Need ${r.sigil} + ${r.concept} concept`;
      this.msgT = 2;
    }
  }

  draw(g: CanvasRenderingContext2D) {
    const s = this.ctx.state;
    g.fillStyle = "#07070d";
    g.fillRect(0, 0, 240, 240);
    const tabs: Tab[] = TABS;
    tabs.forEach((t, i) => {
      drawText(g, t.toUpperCase(), 8 + i * 58, 6, t === this.tab ? "#ffd75e" : "#55555f");
    });
    g.fillStyle = "#2a2a33";
    g.fillRect(0, 14, 240, 1);

    const n = this.listLength();
    for (let i = 0; i < Math.min(n, 8); i++) {
      const y = 22 + i * 24;
      const sel = i === this.sel;
      if (this.tab === "log") {
        const ids = Object.keys(PUZZLES);
        if (i === 0) {
          drawText(g, `EMBERS: ${s.embers ?? 0}`, 8, y, sel ? "#ffd75e" : "#e8b84b");
          drawText(g, s.act >= 2 ? "ACT II" : "ACT I", 170, y, "#55555f");
        } else if (i <= QUESTS.length) {
          // Side Quests log: status mark + name + fragment progress.
          const q = QUESTS[i - 1];
          const st = questStatus(s.flags, q);
          const mark = st === "done" ? "X" : st === "active" ? ">" : "-";
          const col = st === "done" ? "#6da84f" : st === "active" ? "#ffd75e" : "#55555f";
          drawText(g, `${mark} ${q.name}`, 8, y, sel ? "#ffd75e" : col);
          if (st === "active") drawText(g, `${fragmentsFound(s.flags, q.id)}/${q.total}`, 168, y, "#55555f");
        } else {
          const p = PUZZLES[ids[i - 1 - QUESTS.length]];
          const done = !!s.flags[p.flag ?? ("solved_" + p.id)];
          drawText(g, (done ? "X " : "- ") + p.title, 8, y, sel ? "#ffd75e" : done ? "#6da84f" : "#55555f");
          drawText(g, p.kind.toUpperCase(), 170, y, "#3a3a44");
        }
      } else if (this.tab === "party") {
        const inParty = i < s.party.length;
        const id = inParty ? s.party[i].id : s.bench[i - s.party.length];
        const pal = palForMember(id);
        drawSprite(g, sprite("hero", id, pal), pal, 8, y, 2);
        const lvl = inParty ? s.party[i].level : levelFor(s, id);
        const hp = inParty ? s.party[i].hp : statsAtLevel(CLASSES[classFor(id)], lvl).hp;
        const maxHp = statsAtLevel(CLASSES[classFor(id)], lvl).hp;
        drawText(g, `${nameFor(id)} LV${lvl}`, 30, y, sel ? "#ffd75e" : "#c8c8d4");
        drawBar(g, 30, y + 7, 60, 3, hp / maxHp, "#6da84f");
        drawText(g, inParty ? "ACTIVE" : "BENCH", 150, y, inParty ? "#6da84f" : "#55555f");
      } else if (this.tab === "sigils") {
        const r = SIGIL_RECIPES[i];
        drawSprite(g, sprite("sigil", r.out, PAL.sigil), PAL.sigil, 8, y, 2);
        drawText(g, `${r.name}: ${r.a}+${r.b}`, 30, y, sel ? "#ffd75e" : "#c8c8d4");
        const have = (s.inventory[r.a] ?? 0) > 0 && (s.inventory[r.b] ?? 0) > 0;
        drawText(g, have ? "READY" : "MISSING", 170, y, have ? "#6da84f" : "#c2452d");
      } else {
        const r = FUSION_RECIPES[i];
        const done = s.flags["fuse_" + r.out];
        drawSprite(g, sprite("sigil", r.out, PAL.radiant), PAL.radiant, 8, y, 2);
        drawText(g, r.name, 30, y, sel ? "#ffd75e" : done ? "#ffd75e" : "#c8c8d4");
        drawText(g, r.desc, 30, y + 8, "#55555f");
        const ready = (s.sigils ?? []).includes(r.sigil) && !!s.flags["concept_" + r.concept];
        drawText(g, done ? "FUSED" : ready ? "READY" : "MISSING", 170, y, done ? "#ffd75e" : ready ? "#6da84f" : "#c2452d");
        drawText(g, `${r.concept.toUpperCase()}: ${s.flags["concept_" + r.concept] ? "KNOWN" : "UNKNOWN"}`, 170, y + 8, "#55555f");
      }
    }
    if (this.tab === "fusion" && this.msgT <= 0) {
      drawText(g, "LAND A SKILL ON A FOE TO LEARN ITS CONCEPT.", 8, 204, "#7a7a88");
    }

    // Character Voices: the selected party member's rotating camp mutter.
    if (this.tab === "party" && this.msgT <= 0 && s.party.length + s.bench.length > 0) {
      const inParty = this.sel < s.party.length;
      const id = inParty ? s.party[this.sel].id : s.bench[this.sel - s.party.length];
      const mut = MUTTERS[id];
      if (mut) {
        const line = mut[Math.floor(Date.now() / 4000) % mut.length];
        wrapText(line, 42).slice(0, 2).forEach((ln, k) =>
          drawText(g, ln, 8, 204 + k * 8, "#7a7a88"));
      }
    }
    if (this.msgT > 0) drawText(g, this.msg, 8, 218, "#ffd75e");
    drawText(g, "Z:OK X:BACK", 150, 230, "#55555f");
  }
}

export function nameFor(id: string): string {
  const map: Record<string, string> = {
    wren: "Wren", mote: "Vesper", ves: "Halix", osk: "Osk",
    null7: "NULL-7", chorus: "Ninth Bell", echo_sun: "Seed's Echo",
    quill: "Tacet", unwritten_king: "Ledger-King",
  };
  return map[id] ?? id;
}

export function classFor(id: string): string {
  const map: Record<string, string> = {
    wren: "Lamplighter", mote: "Blinker", ves: "Warden", osk: "Anchor",
    null7: "Reaver", chorus: "Weaver", echo_sun: "Radiant",
    quill: "Errata", unwritten_king: "Indexer",
  };
  return map[id] ?? "Lamplighter";
}

function levelFor(s: { roster: string[]; rosterLevels: Record<string, { level: number; xp: number }>; flags: Record<string, boolean> }, id: string): number {
  // Use tracked level from rosterLevels
  const entry = s.rosterLevels[id];
  return entry?.level ?? 1;
}