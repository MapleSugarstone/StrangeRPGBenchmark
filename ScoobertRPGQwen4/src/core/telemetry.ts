// Telemetry: lightweight fun-tracking hooks.
import type { GameState } from "./state.ts";
import type { Game } from "./scene.ts";
import { MAPS } from "../world/maps.ts";
import { SOLID, tileAt } from "../world/tiles.ts";

export function trackTalk(s: GameState) { s.telemetry.talks++; }
export function trackChoice(s: GameState) { s.telemetry.choices++; }
export function trackDeath(s: GameState) { s.telemetry.deaths++; }
export function trackBattle(s: GameState) { s.telemetry.battles++; }
export function trackMechanic(s: GameState, name: string) {
  s.telemetry.mechanicUses[name] = (s.telemetry.mechanicUses[name] || 0) + 1;
}

// Track when player enters a map they've already visited (backtrack)
export function trackMapVisit(s: GameState, mapId: string) {
  const visited = (s.flags as Record<string, unknown>)["visited_" + mapId];
  if (visited) {
    s.telemetry.backtracks++;
  } else {
    s.flags["visited_" + mapId] = true;
  }
}

// Dead-zone telemetry: record the tile the player stands on. visitedTiles is
// rebuilt on every map entry (it tracks the CURRENT map only), keyed "x,y".
export function trackTileVisit(s: GameState, x: number, y: number) {
  s.telemetry.visitedTiles = { [`${x},${y}`]: 1 };
}

// Walkable tiles of a map: floor-ish tiles a player could stand on, including
// event tiles (signs/npcs/chests) since facing-to-interact makes them reachable.
function walkableTiles(mapId: string): Set<string> {
  const m = MAPS[mapId];
  if (!m) return new Set();
  const out = new Set<string>();
  for (let y = 0; y < m.rows.length; y++) {
    const row = m.rows[y];
    for (let x = 0; x < row.length; x++) {
      const c = row[x];
      const t = tileAt(m, x, y);
      if (!SOLID[t] || m.events[c]) out.add(`${x},${y}`);
    }
  }
  return out;
}

// Dead zones: walkable tiles never stood on in the current map. Empty for a
// freshly-entered map; grows as the player explores. Used to spot rooms the
// player skipped entirely.
export function deadZones(s: GameState): string[] {
  const all = walkableTiles(s.mapId);
  const out: string[] = [];
  for (const k of all) if (!s.telemetry.visitedTiles[k]) out.push(k);
  return out;
}

export function dumpTelemetry(s: GameState): void {
  const t = s.telemetry;
  const dz = deadZones(s);
  console.log("[telemetry]", JSON.stringify({
    chapter: s.chapter, map: s.mapId, talks: t.talks, choices: t.choices, deaths: t.deaths,
    battles: t.battles, backtracks: t.backtracks, mechanicUses: t.mechanicUses,
    deadZones: dz.length, deadZoneTiles: dz.slice(0, 40),
  }));
}

// Key T dumps telemetry.
export function telemetryKey(game: Game) {
  if (game.input.justPressed("t")) dumpTelemetry(game.state);
}