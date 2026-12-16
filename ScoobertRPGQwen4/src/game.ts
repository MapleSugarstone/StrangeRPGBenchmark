// Title scene + boot. Wires everything together.
import { Game, type Scene, type SceneCtx } from "./core/scene.ts";
import { drawSprite, drawText } from "./render.ts";
import { sprite, PAL } from "./sprites.ts";
import { freshState, hasSave, loadGame, saveGame, type GameState } from "./core/state.ts";
import { OverworldScene, type OverworldHooks } from "./world/overworld.ts";
import { DialogueScene, type DialogueResult } from "./story/dialogueScene.ts";
import type { Script } from "./story/dialogue.ts";
import { BattleScene, type BattleOutcome } from "./battle/battleScene.ts";
import { CLASSES, statsAtLevel } from "./battle/data.ts";
import { MenuScene, nameFor, classFor } from "./party/menu.ts";
import { TuningScene } from "./scenes/tuning.ts";
import { PuzzleScene } from "./scenes/puzzle.ts";
import { MAPS } from "./world/maps.ts";
import { SOLID, tileAt } from "./world/tiles.ts";
import { CHAPTER_SCRIPTS, NAMED_SCRIPTS } from "./story/chapters.ts";
import { ACT2_SCRIPTS, ACT2_NAMED, ACT2_PROLOGUE, CH9_CHOICE, CH9_END_INSCRIBE, CH9_END_REWRITE, CH9_END_CLOSE } from "./story/act2.ts";
import { pickBanterPair } from "./story/voices.ts";
import { ENEMIES } from "./battle/data.ts";
import { getSequencer, CHAPTER_MOODS, BOSS_MOOD, MARGIN_MOOD, STACKS_MOOD, BLANK_MOOD, ACT2_BOSS_MOOD, type Mood } from "./audio/music.ts";
import { playSfx, setSfxMuted, initAudio, type SfxName } from "./audio/sfx.ts";

// Chapter scripts across both acts (act 2 = chapters 7-9).
const ALL_SCRIPTS: Record<number, { open: Script; bossPre: Script; afterBoss: Script }> = {
  ...CHAPTER_SCRIPTS,
  ...ACT2_SCRIPTS,
};


class TitleScene implements Scene {
  ctx!: SceneCtx;
  sel = 0;
  t = 0;
  private opts(): string[] {
    const o = hasSave() ? ["NEW GAME", "CONTINUE"] : ["NEW GAME"];
    const s = hasSave() ? loadGame() : null;
    if (s?.flags["beat_hollow_sun"]) o.push("ACT II — THE MARGIN");
    return o;
  }
  enter(ctx: SceneCtx) { this.ctx = ctx; this.sel = 0; }
  update(dt: number) {
    this.t += dt;
    const inp = this.ctx.input;
    const opts = this.opts();
    if (inp.repeat("up", dt) || inp.repeat("down", dt)) this.sel = (this.sel + 1) % opts.length;
    if (inp.justPressed("confirm")) {
      const choice = opts[this.sel];
      if (choice === "CONTINUE") {
        const s = loadGame();
        if (s) { this.ctx.game.state = s; this.startChapter(s.chapter, true); return; }
      }
      if (choice === "ACT II — THE MARGIN") {
        const s = loadGame();
        if (s) {
          enterAct2(s);
          this.ctx.game.state = s;
          this.startChapter(7, true);
          return;
        }
      }
      this.ctx.game.state = freshState();
      this.startChapter(1, false);
    }
  }
  private startChapter(ch: number, continueRun: boolean) {
    const game = this.ctx.game;
    const hooks = makeHooks(game);
    const s = game.state;
    if (!continueRun) { s.chapter = ch; s.mapId = startMapFor(ch); s.px = startX(ch); s.py = startY(ch); }
    setChapterMood(ch);
    const ow = new OverworldScene(game.ctx(), s.mapId, s.px, s.py, hooks);
    game.replace(ow);
    // chapter opening dialogue (act 2 gets the prologue first, then the chapter open)
    const scripts = ALL_SCRIPTS[ch];
    if (ch >= 7 && !s.flags["act2_prologue"]) {
      s.flags["act2_prologue"] = true;
      saveGame(s);
      game.push(new DialogueScene(ACT2_PROLOGUE, (r) => {
        this.afterDialogue(r, ch);
        // Then the chapter's own opening (Quill's recruitment, etc.).
        if (scripts && !s.flags["ch" + ch + "_opened"]) {
          s.flags["ch" + ch + "_opened"] = true;
          game.push(new DialogueScene(scripts.open, (r2) => this.afterDialogue(r2, ch)));
        }
      }));
      return;
    }
    if (scripts && !s.flags["ch" + ch + "_opened"]) {
      s.flags["ch" + ch + "_opened"] = true;
      game.push(new DialogueScene(scripts.open, (r) => this.afterDialogue(r, ch)));
    }
  }
  private afterDialogue(r: DialogueResult, ch: number) {
    const game = this.ctx.game;
    game.pop();
    applyResult(game, r);
  }
  draw(g: CanvasRenderingContext2D) {
    g.fillStyle = "#050508";
    g.fillRect(0, 0, 240, 240);
    // sun — grey and blank on an act-2 save (visual act marker)
    const sv = hasSave() ? loadGame() : null;
    const act2 = !!sv?.flags["beat_hollow_sun"];
    const pal = act2 ? PAL.null : PAL.radiant;
    // Mixel-free pulse: the sun sits at a fixed integer scale/position, and a
    // checkerboard halo ring breathes around it (integer pixels, dither only —
    // no fractional scaling, per the no-mixel rule).
    drawSprite(g, sprite("boss", 62, pal), pal, 104, 24, 4);
    const breathe = (Math.sin(this.t * 2) + 1) / 2; // 0..1
    g.fillStyle = act2 ? "#555560" : "#ff8b3d";
    for (let y = 12; y <= 68; y++) {
      for (let x = 96; x <= 144; x++) {
        if (x >= 104 && x < 136 && y >= 24 && y < 56) continue; // sun body
        const dx = x - 120, dy = y - 40;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d >= 17 && d <= 17 + breathe * 6.5 && (x + y) % 2 === 0) g.fillRect(x, y, 1, 1);
      }
    }
    drawText(g, act2 ? "HOLLOW SUN — ACT II" : "HOLLOW SUN", 76, 110, act2 ? "#9a9aa8" : "#ffd75e", 2);
    drawText(g, "A LAMP THAT REMEMBERS", 60, 130, "#7a4fd0");
    const opts = this.opts();
    opts.forEach((o, i) => {
      drawText(g, (i === this.sel ? "> " : "  ") + o, 96, 160 + i * 12, i === this.sel ? "#ffd75e" : "#9a9aa8");
    });
    drawText(g, "ARROWS MOVE  Z OK  M MENU", 52, 210, "#55555f");
    drawText(g, "B MUSIC  N SFX", 85, 222, "#3a3a44");
  }
}

// Enter the postgame act: the party is scattered (filed), the lamp is a stub,
// and Act 1 knowledge becomes Embers. Bench/roster levels are preserved.
function enterAct2(s: GameState) {
  s.act = 2;
  s.chapter = 7;
  s.mapId = "margin_shore"; s.px = 14; s.py = 11;
  // Embers: understanding, not grinding. One per act-1 milestone + puzzle flags.
  let embers = 0;
  for (const f of ["beat_taxman", "beat_static", "beat_gravity", "beat_chorus", "beat_king", "beat_hollow_sun"]) {
    if (s.flags[f]) embers++;
  }
  for (const k of Object.keys(s.flags)) {
    if (k.startsWith("solved_")) embers++;
    if (k.startsWith("puzzle_")) embers++;
  }
  if (s.flags["saw_backshadow"]) embers++;
  if (s.flags["heard_mote_breathe"]) embers++;
  if (s.flags["lamp_guttered"]) embers++;
  if (s.flags["saw_warm_shelf"]) embers++;
  s.embers = Math.max(0, embers);
  // Start from the bottom — but understanding is power: Embers from Act 1
  // set the starting level (1 + embers/2, capped at 12). The party is
  // scattered; Wren carries the stub lamp. Act 2 recruits join at this level.
  const startLevel = Math.min(12, 1 + Math.floor((s.embers ?? 0) / 2));
  const wrenStats = statsAtLevel(CLASSES["Lamplighter"], startLevel);
  s.party = [{ id: "wren", name: "Wren", classId: "Lamplighter", level: startLevel, xp: 0, hp: wrenStats.hp, mp: wrenStats.mp }];
  s.rosterLevels["wren"] = { level: startLevel, xp: 0 };
  for (const id of s.roster) {
    if (id !== "wren" && !s.bench.includes(id) && id !== "quill" && id !== "unwritten_king") s.bench.push(id);
  }
  // Act 2 recruits are re-recruited by their chapter openings; drop any
  // leftover copy so a repeated Act 2 entry doesn't strand them off-party.
  s.roster = s.roster.filter(id => id !== "quill" && id !== "unwritten_king");
  s.bench = s.bench.filter(id => id !== "quill" && id !== "unwritten_king");
  delete s.rosterLevels["quill"];
  delete s.rosterLevels["unwritten_king"];
  s.sigils = [];
  s.inventory = { tonic: 1 };
  s.flags["ch7_opened"] = false;
  saveGame(s);
}

function startMapFor(ch: number): string {
  const map: Record<number, string> = {
    1: "ch1_village", 2: "ch2_static", 3: "ch3_gravity", 4: "ch4_concept", 5: "ch5_tactics", 6: "ch6_synthesis",
    7: "margin_shore", 8: "margin_stacks", 9: "margin_heart",
  };
  return map[ch] ?? "ch1_village";
}
// Spawn just inside the chapter's entry door (x=0 is the door tile itself).
function startX(ch: number): number { return ch === 1 ? 8 : ch >= 7 ? 14 : 1; }
function startY(ch: number): number { return ch >= 7 ? (ch === 7 ? 11 : ch === 8 ? 10 : 8) : 1; }

function applyResult(game: Game, r: DialogueResult) {
  const s = game.state;
  for (const f of r.flags) s.flags[f] = true;
  for (const it of r.items) s.inventory[it] = (s.inventory[it] ?? 0) + 1;
  for (const j of r.joins) {
    if (!s.roster.includes(j)) {
      s.roster.push(j);
      // Act 2 recruits join at the party leader's level (knowledge = power);
      // Act 1 recruits join at level 2 as before.
      const joinLevel = s.act >= 2 ? Math.max(2, s.party[0]?.level ?? 2) : 2;
      s.party.push({ id: j, name: nameFor(j), classId: classFor(j), level: joinLevel, xp: 0, hp: 99, mp: 99 });
      if (s.party.length > 3 && s.bench.length < 10) s.bench.push(s.party.shift()!.id);
    }
  }
  if (r.heal) for (const p of s.party) { p.hp = 99; p.mp = 99; }
  
  // Handle battle beat from dialogue
  if (r.battle) {
    const { group, boss, winFlag, onWin } = r.battle;
    const enemyId = boss ?? group[0];
    const isBoss = boss !== undefined;
    const hooks = makeHooks(game);
    if (isBoss) setBossMood(); else sfx("encounter");
    game.push(new BattleScene(game.ctx(), s.party, isBoss ? [enemyId] : group, (o) => {
      game.pop();
      handleBattleOutcome(game, o, winFlag, isBoss);
    }, { boss: isBoss ? enemyId : undefined }));
    saveGame(s);
    return;
  }
  
  saveGame(s);
}

function makeHooks(game: Game): OverworldHooks {
  return {
    onNpc(npcId, flag) {
      const script = NAMED_SCRIPTS[npcId] ?? ACT2_NAMED[npcId];
      if (script) game.push(new DialogueScene(script, (r) => { game.pop(); applyResult(game, r); }));
    },
    onEnemy(enemyId, flag) {
      const s = game.state;
      let actualEnemyId = enemyId;
      let group: string[] = [];
      
      if (enemyId === "random") {
        // Random encounter: pick enemies based on chapter
        group = randomGroup(s.chapter);
        const def = ENEMIES[group[0]];
        const isBoss = false;
        sfx("encounter");
        game.push(new BattleScene(game.ctx(), s.party, group, (o) => {
          game.pop();
          handleBattleOutcome(game, o, undefined, false);
        }));
        return;
      }
      
      const def = ENEMIES[enemyId];
      const isBoss = def?.kind === "boss";
      if (isBoss) setBossMood(); else sfx("encounter");
      game.push(new BattleScene(game.ctx(), s.party, isBoss ? [enemyId] : randomGroup(s.chapter), (o) => {
        game.pop();
        handleBattleOutcome(game, o, flag, isBoss);
      }, { boss: isBoss ? enemyId : undefined }));
    },
    onChest(itemId) {
      const s = game.state;
      s.inventory[itemId] = (s.inventory[itemId] ?? 0) + 1;
      sfx("chest");
      game.push(new DialogueScene([
        { who: "NARRATOR", text: `Found: ${itemId.replace(/_/g, " ").toUpperCase()}!` },
      ], () => game.pop()));
    },
    onSign(text) {
      game.push(new DialogueScene([{ who: "SIGN", text }], () => game.pop()));
    },
    onQuirk(text) {
      game.push(new DialogueScene([{ who: "...", text }], () => game.pop()));
    },
    onFragment(quest, found, total) {
      sfx("chest");
      game.push(new DialogueScene([
        { who: "MOTE", text: `Signal fragment recovered. (${found}/${total}) The broadcast is almost whole.` },
      ], () => game.pop()));
    },
    onQuestComplete(quest) {
      const s = game.state;
      sfx("victory");
      // Reward: the Dawn Chorus fusion, ready to use, + the party tuned up (full heal).
      // Battles read fusions from fuse_ flags; an inventory copy could never be used.
      s.flags["fuse_res_dawnchorus"] = true;
      for (const p of s.party) { p.mp = 99; }
      saveGame(s);
      game.push(new DialogueScene([
        { who: "MOTE", text: "Three fragments. One broadcast. ...It's my old station keeper's lullaby. I had forgotten it." },
        { who: "MOTE", text: "The antenna is tuned. Take the Dawn Chorus — it's mine now. Use it well." },
        { who: "NARRATOR", text: "REWARD: Dawn Chorus fusion + the party's MP fully restored. (Tuned Antenna.)" },
      ], () => game.pop()));
    },
    onEcho(npcId, text, flag) {
      const script = NAMED_SCRIPTS[npcId] ?? ACT2_NAMED[npcId] ?? [{ who: "ECHO", text }];
      game.push(new DialogueScene(script, (r) => { game.pop(); applyResult(game, r); }));
    },
    onBossPre(bossId, flag) {
      // Play the chapter's boss intro; its battle beat (carrying `boss`) then
      // starts the fight, so victory runs afterBoss + chapter advance.
      const ch = game.state.chapter;
      const scripts = ALL_SCRIPTS[ch];
      if (scripts?.bossPre) {
        game.push(new DialogueScene(scripts.bossPre, (r) => { game.pop(); applyResult(game, r); }));
        return;
      }
      // Fallback: no bossPre script — start the boss fight directly.
      const s = game.state;
      game.push(new BattleScene(game.ctx(), s.party, [bossId], (o) => {
        game.pop();
        handleBattleOutcome(game, o, flag, true);
      }, { boss: bossId }));
    },
    onWarp(mapId, px, py) {
      const s = game.state;
      // The Fold's Margin door: a proper act transition (party reset, embers,
      // prologue) rather than a plain warp.
      if (mapId === "margin_shore" && s.act < 2) {
        enterAct2(s);
        sfx("warp");
        game.replace(new OverworldScene(game.ctx(), s.mapId, s.px, s.py, makeHooks(game)));
        // Pushed in reverse: the scene on top plays first, so the prologue goes on last.
        if (!s.flags["ch7_opened"] && ALL_SCRIPTS[7]) {
          s.flags["ch7_opened"] = true;
          game.push(new DialogueScene(ALL_SCRIPTS[7].open, (r) => { game.pop(); applyResult(game, r); }));
        }
        if (!s.flags["act2_prologue"]) {
          s.flags["act2_prologue"] = true;
          saveGame(s);
          game.push(new DialogueScene(ACT2_PROLOGUE, (r) => { game.pop(); applyResult(game, r); }));
        }
        return;
      }
      s.mapId = mapId; s.px = px; s.py = py;
      sfx("warp");
      saveGame(s);
      game.replace(new OverworldScene(game.ctx(), mapId, px, py, makeHooks(game)));
    },
    onGravity() {
      game.push(new DialogueScene([
        { who: "NARRATOR", text: "Gravity dozes and wakes. The vault tilts. Paths that were walls are now floors." },
      ], () => game.pop()));
    },
    onLamp(lampId) {
      const s = game.state;
      // First Margin lamp: the Taxman runs it. He explains tuning, then tunes.
      if (lampId === "shore_lamp" && !s.flags["met_taxman_margin"]) {
        game.push(new DialogueScene(ACT2_NAMED.taxman_margin, (r) => {
          game.pop();
          applyResult(game, r);
          game.push(new TuningScene(game.ctx(), lampId));
        }));
        return;
      }
      if (!s.flags["tuned_" + lampId]) { game.push(new TuningScene(game.ctx(), lampId)); return; }
      // A tuned lamp carries the party to any other tuned lamp.
      const others = LAMPS.filter(l => l.id !== lampId && s.flags["tuned_" + l.id]);
      if (others.length === 0) {
        game.push(new DialogueScene([
          { who: "LAMP", text: "The lamp holds its tune. Tune another lamp to travel between them." },
        ], () => game.pop()));
        return;
      }
      game.push(new DialogueScene([
        { who: "LAMP", text: "The lamp holds its tune. Travel to another tuned lamp?",
          choices: [...others.map(l => ({ text: l.name.toUpperCase(), setFlag: "travel:" + l.id })), { text: "STAY" }] },
      ], (r) => {
        game.pop();
        const dest = others.find(l => r.flags.includes("travel:" + l.id));
        if (dest) makeHooks(game).onWarp(dest.mapId, dest.px, dest.py);
      }));
    },
    onPuzzle(puzzleId) {
      game.push(new PuzzleScene(game.ctx(), puzzleId));
    },
  };
}

// Every lamp post on the maps, with the open tile beside it where fast travel lands.
const LAMPS: { id: string; name: string; mapId: string; px: number; py: number }[] = [];
for (const m of Object.values(MAPS)) {
  m.rows.forEach((row, y) => [...row].forEach((c, x) => {
    const ev = m.events[c];
    if (ev?.kind !== "lamp" || !ev.npcId) return;
    const open = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [x + dx, y + dy])
      .find(([nx, ny]) => !m.events[(m.rows[ny] ?? "")[nx] ?? "#"] && !SOLID[tileAt(m, nx, ny)]);
    if (open) LAMPS.push({ id: ev.npcId, name: m.name, mapId: m.id, px: open[0], py: open[1] });
  }));
}

function randomGroup(chapter: number): string[] {
  const trash: Record<number, string[]> = {
    1: ["staticmouse", "echo_wisp"], 2: ["static_priest", "noise_hound"],
    3: ["dozing_shade", "grav_mite"], 4: ["choir_acolyte", "name_thief"],
    5: ["unwritten_knight", "echo_storm"], 6: ["null_fragment"],
    7: ["smudge", "blank_moth"], 8: ["margin_wraith", "smudge"], 9: ["margin_wraith", "blank_moth"],
  };
  const pool = trash[chapter] ?? ["staticmouse"];
  const n = chapter >= 3 ? 2 : 1;
  const out: string[] = [];
  for (let i = 0; i < n; i++) out.push(pool[Math.floor(Math.random() * pool.length)]);
  return out;
}

function handleBattleOutcome(game: Game, o: BattleOutcome, flag: string | undefined, isBoss: boolean) {
  const s = game.state;
  sfx(o.result === "win" ? "victory" : o.result === "flee" ? "cancel" : "defeat");
  setChapterMood(s.chapter); // leave boss mood, back to the chapter track
  // sync party hp/mp/level and update rosterLevels
  s.party = o.party.map(p => {
    s.rosterLevels[p.id] = { level: p.level, xp: p.xp };
    return { ...p };
  });
  s.inventory = o.items;
  for (const d of o.drops) s.inventory[d] = (s.inventory[d] ?? 0) + 1;
  // Sigils are one-shot battle items. Resonance fusions ride along as flags and
  // are consumed (flag cleared) when used in battle.
  s.sigils = o.sigils.filter(x => !x.startsWith("res_"));
  for (const res of ["res_nullward", "res_dawnchorus", "res_homegrav"]) {
    if (!o.sigils.includes(res)) s.flags["fuse_" + res] = false;
  }

  if (o.result === "lose") {
    game.replace(new DialogueScene([
      { who: "NARRATOR", text: "The lamp gutters... but memory is stubborn. You wake at the last shrine, whole but poorer." },
    ], () => {
      // Revive with half hp. Chapters 2-6 wake in the Fold. Chapter 1 and the
      // Margin have no road back from the Fold, so they wake at the chapter start.
      // Half of max HP: half of the battle's leftover 1 HP left every later fight lost.
      for (const p of s.party) {
        const cls = CLASSES[p.classId] ?? CLASSES["Lamplighter"];
        p.hp = Math.max(1, Math.round(statsAtLevel(cls, p.level).hp / 2));
      }
      if (s.chapter >= 2 && s.chapter <= 6) { s.mapId = "hub"; s.px = 14; s.py = 8; }
      else { s.mapId = startMapFor(s.chapter); s.px = startX(s.chapter); s.py = startY(s.chapter); }
      game.replace(new OverworldScene(game.ctx(), s.mapId, s.px, s.py, makeHooks(game)));
    }));
    return;
  }

  if (o.result === "win" && flag) s.flags[flag] = true;

  if (o.result === "win" && isBoss) {
    // Chapter 9: the choice beat, then the ending the player wrote.
    if (s.chapter === 9) {
      game.push(new DialogueScene(CH9_CHOICE, (r) => {
        game.pop();
        applyResult(game, r);
        const endScript = s.flags["ending_rewrite"] ? CH9_END_REWRITE
          : s.flags["ending_close"] ? CH9_END_CLOSE
          : CH9_END_INSCRIBE;
        game.push(new DialogueScene(endScript, (r2) => {
          game.pop();
          applyResult(game, r2);
          saveGame(s);
          game.replace(new DialogueScene([
            { who: "NARRATOR", text: "ACT II COMPLETE. The Margin remembers your edit." },
          ], () => {
            game.replace(new TitleScene());
          }));
        }));
      }));
      return;
    }
    const scripts = ALL_SCRIPTS[s.chapter];
    if (scripts) {
      game.push(new DialogueScene(scripts.afterBoss, (r) => {
        game.pop();
        applyResult(game, r);
        if (r.chapterEnd) {
          if (s.chapter >= 6 && s.act < 2) {
            // Act 1 complete -> title (ACT II is offered there).
            game.replace(new DialogueScene([
              { who: "NARRATOR", text: "HOLLOW SUN COMPLETE. Thank you for playing." },
            ], () => {
              game.replace(new TitleScene());
            }));
          } else if (s.chapter >= 9) {
            // Act 2 finished without a choice beat (safety): back to title.
            game.replace(new DialogueScene([
              { who: "NARRATOR", text: "ACT II COMPLETE." },
            ], () => {
              game.replace(new TitleScene());
            }));
          } else {
            s.chapter++;
            s.mapId = startMapFor(s.chapter);
            s.px = startX(s.chapter); s.py = startY(s.chapter);
            s.flags["ch" + s.chapter + "_opened"] = false;
            setChapterMood(s.chapter);
            saveGame(s);
            game.replace(new OverworldScene(game.ctx(), s.mapId, s.px, s.py, makeHooks(game)));
            const next = ALL_SCRIPTS[s.chapter];
            if (next) {
              s.flags["ch" + s.chapter + "_opened"] = true;
              game.push(new DialogueScene(next.open, (r2) => { game.pop(); applyResult(game, r2); }));
            }
          }
        }
      }));
      return;
    }
  }

  // Character Voices: post-battle banter, once per pair per chapter.
  if (o.result === "win") {
    const banter = pickBanterPair(s.party.map(p => p.id));
    if (banter) {
      const flag = `banter_${banter.key}_${s.chapter}`;
      if (!s.flags[flag]) {
        s.flags[flag] = true;
        saveGame(s);
        game.push(new DialogueScene(banter.script, () => {
          game.pop();
          game.replace(new OverworldScene(game.ctx(), s.mapId, s.px, s.py, makeHooks(game)));
        }));
        return;
      }
    }
  }

  // normal battle end: back to overworld
  const hooks = makeHooks(game);
  game.replace(new OverworldScene(game.ctx(), s.mapId, s.px, s.py, hooks));
}

// --- Audio helpers ---
// Music mood follows the current chapter; boss battles swap in the boss mood.
// Act 2 chapters get their own moods: draft-space calm, filing stacks, blank.
function moodForChapter(ch: number): Mood {
  if (ch === 7) return MARGIN_MOOD;
  if (ch === 8) return STACKS_MOOD;
  if (ch >= 9) return BLANK_MOOD;
  return CHAPTER_MOODS[Math.min(Math.max(ch, 1), CHAPTER_MOODS.length) - 1];
}
function setChapterMood(ch: number) {
  getSequencer().setMood(moodForChapter(ch), ch * 7919);
}
function setBossMood() {
  const act2 = (game.state?.act ?? 1) >= 2;
  getSequencer().setMood(act2 ? ACT2_BOSS_MOOD : BOSS_MOOD, act2 ? 777 : 666);
}
// Fire an SFX only when the player has them enabled.
function sfx(name: SfxName) {
  if (game.state?.sfxOn) playSfx(name);
}

// --- Boot ---
export function boot() {
  const canvas = document.getElementById("screen") as HTMLCanvasElement | null;
  if (!canvas) throw new Error("missing #screen canvas");
  canvas.width = 240; canvas.height = 240;
  game = new Game(canvas, freshState());
  game.push(new TitleScene());
  game.start();
  // global key handling: M for menu from overworld, T for telemetry, B/N audio toggles
  window.addEventListener("keydown", (e) => {
    if (e.key === "m" || e.key === "M") {
      const top = game.stack[game.stack.length - 1];
      if (top instanceof OverworldScene) game.push(new MenuScene(game.ctx()));
    }
    if (e.key === "t" || e.key === "T") {
      import("./core/telemetry.ts").then(m => m.dumpTelemetry(game.state));
    }
    if (e.key === "b" || e.key === "B") {
      game.state.musicOn = !game.state.musicOn;
      getSequencer().setMuted(!game.state.musicOn);
      if (game.state.musicOn) setChapterMood(game.state.chapter);
      saveGame(game.state);
    }
    if (e.key === "n" || e.key === "N") {
      game.state.sfxOn = !game.state.sfxOn;
      setSfxMuted(!game.state.sfxOn);
      saveGame(game.state);
    }
  });
  // Browsers require a user gesture before audio can start. The first
  // keydown/click/pointerdown initializes the AudioContext and applies the
  // persisted mute flags + current chapter mood.
  const startAudio = () => {
    initAudio();
    setSfxMuted(!game.state.sfxOn);
    getSequencer().setMuted(!game.state.musicOn);
    if (game.state.musicOn) setChapterMood(game.state.chapter);
    window.removeEventListener("keydown", startAudio);
    window.removeEventListener("pointerdown", startAudio);
  };
  window.addEventListener("keydown", startAudio);
  window.addEventListener("pointerdown", startAudio);
}

// expose for index.html; also keep the live Game for debugging/tests
let game: Game;
(globalThis as Record<string, unknown>).HollowSun = {
  boot,
  get game() { return game; },
  get audio() { return { sequencer: getSequencer(), playSfx, initAudio }; },
};