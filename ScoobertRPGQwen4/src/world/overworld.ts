// Overworld scene: tile walking, triggers, camera, chapter mechanics.
import type { Scene, SceneCtx } from "../core/scene.ts";
import { MAPS } from "./maps.ts";
import { SOLID, tileAt, type MapDef, type MapEvent, type TileId } from "./tiles.ts";
import { drawSprite, drawText, vignette, ditherTint } from "../render.ts";
import { sprite, PAL, type Palette, type SpriteKind } from "../sprites.ts";
import { trackMechanic, trackMapVisit, trackTileVisit } from "../core/telemetry.ts";
import { saveGame } from "../core/state.ts";
import { FRAGMENT_TOTALS, fragmentsFound } from "../story/quests.ts";
import { CHAPTER_SCRIPTS } from "../story/chapters.ts";
import { ACT2_SCRIPTS } from "../story/act2.ts";
import { portraitPalette } from "../story/dialogueScene.ts";
import { palForMember } from "../party/menu.ts";
import { ENEMIES, enemyPalette } from "../battle/data.ts";
import { PUZZLES } from "./puzzles.ts";

// Recruit NPCs stand on the map until their member is in the roster.
const RECRUIT_MEMBER: Record<string, string> = {
  mote_recruit: "mote", ves: "ves", ves_recruit: "ves", osk_recruit: "osk",
  null7_recruit: "null7", chorus_recruit: "chorus", echo_recruit: "echo_sun", quill: "quill",
};

// The chapter whose boss intro fights each boss, read from the boss scripts.
const BOSS_CHAPTER: Record<string, number> = {};
for (const [ch, scripts] of Object.entries({ ...CHAPTER_SCRIPTS, ...ACT2_SCRIPTS })) {
  for (const beat of scripts.bossPre) if (beat.battle?.boss) BOSS_CHAPTER[beat.battle.boss] = Number(ch);
}

// Event kinds drawn as a sprite over the ground instead of as their map tile.
const SPRITE_EVENTS = new Set(["npc", "echo", "boss", "puzzle", "warp"]);
type EventState = "live" | "inert" | "hidden";

const TILE_PAL: Record<TileId, Palette> = {
  floor: PAL.floor, wall: PAL.wall, water: PAL.water, tree: PAL.tree, grass: PAL.grass,
  door: PAL.door, chest: PAL.chest, sign: PAL.sign, floorDark: PAL.floor, floorGlow: PAL.sigil, bridge: PAL.door,
  ink: PAL.null, lampPost: PAL.lamp, shelve: PAL.sigil,
};
const TILE_KIND: Record<TileId, SpriteKind> = {
  floor: "floor", wall: "wall", water: "water", tree: "tree", grass: "grass",
  door: "door", chest: "chest", sign: "sign", floorDark: "floor", floorGlow: "sigil", bridge: "door",
  ink: "floor", lampPost: "lamp", shelve: "sigil",
};
// Margin maps render in draft greys: the world's pencil sketch of itself.
const MARGIN_PAL: Partial<Record<TileId, Palette>> = {
  floor: PAL.null, wall: PAL.null, floorDark: PAL.null, grass: PAL.null, tree: PAL.null, water: PAL.null,
};

export interface OverworldHooks {
  onNpc: (npcId: string, flag?: string) => void;
  onEnemy: (enemyId: string, flag?: string) => void;
  onChest: (itemId: string) => void;
  onSign: (text: string) => void;
  onEcho: (npcId: string, text: string, flag?: string) => void;
  onWarp: (mapId: string, px: number, py: number) => void;
  onGravity: () => void;
  onBossPre: (bossId: string, flag?: string) => void;
  onLamp?: (lampId: string) => void;    // Act 2: lamp post — tuning minigame / fast travel
  onPuzzle?: (puzzleId: string) => void; // puzzle prop — opens the puzzle interaction
  onQuirk?: (text: string) => void;      // World Secrets: examine a quirky tile (flavor text)
  onFragment?: (quest: string, found: number, total: number) => void; // Side Quests: collected a fragment
  onQuestComplete?: (quest: string) => void; // Side Quests: a chain finished, grant its reward
}

export class OverworldScene implements Scene {
  ctx!: SceneCtx;
  map: MapDef;
  px: number; py: number;
  private moveT = 0;         // 0..1 animation between tiles
  private fromX = 0; private fromY = 0;
  private hooks: OverworldHooks;
  private flash = 0;
  private time = 0;         // seconds since map entry; drives animated tiles/particles
  private banner = 0;
  private pendingAmbient: string | null = null; // World Secrets: first-entry flavor line
  gravityFlipped = false;
  // Budgeted encounters: steps until the next random fight (jittered ±30%).
  private stepsLeft = -1;
  private budgetTotal = 0;

  constructor(ctx: SceneCtx, mapId: string, px: number, py: number, hooks: OverworldHooks) {
    this.ctx = ctx;
    this.map = MAPS[mapId] ?? MAPS.ch1_village;
    this.px = px; this.py = py;
    this.fromX = px; this.fromY = py;
    this.hooks = hooks;
  }

  enter(ctx: SceneCtx) {
    this.ctx = ctx;
    this.banner = 2.5;
    trackMapVisit(ctx.state, this.map.id);
    trackTileVisit(ctx.state, this.px, this.py);
    saveGame(ctx.state);
    // World Secrets: queue a one-shot ambient line for this map's first visit.
    if (this.map.enterText && !ctx.state.flags["ambient_" + this.map.id]) {
      this.pendingAmbient = this.map.enterText;
    }
  }

  private tileAtPos(x: number, y: number): TileId { return tileAt(this.map, x, y); }

  // An event exists/fires only when its req/reqNot/chapter gates pass.
  private eventActive(ev: { req?: string; reqNot?: string; chapter?: number } | undefined): boolean {
    if (!ev) return false;
    const s = this.ctx.state;
    if (ev.req && !s.flags[ev.req]) return false;
    if (ev.reqNot && s.flags[ev.reqNot]) return false;
    if (ev.chapter !== undefined && s.chapter < ev.chapter) return false;
    return true;
  }

  // hidden: gone and walkable (gated off, recruit already joined, boss of an earlier chapter).
  // inert: drawn and solid but does nothing (boss of a later chapter).
  private eventState(ev: MapEvent): EventState {
    if (!this.eventActive(ev)) return "hidden";
    const s = this.ctx.state;
    if (ev.kind === "npc" && ev.npcId && s.roster.includes(RECRUIT_MEMBER[ev.npcId])) return "hidden";
    if (ev.kind === "boss" && ev.enemyId && BOSS_CHAPTER[ev.enemyId] !== undefined) {
      const bc = BOSS_CHAPTER[ev.enemyId];
      if (bc < s.chapter) return "hidden";
      if (bc > s.chapter) return "inert";
    }
    return "live";
  }

  // The ground under a sprite event: the most common open tile among its neighbors.
  private groundAt(x: number, y: number): TileId {
    const counts: Partial<Record<TileId, number>> = {};
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const c = (this.map.rows[y + dy] ?? "")[x + dx];
      if (c === undefined || this.map.events[c]) continue;
      const t = tileAt(this.map, x + dx, y + dy);
      if (!SOLID[t] && t !== "door" && t !== "chest") counts[t] = (counts[t] ?? 0) + 1;
    }
    let best: TileId = "floor", n = 0;
    for (const [t, k] of Object.entries(counts) as [TileId, number][]) if (k > n) { best = t; n = k; }
    return best;
  }

  // The tile to draw at a cell: event cells drawn as sprites (or hidden) show the ground.
  private drawTileAt(x: number, y: number): TileId {
    const ev = this.map.events[(this.map.rows[y] ?? "")[x] ?? "#"];
    if (ev && (SPRITE_EVENTS.has(ev.kind) || this.eventState(ev) === "hidden")) return this.groundAt(x, y);
    return this.tileAtPos(x, y);
  }

  private walkable(x: number, y: number): boolean {
    // A tile whose event is gone (gated off, recruit joined, boss beaten) is plain floor.
    const ch = (this.map.rows[y] ?? "")[x] ?? "#";
    const ev = this.map.events[ch];
    if (ev && this.eventState(ev) === "hidden") return true;
    const t = this.tileAtPos(x, y);
    // Faded Margin tiles: walkable only once Wren's lamp has re-inked them.
    if (t === "ink") return !!this.ctx.state.flags["inked_" + this.map.id + "_" + x + "_" + y];
    if (SOLID[t]) return false;
    // gravity flip: glow tiles open alternate paths; dark floors blocked when flipped
    if (this.gravityFlipped && t === "floorDark") return false;
    return true;
  }

  update(dt: number) {
    const inp = this.ctx.input;
    this.time += dt;
    this.flash = Math.max(0, this.flash - dt);
    this.banner = Math.max(0, this.banner - dt);
    // World Secrets: fire the queued ambient line once the player has stood still
    // for a beat (so it doesn't interrupt a warp-in step).
    if (this.pendingAmbient && this.moveT === 0 && this.time > 0.6) {
      const t = this.pendingAmbient;
      this.pendingAmbient = null;
      this.ctx.state.flags["ambient_" + this.map.id] = true;
      this.hooks.onQuirk?.(t);
    }
    if (this.moveT > 0) {
      this.moveT = Math.min(1, this.moveT + dt * 8);
      if (this.moveT >= 1) {
        // Snap the animation origin to the destination tile: draw() interpolates
        // from (fromX, fromY) * moveT, and with moveT = 0 the hero must render on
        // the tile they arrived on, not snap back to the one they left.
        this.moveT = 0; this.fromX = this.px; this.fromY = this.py;
        this.arrive();
      }
      return;
}

    // Emberlight: face a faded Margin tile and re-ink it with the lamp.
    if (inp.justPressed("confirm")) {
      const f = this.ctx.state.facing;
      const fx = this.px + (f === "left" ? -1 : f === "right" ? 1 : 0);
      const fy = this.py + (f === "up" ? -1 : f === "down" ? 1 : 0);
      const ch = (this.map.rows[fy] ?? "")[fx] ?? "#";
      const key = "inked_" + this.map.id + "_" + fx + "_" + fy;
      if (ch === "%" && !this.ctx.state.flags[key]) {
        this.ctx.state.flags[key] = true;
        trackMechanic(this.ctx.state, "emberlight");
        this.flash = 0.3;
        this.hooks.onSign?.("The ink drinks the light and holds. This tile is real now.");
        return;
      }
    }

    let dx = 0, dy = 0;
    if (inp.held("up")) dy = -1;
    else if (inp.held("down")) dy = 1;
    else if (inp.held("left")) dx = -1;
    else if (inp.held("right")) dx = 1;
    if (dx === 0 && dy === 0) return;

    this.ctx.state.facing = dy < 0 ? "up" : dy > 0 ? "down" : dx < 0 ? "left" : "right";
    const nx = this.px + dx, ny = this.py + dy;
    // Facing a solid event tile (sign/npc/boss/...) fires it without moving —
    // classic JRPG read/talk behavior. Event chars are looked up by tile char.
    const facingChar = (this.map.rows[ny] ?? "")[nx] ?? "#";
    if (!this.walkable(nx, ny)) {
      this.fireEvent(facingChar, nx, ny);
      return;
    }
    this.fromX = this.px; this.fromY = this.py;
    this.px = nx; this.py = ny;
    this.moveT = 0.001;
    trackTileVisit(this.ctx.state, nx, ny);
    // keep GameState position in sync so a mid-map save/continue respawns
    // the player where they actually are, not where they entered the map
    this.ctx.state.px = nx; this.ctx.state.py = ny;
    
    // Budgeted random encounters: a per-map step budget with jitter (never a
    // metronome), off on calm maps. The lamp meter in the corner shows proximity.
    // A fight cancels the step's arrival, so event tiles (chests, fragments) never roll one.
    const t = this.tileAtPos(nx, ny);
    if ((t === "grass" || t === "floor") && !this.map.events[facingChar] && this.encounterStep()) {
      this.moveT = 0; // cancel movement
      this.hooks.onEnemy("random", undefined);
    }
  }

  // True when this step should trigger a random encounter.
  private encounterStep(): boolean {
    if (this.map.calm) return false;
    if (this.budgetTotal <= 0) {
      // Act 2 is story-focused: a longer budget. Act 1 keeps its classic pace.
      const base = this.ctx.state.act >= 2 ? 46 : 30;
      this.budgetTotal = Math.max(8, Math.round(base * (0.7 + Math.random() * 0.6)));
      this.stepsLeft = this.budgetTotal;
    }
    this.stepsLeft--;
    if (this.stepsLeft <= 0) { this.stepsLeft = -1; this.budgetTotal = 0; return true; }
    return false;
  }

  private arrive() {
    const s = this.ctx.state;
    const row = this.map.rows[this.py] ?? "";
    const ch = row[this.px] ?? ".";

    // door warps
    const doorTargets = this.map.doors;
    if (doorTargets && ch === "D") {
      // find which D this is (occurrence index in reading order)
      let idx = 0;
      for (let y = 0; y <= this.py; y++) {
        const r = this.map.rows[y];
        for (let x = 0; x < Math.min(this.px, r.length); x++) if (r[x] === "D") idx++;
        if (y === this.py) break;
      }
      const target = doorTargets[String(idx)];
      if (target) {
        this.flash = 0.4;
        this.hooks.onWarp(target.mapId, target.px, target.py);
        return;
      }
    }

    this.fireEvent(ch, this.px, this.py);
  }

  // Shared event dispatcher: used when arriving on a walkable event tile and
  // when facing a solid event tile. Honors req gating and once-flags.
  private fireEvent(ch: string, x: number, y: number) {
    const s = this.ctx.state;
    const ev = this.map.events[ch];
    if (!ev) return;
    if (this.eventState(ev) !== "live") return;
    const onceKey = "ev_" + this.map.id + "_" + x + "_" + y;
    if (ev.once && s.flags[onceKey]) return;

    switch (ev.kind) {
      case "boss":
        // No flags set here: the winFlag is applied only on victory (see game.ts),
        // so losing the fight lets the player retry the trigger.
        this.hooks.onBossPre(ev.enemyId!, ev.flag);
        break;
      case "npc":
        s.flags[onceKey] = true;
        if (ev.flag) s.flags[ev.flag] = true;
        this.hooks.onNpc(ev.npcId!, ev.flag);
        break;
      case "enemy":
        s.flags[onceKey] = true;
        // ev.flag (a win flag) is applied by handleBattleOutcome on victory only.
        this.hooks.onEnemy(ev.enemyId!, ev.flag);
        break;
      case "chest":
        s.flags[onceKey] = true;
        this.hooks.onChest(ev.itemId ?? "tonic");
        break;
      case "sign":
        // Signs may carry a flag (Act 1 foreshadow plants acknowledge attentive readers).
        if (ev.flag) s.flags[ev.flag] = true;
        this.hooks.onSign(ev.text ?? "...");
        break;
      case "quirk":
        // World Secrets: examining a cracked pot / weathervane / wrong-looking
        // puddle. Re-readable flavor; `once` quirks fire a single time.
        if (ev.once) {
          const qk = "ev_" + this.map.id + "_" + x + "_" + y;
          if (s.flags[qk]) return;
          s.flags[qk] = true;
        }
        this.hooks.onQuirk?.(ev.text ?? "...");
        break;
      case "fragment": {
        // Side Quests: a collectible signal fragment. One-shot per tile; when the
        // chain's last fragment lands (and the quest has started), fire completion.
        const q = ev.quest ?? "broadcast";
        const fragKey = `qfrag_${q}_${this.map.id}_${x}_${y}`;
        if (s.flags[fragKey]) return;
        s.flags[fragKey] = true;
        const total = FRAGMENT_TOTALS[q] ?? 3;
        const found = fragmentsFound(s.flags, q);
        if (q === "broadcast" && s.flags["quest_broadcast_started"] && !s.flags["quest_broadcast_done"] && found >= total) {
          s.flags["quest_broadcast_done"] = true;
          this.hooks.onQuestComplete?.(q);
        } else {
          this.hooks.onFragment?.(q, found, total);
        }
        break;
      }
      case "echo":
        s.flags[onceKey] = true;
        if (ev.flag) s.flags[ev.flag] = true;
        trackMechanic(s, "echo");
        this.hooks.onEcho(ev.npcId!, ev.text ?? "", ev.flag);
        break;
      case "gravity":
        // The flag gates Osk's recruitment in chapter 3.
        if (ev.flag) s.flags[ev.flag] = true;
        trackMechanic(s, "gravity");
        this.gravityFlipped = !this.gravityFlipped;
        this.flash = 0.5;
        this.hooks.onGravity();
        break;
      case "ink":
        // Emberlight: Wren's lamp re-inks a faded Margin tile, making it real.
        if (ev.inkFlag) s.flags[ev.inkFlag] = true;
        s.flags["inked_" + this.map.id + "_" + x + "_" + y] = true;
        trackMechanic(s, "emberlight");
        this.flash = 0.3;
        this.hooks.onSign?.(ev.text ?? "The ink drinks the light and holds. This tile is real now.");
        break;
      case "lamp":
        this.hooks.onLamp?.(ev.npcId ?? ev.flag ?? "lamp");
        break;
      case "puzzle":
        this.hooks.onPuzzle?.(ev.puzzle ?? ev.flag ?? "puzzle");
        break;
      case "warp":
        this.hooks.onWarp(ev.gotoMap!, ev.gotoPx ?? 1, ev.gotoPy ?? 1);
        break;
    }
  }

  draw(g: CanvasRenderingContext2D) {
    const m = this.map;
    // Vertically center the map in the square with an integer tile offset (no mixels),
    // so short maps don't leave a dead black band under them.
    const offY = Math.max(0, Math.floor((30 - m.rows.length) / 2)) * 8;
    // tiles
    for (let y = 0; y < m.rows.length; y++) {
      for (let x = 0; x < 30; x++) {
        const t = this.drawTileAt(x, y);
        let pal = TILE_PAL[t];
        if (m.margin) pal = MARGIN_PAL[t] ?? pal;
        // Re-inked Margin tiles read as real floor: warm, not draft-grey.
        if (t === "ink" && this.ctx.state.flags["inked_" + m.id + "_" + x + "_" + y]) pal = PAL.floor;
        const seed = (x * 31 + y * 17 + this.ctx.state.chapter) | 0;
        drawSprite(g, sprite(TILE_KIND[t], seed, pal), pal, x * 8, y * 8 + offY);
      }
    }

    this.drawAnimatedTiles(g, offY);

    // People, bosses, echoes, puzzles, and the Fold's door, drawn over the ground.
    const st = this.ctx.state;
    for (let y = 0; y < m.rows.length; y++) {
      const row = m.rows[y];
      for (let x = 0; x < row.length; x++) {
        const ev = this.map.events[row[x]];
        if (!ev || !SPRITE_EVENTS.has(ev.kind) || this.eventState(ev) === "hidden") continue;
        const sx = x * 8, sy = y * 8 + offY;
        const used = !!st.flags["ev_" + m.id + "_" + x + "_" + y];
        if (ev.kind === "npc") {
          const member = RECRUIT_MEMBER[ev.npcId ?? ""];
          const pal = member ? palForMember(member) : portraitPalette(ev.npcId ?? "npc");
          drawSprite(g, sprite(member ? "hero" : "npc", member ?? ev.npcId ?? "npc", pal), pal, sx, sy);
        } else if (ev.kind === "echo") {
          const pal = used ? PAL.null : PAL.mote;
          drawSprite(g, sprite("sigil", ev.npcId ?? "echo", pal), pal, sx, sy);
        } else if (ev.kind === "boss") {
          const def = ENEMIES[ev.enemyId ?? ""];
          const pal = (PAL as unknown as Record<string, Palette>)[enemyPalette(def?.palIndex ?? 0)] ?? PAL.npc;
          drawSprite(g, sprite("boss", def?.seed ?? 1, pal), pal, sx, sy);
        } else if (ev.kind === "puzzle") {
          const p = PUZZLES[ev.puzzle ?? ""];
          const pal = p && st.flags[p.flag ?? "solved_" + p.id] ? PAL.null : PAL.sigil;
          drawSprite(g, sprite("sigil", ev.puzzle ?? "puzzle", pal), pal, sx, sy);
        } else if (ev.kind === "warp") {
          drawSprite(g, sprite("door", ev.gotoMap ?? "warp", PAL.door), PAL.door, sx, sy);
        }
      }
    }

    // player
    const px = (this.fromX + (this.px - this.fromX) * this.moveT) * 8;
    const py = (this.fromY + (this.py - this.fromY) * this.moveT) * 8 + offY;
    drawSprite(g, sprite("hero", "wren", PAL.wren), PAL.wren, Math.round(px), Math.round(py), 1);
    // lamp glow
    g.fillStyle = "rgba(255,215,94,0.15)";
    g.fillRect(Math.round(px) - 4, Math.round(py) - 4, 16, 16);

    this.drawAtmosphere(g, Math.round(px), Math.round(py));

    // flash
    if (this.flash > 0) {
      g.fillStyle = `rgba(255,255,255,${this.flash})`;
      g.fillRect(0, 0, 240, 240);
    }

    // dithered vignette for depth (before the HUD so UI stays crisp)
    vignette(g, 0.66);

    // map name banner
    if (this.banner > 0) {
      g.fillStyle = "rgba(5,5,8,0.8)";
      g.fillRect(0, 4, 240, 14);
      drawText(g, m.name.toUpperCase(), 8, 8, "#ffd75e");
    }

    // gravity indicator
    if (this.gravityFlipped) drawText(g, "GRAV:FLIP", 176, 4, "#59d3e3");

    // Encounter lamp meter: five cells fill as the next random fight nears.
    // Calm maps show nothing (they have no random fights).
    if (this.budgetTotal > 0 && this.stepsLeft > 0) {
      const frac = 1 - this.stepsLeft / this.budgetTotal;
      const lit = Math.min(5, Math.round(frac * 5));
      for (let i = 0; i < 5; i++) {
        g.fillStyle = i < lit ? "#ffd75e" : "#22222c";
        g.fillRect(214 + i * 5, 232, 4, 4);
      }
    }
  }

  // Animated tiles (Atmosphere Pass): water shimmers with a moving highlight and
  // lamp posts flicker. Both are integer-pixel overlays driven by this.time — no
  // new art, no sub-pixel motion (no-mixel rule).
  private drawAnimatedTiles(g: CanvasRenderingContext2D, offY: number) {
    const m = this.map;
    for (let y = 0; y < m.rows.length; y++) {
      const row = m.rows[y];
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        const tx = x * 8, ty = y * 8 + offY;
        if (ch === "~") {
          // shimmer: two accent pixels sliding across the tile, phase per tile
          const ph = Math.floor(this.time * 5 + x * 2 + y * 3) % 8;
          g.fillStyle = "#5fa8d3";
          g.fillRect(tx + ph, ty + 2 + ((ph + 1) % 4), 1, 1);
          g.fillRect(tx + ((ph + 4) % 8), ty + 5 - (ph % 3), 1, 1);
        } else if (ch === "L") {
          // lamp flicker: warm halo whose radius breathes + jitters
          const f = 0.6 + 0.4 * Math.sin(this.time * 9 + x * 1.7);
          const r = 5 + Math.round(f * 3);
          g.fillStyle = `rgba(255,215,94,${(0.10 + 0.08 * f).toFixed(3)})`;
          g.fillRect(tx + 4 - r, ty + 3 - r, r * 2, r * 2);
        }
      }
    }
  }

  // Atmosphere (Atmosphere Pass): a sparse dithered mood tint plus a seeded
  // particle drift per chapter. Everything lands on integer pixels.
  private drawAtmosphere(g: CanvasRenderingContext2D, px: number, py: number) {
    const m = this.map;
    if (m.mood) ditherTint(g, m.mood, 0.22);
    const amb = m.ambient;
    if (!amb) return;
    const col = amb === "ash" ? "#9a9aa6" : amb === "static" ? "#59d3e3"
      : amb === "motes" ? "#ffd75e" : "#ff8b3d";
    g.fillStyle = col;
    const n = 26;
    for (let i = 0; i < n; i++) {
      // deterministic per-particle seed
      const sx = (i * 97 + 13) % 240;
      const speed = amb === "static" ? 0 : (amb === "sparks" ? -14 : 10) + (i % 5);
      let y = (i * 53 + Math.floor(this.time * speed)) % 240;
      if (y < 0) y += 240;
      // static flickers on/off instead of moving
      if (amb === "static" && ((i + Math.floor(this.time * 6)) % 3) !== 0) continue;
      // motes sway side to side
      const x = amb === "motes" ? (sx + Math.floor(Math.sin(this.time * 1.5 + i) * 6) + 240) % 240 : sx;
      g.fillRect(x, y, 1, 1);
    }
    // lamp lighting: a warm dither ring around Wren reads as lamplight falling
    // off into the dark (cheaper + cleaner than per-tile distance math).
    g.fillStyle = "rgba(255,215,94,0.5)";
    const cx = px + 4, cy = py + 4;
    for (let dy = -10; dy <= 10; dy++) {
      for (let dx = -10; dx <= 10; dx++) {
        const d2 = dx * dx + dy * dy;
        if (d2 >= 30 && d2 <= 60 && (dx + dy + 2) % 2 === 0) {
          g.fillRect(cx + dx, cy + dy, 1, 1);
        }
      }
    }
  }
}