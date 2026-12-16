// Tiles and map data.
export type TileId = "floor" | "wall" | "water" | "tree" | "grass" | "door" | "chest" | "sign" | "floorDark" | "floorGlow" | "bridge" | "ink" | "lampPost" | "shelve";

export const SOLID: Record<TileId, boolean> = {
  floor: false, wall: true, water: true, tree: true, grass: false,
  door: false, chest: false, sign: true, floorDark: false, floorGlow: false, bridge: false,
  ink: true, lampPost: true, shelve: true,
};

export const CHAR_TO_TILE: Record<string, TileId> = {
  ".": "floor", "#": "wall", "~": "water", "T": "tree", ",": "grass",
  "D": "door", "C": "chest", "S": "sign", "d": "floorDark", "g": "floorGlow", "=": "bridge",
  "%": "ink", "L": "lampPost", "W": "shelve", "!": "sign", "H": "floor", "q": "floor", "f": "floor",
};

export interface MapDef {
  id: string;
  name: string;
  rows: string[];
  // entity markers: characters in rows map to events
  events: Record<string, MapEvent>;
  // where D-linked doors go, keyed by "Dn" occurrence index in reading order
  doors: Record<string, { mapId: string; px: number; py: number }>;
  bg: string; // page/canvas tint for the map mood
  musicMood?: string;
  // Atmosphere Pass: per-chapter ambience. `mood` is a dithered full-screen tint
  // color; `ambient` names a particle drift (ash/static/motes/sparks). Integer
  // pixels only — tints are checkerboard dither, never alpha blends (no-mixel).
  mood?: string;
  ambient?: "ash" | "static" | "motes" | "sparks";
  // World Secrets: a one-shot atmospheric line shown the first time the player
  // enters this map (guarded by an `ambient_<mapId>` flag).
  enterText?: string;
  // Act 2 (The Margin): this map is draft-space; tiles render in the margin palette.
  margin?: boolean;
  // No random fights on this map.
  calm?: boolean;
}

export interface MapEvent {
  kind: "npc" | "enemy" | "chest" | "sign" | "echo" | "gravity" | "warp" | "boss" | "ink" | "lamp" | "puzzle" | "quirk" | "fragment";
  npcId?: string;      // dialogue script key
  enemyId?: string;    // battle group key
  itemId?: string;     // chest loot
  text?: string;       // sign / echo text
  flag?: string;       // set this flag when triggered
  quest?: string;      // fragment: which quest chain this collectible belongs to
  once?: boolean;
  gotoMap?: string;    // warp target
  gotoPx?: number; gotoPy?: number;
  req?: string;        // flag that must be set for this event to exist/fire
  reqNot?: string;     // flag that must NOT be set
  chapter?: number;    // only fire on/after this chapter
  puzzle?: string;     // puzzle id (kind "puzzle"): opens the puzzle scene/log entry
  inkFlag?: string;    // kind "ink": flag set when this faded tile is re-inked
}

export function mapWidth(m: MapDef): number { return Math.max(...m.rows.map(r => r.length)); }
export function mapHeight(m: MapDef): number { return m.rows.length; }
export function tileAt(m: MapDef, x: number, y: number): TileId {
  if (y < 0 || y >= m.rows.length) return "wall";
  const row = m.rows[y];
  const c = x >= 0 && x < row.length ? row[x] : "#";
  return CHAR_TO_TILE[c] ?? "wall";
}