// Game state: everything persistent about a run.
import type { Palette } from "../sprites.ts";

export interface PartyMember {
  id: string;
  name: string;
  classId: string;
  level: number;
  xp: number;
  hp: number;
  mp: number;
}

export interface GameState {
  version: number;
  chapter: number;          // 1..6 (act 1), 7..9 (act 2)
  act: number;              // 1 = base game, 2 = The Margin postgame act
  embers: number;           // act-2 currency earned by understanding (puzzles, echoes, kindness)
  mapId: string;
  px: number;               // player tile x
  py: number;               // player tile y
  facing: "up" | "down" | "left" | "right";
  party: PartyMember[];
  bench: string[];          // roster ids not in party
  roster: string[];         // all recruited ids
  rosterLevels: Record<string, { level: number; xp: number }>; // track levels for all roster members
  inventory: Record<string, number>; // itemId -> count
  sigils: string[];         // crafted sigil ids
  flags: Record<string, boolean>;
  musicOn: boolean;         // music mute toggle (M)
  sfxOn: boolean;           // sfx mute toggle (N)
  telemetry: Telemetry;
}

export interface Telemetry {
  talks: number;
  choices: number;
  deaths: number;
  battles: number;
  backtracks: number;
  mechanicUses: Record<string, number>;
  chapterStartTime: number;
  // dead-zone telemetry: per-tile visit counts inside the player's current map.
  // Rebuilt on map entry; dumpTelemetry reports tiles that were walkable but
  // never stood on (candidates for dead rooms / unreachable content).
  visitedTiles: Record<string, number>;
}

export const SAVE_KEY = "hollowsun.save.v1";
export const SAVE_VERSION = 4;

export function freshState(): GameState {
  return {
    version: SAVE_VERSION,
    chapter: 1,
    act: 1,
    embers: 0,
    mapId: "ch1_village",
    px: 7, py: 12,
    facing: "down",
    party: [{ id: "wren", name: "Wren", classId: "Lamplighter", level: 1, xp: 0, hp: 22, mp: 8 }],
    bench: [],
    roster: ["wren"],
    rosterLevels: { wren: { level: 1, xp: 0 } },
    inventory: { "tonic": 2 },
    sigils: [],
    flags: {},
    musicOn: true,
    sfxOn: true,
    telemetry: {
      talks: 0, choices: 0, deaths: 0, battles: 0, backtracks: 0,
      mechanicUses: {}, chapterStartTime: Date.now(), visitedTiles: {},
    },
  };
}

// Migrate an older save in place. Currently the only gap is v1 -> v2: saves
// written before rosterLevels existed need every roster member defaulted to
// level 1/xp 0 so levelFor() doesn't silently read 1 anyway (and the field is
// present for menu/battle sync). Telemetry also gains the new visitedTiles map.
function migrate(s: GameState & Record<string, unknown>): GameState | null {
  const v = typeof s.version === "number" ? s.version : 0;
  if (v === SAVE_VERSION) return s as GameState;
  if (v < 1 || v > SAVE_VERSION) return null; // unknown / future save: discard
  if (v < 2) {
    // v1 -> v2: fill rosterLevels from party if missing, and seed telemetry.visitedTiles
    const roster = Array.isArray(s.roster) ? (s.roster as string[]) : [];
    const party = Array.isArray(s.party) ? (s.party as PartyMember[]) : [];
    const rl: Record<string, { level: number; xp: number }> = {};
    for (const id of roster) rl[id] = { level: 1, xp: 0 };
    for (const p of party) rl[p.id] = { level: p.level ?? 1, xp: p.xp ?? 0 };
    (s as Record<string, unknown>).rosterLevels = rl;
    const t = (s.telemetry ?? {}) as unknown as Record<string, unknown>;
    t.visitedTiles = t.visitedTiles ?? {};
    (s as Record<string, unknown>).telemetry = t;
    s.version = 2;
  }
  if (s.version < 3) {
    // v2 -> v3: audio mute flags default to on
    (s as Record<string, unknown>).musicOn = (s as Record<string, unknown>).musicOn ?? true;
    (s as Record<string, unknown>).sfxOn = (s as Record<string, unknown>).sfxOn ?? true;
    s.version = 3;
  }
  if (s.version < 4) {
    // v3 -> v4: act scaffolding for the postgame act (The Margin)
    (s as Record<string, unknown>).act = 1;
    (s as Record<string, unknown>).embers = 0;
    s.version = 4;
  }
  return s as GameState;
}

export function serialize(s: GameState): string { return JSON.stringify(s); }
export function deserialize(json: string): GameState | null {
  try {
    const s = JSON.parse(json) as GameState & Record<string, unknown>;
    return migrate(s);
  } catch { return null; }
}

export function saveGame(s: GameState) {
  try { localStorage.setItem(SAVE_KEY, serialize(s)); } catch { /* ignore */ }
}
export function loadGame(): GameState | null {
  try {
    const j = localStorage.getItem(SAVE_KEY);
    return j ? deserialize(j) : null;
  } catch { return null; }
}
export function hasSave(): boolean {
  try { return localStorage.getItem(SAVE_KEY) !== null; } catch { return false; }
}