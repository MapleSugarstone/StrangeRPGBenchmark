// Battle scene: renders and animates battles using the pure engine.
// Owns the interactive combat loop: the strike-timing bar (Press Action),
// poise meters, reaction/stagger flares, and the hit juice (shake, flash,
// floating numbers). The engine stays pure; all feel lives here.
import type { Scene, SceneCtx } from "../core/scene.ts";
import { drawSprite, drawText, drawBar, vignette } from "../render.ts";
import { sprite, PAL, type Palette } from "../sprites.ts";
import { enemyPalette, SIGIL_ITEMS, SKILLS, REACTIONS } from "./data.ts";
import {
  startBattle, startBossBattle, beginRound, runOneTurn, aiAction, livingFoes, livingParty, hasStatus,
  type BattleState, type Combatant, type BattleAction, type TimingGrade,
} from "./engine.ts";
import { ENEMIES } from "./data.ts";
import type { PartyMember } from "../core/state.ts";
import { trackBattle, trackDeath } from "../core/telemetry.ts";
import { playSfx, type SfxName } from "../audio/sfx.ts";
import { BARK_CRIT, BARK_LOW } from "../story/voices.ts";
import { FUSION_CONCEPTS } from "../party/menu.ts";

type Phase = "menu" | "targeting" | "timing" | "anim" | "done";

interface MenuEntry {
  label: string;
  kind: "attack" | "skill" | "item" | "guard" | "flee";
  skillId?: string;
  itemId?: string;
  disabled?: boolean;
}

export interface BattleOutcome {
  result: "win" | "lose" | "flee";
  party: PartyMember[];
  drops: string[];
  items: Record<string, number>;
  sigils: string[];   // sigils remaining after the battle (used ones are consumed)
}

// Strike-timing geometry (bar is drawn at the bottom; marker ping-pongs 0..1).
const TIMING_SPEED = 1.25;      // sweeps per second
const PERFECT_HALF = 0.055;     // half-width of the perfect zone around centre
const GOOD_HALF = 0.16;         // half-width of the good zone
const TIMING_TIMEOUT = 3.2;     // auto-capture as "ok" if the player never presses

interface Flare { text: string; t: number; max: number; color: string; }

// The item menu lists only items a regular enemy drops. Key items (boss drops) and
// chest-only items can't be replaced, so a fight never offers to spend them.
const REFILLABLE = new Set(
  Object.values(ENEMIES).filter(d => d.kind !== "boss").flatMap(d => d.drops.map(x => x.id)),
);

export class BattleScene implements Scene {
  ctx!: SceneCtx;
  bs: BattleState;
  phase: Phase = "menu";
  private roundOrder: Combatant[] = [];   // speed-ordered actors for this round
  private turnIdx = 0;                    // index into roundOrder
  menuIndex = 0;
  targetIndex = 0;
  pendingAction: BattleAction | null = null;
  floatTexts: { text: string; x: number; y: number; t: number; color: string }[] = [];
  private flares: Flare[] = [];
  private msg = "";
  private onDone: (o: BattleOutcome) => void;
  private stanceBonus = false;
  private swapUsed = false;
  private animTimer = 0;

  // --- combat-loop juice state ---
  private timingPos = 0;
  private timingDir = 1;
  private timingT = 0;
  private shakeT = 0;
  private shakeMag = 0;
  private foeFlash: number[] = [];
  private partyFlash: number[] = [];

  constructor(
    ctx: SceneCtx,
    partyInput: PartyMember[],
    group: string[],
    onDone: (o: BattleOutcome) => void,
    opts?: { boss?: string },
  ) {
    this.ctx = ctx;
    this.onDone = onDone;
    const seed = (Date.now() ^ (ctx.state.chapter * 7919) ^ (ctx.state.telemetry.battles * 104729)) >>> 0 || 7;
    // Sigils are usable as one-shot battle items; resonance fusions add a
    // stronger one-shot version of their base sigil.
    const sigils = [...ctx.state.sigils];
    for (const res of ["res_nullward", "res_dawnchorus", "res_homegrav"]) {
      if (ctx.state.flags["fuse_" + res]) sigils.push(res);
    }
    this.bs = opts?.boss
      ? startBossBattle(partyInput.map(toPartyInput), opts.boss, seed, ctx.state.inventory, sigils)
      : startBattle(partyInput.map(toPartyInput), group, seed, ctx.state.inventory, sigils);
    this.foeFlash = this.bs.foes.map(() => 0);
    this.partyFlash = this.bs.party.map(() => 0);
    trackBattle(ctx.state);
    this.startRound();
  }

  enter(ctx: SceneCtx) { this.ctx = ctx; }

  // --- Round / turn flow ---

  private startRound() {
    this.roundOrder = beginRound(this.bs);
    this.turnIdx = 0;
    this.phase = "menu";
    this.menuIndex = 0;
    this.swapUsed = false;
    this.stanceBonus = false;
    this.pendingAction = null;
    this.msg = `Round ${this.bs.round}`;
    this.advanceTurn();
  }

  private advanceTurn() {
    // skip dead or absent combatants
    while (this.turnIdx < this.roundOrder.length) {
      const c = this.roundOrder[this.turnIdx];
      if (c.hp > 0) break;
      this.turnIdx++;
    }
    if (this.turnIdx >= this.roundOrder.length || this.bs.over) {
      if (!this.bs.over) this.startRound();
      else this.phase = "done";
      return;
    }
    const actor = this.roundOrder[this.turnIdx];
    if (actor.side === "party") {
      // player picks an action
      this.phase = "menu";
      this.menuIndex = 0;
    } else {
      // foe acts automatically after a short beat
      this.phase = "anim";
      this.animTimer = 0.35;
    }
  }

  private currentActor(): Combatant | null {
    return this.roundOrder[this.turnIdx] ?? null;
  }

  // Does the pending action target foes (attack/skill/anchor sigil) or allies (tonic)?
  private targetsFoes(): boolean {
    if (this.pendingAction?.kind !== "item") return true;
    const sig = this.pendingAction.itemId ? SIGIL_ITEMS[this.pendingAction.itemId] : undefined;
    return !sig || sig.effect === "gravityStun";
  }

  private livingActor(): Combatant | null {
    const a = this.currentActor();
    return a && a.hp > 0 ? a : null;
  }

  // --- Menu entries ---

  private menuEntries(actor: Combatant): MenuEntry[] {
    // Labels are capped so the widest (a sealed skill or a long sigil name +
    // count) still fits the 80px of space right of the menu box at mx=160.
    const cap = (s: string) => (s.length > 15 ? s.slice(0, 14) + "." : s);
    const e: MenuEntry[] = [{ label: "ATTACK", kind: "attack" }];
    // A redaction seals skills: shown, but unselectable.
    const sealed = hasStatus(actor, "locked");
    for (const sid of actor.skills) e.push({ label: cap(sealed ? `${sid.toUpperCase()} (SEALED)` : sid.toUpperCase()), kind: "skill", skillId: sid, disabled: sealed });
    for (const [id, n] of Object.entries(this.bs.items)) {
      if (n > 0 && REFILLABLE.has(id)) e.push({ label: cap(`${id.toUpperCase()} X${n}`), kind: "item", itemId: id });
    }
    // sigils as one-shot items (count duplicates)
    const sigCounts: Record<string, number> = {};
    for (const s of this.bs.sigils) sigCounts[s] = (sigCounts[s] ?? 0) + 1;
    for (const [id, n] of Object.entries(sigCounts)) {
      if (n > 0 && SIGIL_ITEMS[id]) e.push({ label: cap(`${SIGIL_ITEMS[id].name.toUpperCase()} X${n}`), kind: "item", itemId: id });
    }
    e.push({ label: "GUARD", kind: "guard" });
    e.push({ label: "FLEE", kind: "flee" });
    return e;
  }

  // Move the menu cursor, skipping disabled (sealed) entries.
  private moveMenu(entries: MenuEntry[], dir: number): number {
    if (entries.every(e => e.disabled)) return this.menuIndex;
    let i = this.menuIndex;
    for (let n = 0; n < entries.length; n++) {
      i = (i + dir + entries.length) % entries.length;
      if (!entries[i].disabled) return i;
    }
    return this.menuIndex;
  }

  // --- Update ---

  update(dt: number) {
    for (const f of this.floatTexts) f.t -= dt;
    this.floatTexts = this.floatTexts.filter(f => f.t > 0);
    for (const fl of this.flares) fl.t -= dt;
    this.flares = this.flares.filter(fl => fl.t > 0);
    if (this.shakeT > 0) this.shakeT -= dt;
    for (let i = 0; i < this.foeFlash.length; i++) if (this.foeFlash[i] > 0) this.foeFlash[i] -= dt;
    for (let i = 0; i < this.partyFlash.length; i++) if (this.partyFlash[i] > 0) this.partyFlash[i] -= dt;

    if (this.phase === "done") {
      if (this.ctx.input.justPressed("confirm")) this.finish();
      return;
    }

    if (this.phase === "timing") {
      // Sweep the marker; capture on confirm, skip on cancel, auto-"ok" on timeout.
      this.timingT += dt;
      this.timingPos += this.timingDir * TIMING_SPEED * dt;
      if (this.timingPos >= 1) { this.timingPos = 1; this.timingDir = -1; }
      if (this.timingPos <= 0) { this.timingPos = 0; this.timingDir = 1; }
      const inp = this.ctx.input;
      if (inp.justPressed("cancel")) { this.commitTiming("ok"); return; }
      if (inp.justPressed("confirm")) {
        const d = Math.abs(this.timingPos - 0.5);
        this.commitTiming(d <= PERFECT_HALF ? "perfect" : d <= GOOD_HALF ? "good" : "ok");
        return;
      }
      if (this.timingT >= TIMING_TIMEOUT) this.commitTiming("ok");
      return;
    }

    if (this.phase === "anim") {
      this.animTimer -= dt;
      if (this.animTimer > 0) return;
      // foe turn: let the AI choose, then resolve it (with juice).
      const actor = this.currentActor();
      if (!actor) { this.turnIdx++; this.advanceTurn(); return; }
      const action = aiAction(this.bs, actor);
      this.executeFoeTurn(actor, action);
      this.turnIdx++;
      this.advanceTurn();
      return;
    }

    if (this.bs.over) { this.phase = "done"; return; }

    const actor = this.livingActor();
    if (!actor) { this.turnIdx++; this.advanceTurn(); return; }

    const inp = this.ctx.input;

    if (this.phase === "menu") {
      const entries = this.menuEntries(actor);
      if (inp.repeat("up", dt)) { this.menuIndex = this.moveMenu(entries, -1); this.sfx("menuMove"); }
      if (inp.repeat("down", dt)) { this.menuIndex = this.moveMenu(entries, 1); this.sfx("menuMove"); }

      // Stance shift — a learned tactic available from ch2 on (was ch5-only).
      if (inp.justPressed("c") && this.ctx.state.chapter >= 2 && !this.swapUsed) {
        this.swapUsed = true;
        this.stanceBonus = true;
        this.msg = "STANCE SHIFT! +25% this round";
        return;
      }

      if (inp.justPressed("confirm")) {
        const e = entries[this.menuIndex];
        if (e.disabled) { this.msg = "Sealed by a redaction."; this.sfx("cancel"); return; }
        this.sfx("confirm");
        if (e.kind === "attack" || e.kind === "guard" || e.kind === "flee") {
          this.pendingAction = { actorIndex: 0, kind: e.kind };
          if (e.kind === "attack") { this.phase = "targeting"; this.targetIndex = 0; }
          else this.executeTurn();
        } else if (e.kind === "skill") {
          this.pendingAction = { actorIndex: 0, kind: "skill", skillId: e.skillId };
          // Ally-targeted support auto-targets; no targeting phase needed.
          const sk = e.skillId ? SKILLS[e.skillId] : undefined;
          if (sk?.targetAlly) this.executeTurn();
          else { this.phase = "targeting"; this.targetIndex = 0; }
        } else if (e.kind === "item") {
          this.pendingAction = { actorIndex: 0, kind: "item", itemId: e.itemId };
          // Sigils: party-wide / all-foe effects fire immediately; only the
          // Anchor sigil (and healing items) need a chosen target.
          const sig = e.itemId ? SIGIL_ITEMS[e.itemId] : undefined;
          const needsTarget = !sig || sig.effect === "gravityStun";
          if (needsTarget) { this.phase = "targeting"; this.targetIndex = 0; }
          else this.executeTurn();
        }
      }
    } else if (this.phase === "targeting") {
      const foes = livingFoes(this.bs);
      const allies = livingParty(this.bs);
      const sig = this.pendingAction?.kind === "item" && this.pendingAction.itemId
        ? SIGIL_ITEMS[this.pendingAction.itemId] : undefined;
      const targetsFoes = this.pendingAction?.kind !== "item" || sig?.effect === "gravityStun";
      const list = targetsFoes ? foes : allies;
      if (list.length === 0) { this.executeTurn(); return; }
      if (inp.repeat("left", dt))  this.targetIndex = (this.targetIndex + list.length - 1) % list.length;
      if (inp.repeat("right", dt)) this.targetIndex = (this.targetIndex + 1) % list.length;
      // Focus: mark the highlighted foe so the whole party bears down on it
      // (+20% to it, -10% to the others). Persists until the foe falls.
      if (targetsFoes && inp.justPressed("f")) {
        this.bs.focusIndex = list[this.targetIndex];
        this.msg = `FOCUS: ${this.bs.foes[list[this.targetIndex]].name} marked`;
        this.sfx("focus");
      }
      if (inp.justPressed("confirm")) {
        this.pendingAction!.targetIndex = list[this.targetIndex];
        this.sfx("confirm");
        this.beginTimingOrExecute();
      }
      if (inp.justPressed("cancel")) { this.phase = "menu"; this.sfx("cancel"); }
    }
  }

  // After targeting: damaging strikes open the timing bar; everything else
  // (items, ally support, guard) resolves immediately.
  private beginTimingOrExecute() {
    const pa = this.pendingAction;
    if (!pa) return;
    let needsTiming = pa.kind === "attack";
    if (pa.kind === "skill") {
      const sk = pa.skillId ? SKILLS[pa.skillId] : undefined;
      needsTiming = !!sk && sk.power > 0;
    }
    if (needsTiming) {
      this.phase = "timing";
      this.timingPos = 0; this.timingDir = 1; this.timingT = 0;
    } else {
      this.executeTurn();
    }
  }

  private commitTiming(grade: TimingGrade) {
    if (this.pendingAction) this.pendingAction.timing = grade;
    if (grade === "perfect") { this.sfx("timingPerfect"); this.flares.push({ text: "PERFECT", t: 0.6, max: 0.6, color: "#ffd75e" }); }
    else if (grade === "good") this.sfx("timingGood");
    this.executeTurn();
  }

  private sfx(name: SfxName) {
    if (this.ctx.state?.sfxOn) playSfx(name);
  }

  // Resolve a party action, then play the juice: damage numbers, reaction /
  // stagger flares, screen shake, and hit flashes parsed from the engine log.
  private executeTurn() {
    if (!this.pendingAction) return;
    const actor = this.livingActor();
    if (!actor) return;
    // apply ch5 stance bonus as a temporary status
    if (this.stanceBonus && !actor.statuses.some(s => s.id === "atkup")) {
      actor.statuses.push({ id: "atkup", turns: 1 });
      this.stanceBonus = false;
    }
    this.resolveAction(this.pendingAction, actor);
    this.pendingAction = null;
    this.turnIdx++;
    if (this.bs.over) { this.phase = "done"; return; }
    this.advanceTurn();
  }

  // Foe turns resolve the same way, but the action comes from the AI.
  private executeFoeTurn(actor: Combatant, action: BattleAction) {
    this.resolveAction(action, actor);
  }

  // Shared resolver: snapshot -> runOneTurn -> juice from the diff + log.
  private resolveAction(action: BattleAction, actor: Combatant) {
    const foeHpBefore = this.bs.foes.map(f => f.hp);
    const foePoiseBefore = this.bs.foes.map(f => f.poise ?? 0);
    const partyHpBefore = this.bs.party.map(p => p.hp);
    const isSigil = action.kind === "item" && !!action.itemId && action.itemId.startsWith("sigil_");
    const msgs = runOneTurn(this.bs, actor, action);
    this.msg = msgs.slice(-2).join(" ") || "...";

    let anyHit = false, foeHit = false;
    // Floating damage numbers + hit flashes for foes that were struck.
    this.bs.foes.forEach((f, i) => {
      const dmg = Math.max(0, foeHpBefore[i] - f.hp);
      if (dmg > 0) {
        anyHit = true; foeHit = true;
        const x = 40 + i * 64, y = 30;
        this.floatTexts.push({ text: `-${dmg}`, x: x + 4, y: y + 6, t: 0.8, color: f.hp <= 0 ? "#ff8a5e" : "#ffd75e" });
        this.foeFlash[i] = 0.18;
        // poise break: the meter just emptied
        if (foePoiseBefore[i] > 0 && (f.poise ?? 0) === 0) {
          this.flares.push({ text: "POISE BREAK", t: 0.7, max: 0.7, color: "#8ad8ff" });
          this.sfx("poiseBreak");
        }
      }
    });
    this.bs.party.forEach((p, i) => {
      const dmg = Math.max(0, partyHpBefore[i] - p.hp);
      if (dmg > 0) {
        anyHit = true;
        const x = 24 + i * 40, y = 130;
        this.floatTexts.push({ text: `-${dmg}`, x, y: y + 2, t: 0.8, color: "#c2452d" });
        this.partyFlash[i] = 0.18;
        // Character Voices: a member who just crossed the 30% line may bark.
        if (p.hp / p.maxHp < 0.3 && partyHpBefore[i] / p.maxHp >= 0.3) {
          const bark = BARK_LOW[p.id];
          if (bark && Math.random() < 0.25) this.msg = `${this.msg} ${bark}`;
        }
      }
    });

    // A party skill that lands its element on a foe teaches that concept for fusion.
    if (actor.side === "party" && action.kind === "skill" && foeHit) {
      const el = SKILLS[action.skillId ?? ""]?.element;
      const key = "concept_" + el;
      if (el && FUSION_CONCEPTS.includes(el) && !this.ctx.state.flags[key]) {
        this.ctx.state.flags[key] = true;
        this.flares.push({ text: `${el.toUpperCase()} CONCEPT`, t: 1.4, max: 1.4, color: "#b04fd0" });
      }
    }

    // Reaction + stagger flares parsed from the engine log.
    let reaction = false, stagger = false;
    for (const m of msgs) {
      for (const r of REACTIONS) {
        if (m.includes(`${r.name}!`)) {
          this.flares.push({ text: `${r.name}!`, t: 0.9, max: 0.9, color: "#8affc1" });
          reaction = true;
        }
      }
      if (m.includes("STAGGERED")) stagger = true;
    }
    if (reaction) { this.sfx("reaction"); this.shake(0.28, 3); }
    else if (stagger) { this.sfx("stagger"); this.shake(0.25, 2.5); }
    else if (anyHit) {
      this.sfx(isSigil ? "sigil" : action.timing === "perfect" ? "crit" : "hit");
      if (action.timing === "perfect") this.shake(0.2, 2);
      else if (anyHit) this.shake(0.12, 1.2);
    }

    // Character Voices: a party member landing a perfect hit may bark.
    if (actor.side === "party" && action.timing === "perfect" && anyHit) {
      const bark = BARK_CRIT[actor.id];
      if (bark && Math.random() < 0.3) this.msg = `${this.msg} ${bark}`;
    }
  }

  private shake(dur: number, mag: number) {
    if (dur > this.shakeT) { this.shakeT = dur; this.shakeMag = mag; }
  }

  private finish() {
    const out: BattleOutcome = {
      result: this.bs.over === "win" ? "win" : this.bs.over === "flee" ? "flee" : "lose",
      party: this.bs.party.map(c => ({
        id: c.id, name: c.name, classId: classNameFor(c.id),
        level: c.level, xp: c.xp, hp: Math.max(1, c.hp), mp: c.mp,
      })),
      drops: this.bs.drops,
      items: this.bs.items,
      sigils: this.bs.sigils,
    };
    if (out.result === "lose") trackDeath(this.ctx.state);
    this.onDone(out);
  }

  // --- Draw ---

  draw(g: CanvasRenderingContext2D) {
    g.fillStyle = "#07070d";
    g.fillRect(0, 0, 240, 240);

    // Screen shake wraps the battlefield only (menu/message stay readable).
    g.save();
    if (this.shakeT > 0) {
      const m = this.shakeMag * (this.shakeT / 0.28);
      g.translate((Math.random() - 0.5) * 2 * m, (Math.random() - 0.5) * 2 * m);
    }

    // foes
    const targetingFoes = this.phase === "targeting" && this.targetsFoes();
    const selFoe = targetingFoes ? livingFoes(this.bs)[this.targetIndex] : -1;
    this.bs.foes.forEach((f, i) => {
      const x = 40 + i * 64, y = 30;
      const pal = palForEnemy(f);
      drawSprite(g, sprite(f.kind === "boss" ? "boss" : "creature", f.seed, pal), pal, x, y, f.kind === "boss" ? 4 : 3);
      if (this.foeFlash[i] > 0) this.flashBox(g, x, y, f.kind === "boss" ? 32 : 24, f.kind === "boss" ? 32 : 24);
      drawText(g, f.name.slice(0, 12), x - 8, y + (f.kind === "boss" ? 36 : 28), "#c8c8d4");
      drawBar(g, x - 8, y + (f.kind === "boss" ? 43 : 35), 40, 3, f.hp / f.maxHp, f.hp / f.maxHp > 0.4 ? "#6da84f" : "#c2452d");
      // Poise meter: a 2px blue bar under the HP bar (foes with poise only).
      if (f.poiseMax !== undefined && f.poise !== undefined && f.hp > 0) {
        drawBar(g, x - 8, y + (f.kind === "boss" ? 47 : 39), 40, 2, f.poise / f.poiseMax, "#8ad8ff");
      }
      // Staggered: a visible "STAGGER" tag so the burst window reads clearly.
      if ((f.staggered ?? 0) > 0 && f.hp > 0) {
        if (Math.floor(performance.now() / 180) % 2 === 0) drawText(g, "STAGGER", x - 8, y + (f.kind === "boss" ? 51 : 43), "#8ad8ff");
      }
      // Focus marker on the marked foe
      if (this.bs.focusIndex === i && f.hp > 0) drawText(g, "*", x + 2, y - 8, "#ff8a5e");
      // telegraph: winding up a heavy blow
      if (hasStatus(f, "charged") && f.hp > 0) {
        if (Math.floor(performance.now() / 250) % 2 === 0) drawText(g, "!", x + 14, y - 8, "#ffd75e");
      }
      if (targetingFoes && selFoe === i && Math.floor(performance.now() / 200) % 2 === 0) {
        drawText(g, ">", x - 18, y + 8, "#ffd75e");
      }
    });

    // party
    this.bs.party.forEach((p, i) => {
      const x = 24 + i * 40, y = 130;
      const pal = palForMember(p.id);
      drawSprite(g, sprite("hero", p.id, pal), pal, x, y, 2);
      if (this.partyFlash[i] > 0) this.flashBox(g, x, y, 16, 16);
      drawText(g, p.name.slice(0, 6), x - 2, y + 18, "#c8c8d4");
      drawBar(g, x - 2, y + 24, 24, 3, p.hp / p.maxHp, "#6da84f");
      drawBar(g, x - 2, y + 28, 24, 2, p.mp / p.maxMp, "#4f7fae");
      const actor = this.currentActor();
      if (actor === p && this.phase !== "done") drawText(g, "*", x + 12, y - 6, "#ffd75e");
    });

    for (const f of this.floatTexts) {
      drawText(g, f.text, f.x, f.y - (1 - f.t / 0.8) * 12, f.color);
    }
    g.restore();

    // reaction / stagger / perfect flares (centre, pulsing, above the world)
    for (const fl of this.flares) {
      const k = fl.t / fl.max;                 // 1 -> 0
      const scale = 1 + (1 - k) * 0.4;         // grow as it fades
      g.globalAlpha = Math.min(1, k * 2);
      const w = fl.text.length * 5 * scale;
      drawText(g, fl.text, 120 - w / 2, 96 - (1 - k) * 8, fl.color);
      g.globalAlpha = 1;
    }

    // message (44 chars max fits the 240px line at the 5px-per-char advance)
    drawText(g, this.msg.slice(0, 44), 6, 176, "#e8e8f0");

    // telegraph warning: a boss is winding up a heavy blow this round
    const charging = this.bs.foes.find(f => f.hp > 0 && hasStatus(f, "charged"));
    if (charging && this.phase !== "done") {
      if (Math.floor(performance.now() / 300) % 2 === 0) {
        drawText(g, `${charging.name.toUpperCase()} IS GATHERING POWER`, 6, 166, "#ff8a5e");
      }
    }

    // menu / targeting / timing / done overlays
    const actor = this.livingActor();
    if (actor && this.phase === "menu") {
      const entries = this.menuEntries(actor);
      const mx = 160, my = 170, ROW = 7, MAXROWS = 8;
      // Scroll window so the selected entry (and GUARD/FLEE at the bottom)
      // stay visible even when skills + items + sigils overflow the box.
      const start = Math.max(0, Math.min(this.menuIndex - MAXROWS + 1, entries.length - MAXROWS));
      const end = Math.min(entries.length, start + MAXROWS);
      g.fillStyle = "#0a0a12";
      g.fillRect(mx - 6, my - 5, 86, (end - start) * ROW + 6);
      if (start > 0) drawText(g, "^", mx + 74, my - 5, "#9a9aa8");
      for (let i = start; i < end; i++) {
        const color = entries[i].disabled ? "#44444e" : i === this.menuIndex ? "#ffd75e" : "#9a9aa8";
        drawText(g, (i === this.menuIndex ? ">" : " ") + entries[i].label, mx, my + (i - start) * ROW, color);
      }
      if (end < entries.length) drawText(g, "v", mx + 74, my + (end - start - 1) * ROW + ROW, "#9a9aa8");
      if (this.ctx.state.chapter >= 2 && !this.swapUsed) drawText(g, "C: STANCE +25%", 6, 190, "#9a9aa8");
    } else if (this.phase === "targeting") {
      drawText(g, this.targetsFoes() ? "TARGET  F: FOCUS  X: BACK" : "USE ON ALLY  X: BACK", 6, 190, "#9a9aa8");
    } else if (this.phase === "timing") {
      this.drawTimingBar(g);
    } else if (this.phase === "done") {
      const win = this.bs.over === "win";
      drawText(g, win ? "VICTORY!" : this.bs.over === "flee" ? "ESCAPED" : "DEFEAT...", 90, 200, win ? "#ffd75e" : "#c2452d");
      drawText(g, "PRESS Z", 100, 212, "#9a9aa8");
    }

    // light dithered vignette to frame the fight
    vignette(g, 0.33);
  }

  // The Press Action bar: a sweeping marker over good/perfect zones. Capture
  // with Z to grade the strike; X skips for a neutral "ok".
  private drawTimingBar(g: CanvasRenderingContext2D) {
    const bx = 20, by = 196, bw = 200, bh = 8;
    g.fillStyle = "#0a0a12";
    g.fillRect(bx - 2, by - 2, bw + 4, bh + 4);
    // good zone (centre +/- GOOD_HALF) and perfect zone (centre +/- PERFECT_HALF)
    const goodX = bx + (0.5 - GOOD_HALF) * bw, goodW = GOOD_HALF * 2 * bw;
    const perfX = bx + (0.5 - PERFECT_HALF) * bw, perfW = PERFECT_HALF * 2 * bw;
    g.fillStyle = "#3a3a20"; g.fillRect(goodX, by, goodW, bh);
    g.fillStyle = "#7a6a20"; g.fillRect(perfX, by, perfW, bh);
    g.fillStyle = "#1a1a22"; g.fillRect(bx, by, bw, 1); g.fillRect(bx, by + bh - 1, bw, 1);
    // marker
    const mx = bx + this.timingPos * bw;
    g.fillStyle = "#ffffff"; g.fillRect(mx - 1, by - 2, 2, bh + 4);
    drawText(g, "PRESS Z!", bx, by - 10, "#ffd75e");
  }

  // Additive white flash over a just-hit unit.
  private flashBox(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
    g.save();
    g.globalCompositeOperation = "lighter";
    g.globalAlpha = 0.7;
    g.fillStyle = "#ffffff";
    g.fillRect(x, y, w, h);
    g.restore();
  }
}

// --- helpers ---

function toPartyInput(m: PartyMember) {
  return { id: m.id, name: m.name, classId: m.classId, level: m.level, xp: m.xp, hp: m.hp, mp: m.mp };
}

function classNameFor(id: string): string {
  const map: Record<string, string> = {
    wren: "Lamplighter", mote: "Blinker", ves: "Warden", osk: "Anchor",
    null7: "Reaver", chorus: "Weaver", echo_sun: "Radiant",
    quill: "Errata", unwritten_king: "Indexer",
  };
  return map[id] ?? "Lamplighter";
}

function palForMember(id: string): Palette {
  const map: Record<string, Palette> = {
    wren: PAL.wren, mote: PAL.mote, ves: PAL.ves, osk: PAL.osk,
    null7: PAL.null7, chorus: PAL.chorus, echo_sun: PAL.radiant,
    quill: PAL.null7, unwritten_king: PAL.radiant,
  };
  return map[id] ?? PAL.wren;
}

function palForEnemy(f: Combatant): Palette {
  const palName = enemyPalette(f.palIndex);
  return (PAL as unknown as Record<string, Palette>)[palName] ?? PAL.enemyA;
}