// Map audit: checks every door, spawn point, and event tile for softlocks.
// Usage: node --experimental-strip-types src/sim/mapAudit.ts
import { MAPS } from "../world/maps.ts";
import { CHAR_TO_TILE, SOLID, tileAt, type MapDef } from "../world/tiles.ts";

type Pt = { map: string; x: number; y: number; why: string };
const problems: string[] = [];

// Same occurrence count as OverworldScene.arrive().
function doorIndex(m: MapDef, px: number, py: number): number {
  let idx = 0;
  for (let y = 0; y <= py; y++) {
    const r = m.rows[y];
    for (let x = 0; x < Math.min(px, r.length); x++) if (r[x] === "D") idx++;
    if (y === py) break;
  }
  return idx;
}

function charAt(m: MapDef, x: number, y: number): string {
  return (m.rows[y] ?? "")[x] ?? "#";
}

// Walkable ignoring flag gates: gated events count as floor, faded ink can be re-inked.
function walkable(m: MapDef, x: number, y: number): boolean {
  if (y < 0 || y >= m.rows.length || x < 0 || x >= m.rows[y].length) return false;
  const c = charAt(m, x, y);
  const ev = m.events[c];
  if (ev && (ev.req || ev.reqNot || ev.chapter !== undefined)) return true;
  const t = tileAt(m, x, y);
  if (t === "ink") return true;
  return !SOLID[t];
}

function warpTarget(m: MapDef, x: number, y: number): { mapId: string; px: number; py: number } | null {
  const c = charAt(m, x, y);
  if (c === "D") {
    const t = m.doors?.[String(doorIndex(m, x, y))];
    return t ?? null;
  }
  const ev = m.events[c];
  if (ev?.kind === "warp") return { mapId: ev.gotoMap!, px: ev.gotoPx ?? 1, py: ev.gotoPy ?? 1 };
  return null;
}

// Entry points the game code can put the player at.
const entries: Pt[] = [
  { map: "ch1_village", x: 8, y: 1, why: "chapter 1 start" },
  { map: "ch2_static", x: 1, y: 1, why: "chapter 2 start" },
  { map: "ch3_gravity", x: 1, y: 1, why: "chapter 3 start" },
  { map: "ch4_concept", x: 1, y: 1, why: "chapter 4 start" },
  { map: "ch5_tactics", x: 1, y: 1, why: "chapter 5 start" },
  { map: "ch6_synthesis", x: 1, y: 1, why: "chapter 6 start" },
  { map: "margin_shore", x: 14, y: 11, why: "chapter 7 start" },
  { map: "margin_stacks", x: 14, y: 10, why: "chapter 8 start" },
  { map: "margin_heart", x: 14, y: 8, why: "chapter 9 start" },
  { map: "hub", x: 14, y: 8, why: "defeat respawn ch2-6" },
];
for (const m of Object.values(MAPS)) {
  for (const [k, d] of Object.entries(m.doors ?? {})) entries.push({ map: d.mapId, x: d.px, y: d.py, why: `${m.id} door ${k}` });
  for (const ev of Object.values(m.events)) if (ev.kind === "warp") entries.push({ map: ev.gotoMap!, x: ev.gotoPx ?? 1, y: ev.gotoPy ?? 1, why: `${m.id} warp` });
}

// 1. Every entry point is on the map and can take a step.
for (const e of entries) {
  const m = MAPS[e.map];
  if (!m) { problems.push(`missing map ${e.map} (${e.why})`); continue; }
  const inBounds = e.y >= 0 && e.y < m.rows.length && e.x >= 0 && e.x < m.rows[e.y].length;
  if (!inBounds) { problems.push(`${e.map} (${e.x},${e.y}) is outside the map [${e.why}]`); continue; }
  const exits = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => walkable(m, e.x + dx, e.y + dy));
  if (exits.length === 0) problems.push(`${e.map} (${e.x},${e.y}) has no walkable neighbor [${e.why}]`);
  if (!walkable(m, e.x, e.y)) problems.push(`note: ${e.map} (${e.x},${e.y}) spawns on a solid tile '${charAt(m, e.x, e.y)}' [${e.why}]`);
}

// 2. Door tiles: which ones lead nowhere.
for (const m of Object.values(MAPS)) {
  const used = new Set<string>();
  for (let y = 0; y < m.rows.length; y++) for (let x = 0; x < m.rows[y].length; x++) {
    if (m.rows[y][x] !== "D") continue;
    const i = String(doorIndex(m, x, y));
    if (m.doors?.[i]) used.add(i);
    else problems.push(`note: ${m.id} door tile (${x},${y}) has index ${i} with no target`);
  }
  for (const k of Object.keys(m.doors ?? {})) if (!used.has(k)) problems.push(`${m.id} door ${k} -> ${m.doors[k].mapId} has no door tile`);
  for (let y = 0; y < m.rows.length; y++) for (let x = 0; x < m.rows[y].length; x++) {
    const c = m.rows[y][x];
    if (!(c in CHAR_TO_TILE) && !m.events[c]) problems.push(`note: ${m.id} (${x},${y}) char '${c}' has no tile or event`);
  }
}

// 3. Reachability across warps from the chapter 1 start, and per entry point.
function flood(start: Pt): Set<string> {
  const seen = new Set<string>();
  const q: Pt[] = [start];
  while (q.length) {
    const p = q.pop()!;
    const key = `${p.map}:${p.x},${p.y}`;
    if (seen.has(key)) continue;
    const m = MAPS[p.map];
    if (!m) continue;
    seen.add(key);
    const w = warpTarget(m, p.x, p.y);
    if (w && !(p.x === start.x && p.y === start.y && p.map === start.map && start.why === "spawn")) {
      q.push({ map: w.mapId, x: w.px, y: w.py, why: "spawn" });
      continue;
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = p.x + dx, ny = p.y + dy;
      if (walkable(m, nx, ny)) q.push({ map: p.map, x: nx, y: ny, why: "" });
    }
  }
  return seen;
}

// Which maps each entry can walk out to (exit check), and boss rooms without an exit.
const reached = new Set<string>();
for (const e of entries.filter(e => e.why.endsWith("start") || e.why.startsWith("defeat respawn"))) {
  const seen = flood({ ...e, why: "spawn" });
  for (const k of seen) reached.add(k);
  const maps = [...new Set([...seen].map(k => k.split(":")[0]))];
  console.log(`${e.why.padEnd(16)} ${e.map.padEnd(14)} reaches: ${maps.join(", ")}`);
}

// 4. Event tiles that no standing tile touches.
for (const m of Object.values(MAPS)) {
  for (let y = 0; y < m.rows.length; y++) for (let x = 0; x < m.rows[y].length; x++) {
    const c = m.rows[y][x];
    const ev = m.events[c];
    if (!ev) continue;
    const solid = !walkable(m, x, y);
    if (!solid) continue;
    const touch = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => walkable(m, x + dx, y + dy));
    if (!touch) problems.push(`${m.id} event '${c}' (${ev.kind}) at (${x},${y}) has no tile to stand on beside it`);
  }
}

// 5. Event tiles the player can never stand on or beside from any chapter start.
for (const m of Object.values(MAPS)) {
  for (let y = 0; y < m.rows.length; y++) for (let x = 0; x < m.rows[y].length; x++) {
    const ev = m.events[m.rows[y][x]];
    if (!ev) continue;
    const near = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => reached.has(`${m.id}:${x + dx},${y + dy}`));
    if (!near) problems.push(`${m.id} event '${m.rows[y][x]}' (${ev.kind}) at (${x},${y}) cannot be reached`);
  }
}

console.log("\n" + (problems.length ? problems.join("\n") : "no problems"));
