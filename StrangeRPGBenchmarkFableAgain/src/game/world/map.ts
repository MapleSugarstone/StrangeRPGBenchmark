// Map data format and loader. A map is rows of characters. A character in the legend is a tile. Any other character
// is a named point standing on the map's base tile, so scenes can say "walk gram d" without coordinates.

export interface TileDef {
  ch: string;
  gen: string;
  a: number;
  b: number;
  solid: boolean;
  /** Special behavior: stone, plate, latch, gate, thin, wind, loan, pile, crate, float, pan. */
  kind: string;
  /** A number that goes with the kind: weight, need, group, limit. */
  n: number;
  /** A second number: plate group. */
  g: number;
}

export interface ActorDef {
  id: string;
  spr: string;
  at: string;
  dir?: number;
  /** Scene to run when the player talks to it. */
  talk?: string;
  /** Shown only while this condition is true. */
  if?: string;
  /** Sprite density: n normal, h outline, d dotted, s solid. */
  v?: 'n' | 'h' | 'd' | 's';
  name?: string;
  /** Walks through things and does not block. */
  ghost?: boolean;
  /** Wanders up to this many tiles from where it starts. */
  roam?: number;
  /** Carries a small light. */
  glow?: boolean;
}

export interface MapDef {
  id: string;
  name: string;
  rows: string[];
  /** Tile character under points and movable things. */
  base: string;
  /** Legend entries "c:gen,a,b[,flags]", space separated. Flags: s solid, then /kind and digits. */
  tiles: string;
  /** Tile character under specific points, when it is not the base. */
  under?: Record<string, string>;
  actors?: ActorDef[];
  /** "flag:map". Once the flag is set, arrivals at this map go to that map, at the point of the same name. */
  becomes?: string;
  /** Point to "map:point" or "map:point:dir". Stepping on the point travels. A "?cond" suffix makes it conditional. */
  exits?: Record<string, string>;
  /** Point to scene id. Stepping on the point runs the scene. */
  triggers?: Record<string, string>;
  /** Point to scene id. A sign stands there and facing it with the action key runs the scene. */
  signs?: Record<string, string>;
  /** Point to contents: "item:broth:2", "gear:hook", "grains:20", "keepsake:ladle". */
  chests?: Record<string, string>;
  /** Random encounter table. */
  area?: string;
  /** Battle zone id for fights started here. */
  zone?: string;
  music?: string;
  /** Scene that runs on arrival. */
  enter?: string;
  /** Longer names for points. */
  names?: Record<string, string>;
  /** Battle backdrop: three tile entries "gen,a,b" for far, mid, and ground. */
  back?: string;
  /** Point to scene id. The thing at the point is solid, and facing it with the action key runs the scene. */
  use?: Record<string, string>;
  /** The blank tile, as "gen,a,b". It is always solid. */
  space?: string;
  /** Ambient light, 0 to 1. Below 1 the map is lit by its lamps, its windows, and the lamp Tare carries. */
  light?: number;
  /** What shows behind the map: "sky", "drift", "fall", or "deep". A map with a blank tile gets a sky by default. */
  sky?: string;
  /** "night" makes unlit tiles go cold before they go dark. */
  tint?: string;
  /** How many small loose things rise past the map. */
  rise?: number;
  /** Scene that runs once, when stones hold down every plate on the map at the same time. */
  allDown?: string;
  /** A puzzle room: the point the player is trying to reach. The room offers step back and start again. */
  puzzle?: string;
}

export interface Loaded {
  def: MapDef;
  w: number;
  h: number;
  tiles: TileDef[];
  pts: Record<string, { x: number; y: number }[]>;
  legend: Record<string, TileDef>;
}

export function parseLegend(s: string): Record<string, TileDef> {
  const out: Record<string, TileDef> = {};
  for (const ent of s.trim().split(/\s+/)) {
    if (!ent) continue;
    const ch = ent[0];
    const [gen, a, b, flags = ''] = ent.slice(2).split(',');
    const [f, k = ''] = flags.split('/');
    const m = /^([a-z]*)(\d?)(\d?)$/.exec(k) ?? ['', '', '', ''];
    out[ch] = { ch, gen, a: +a, b: +b, solid: f.includes('s'), kind: m[1], n: m[2] === '' ? 0 : +m[2], g: m[3] === '' ? 0 : +m[3] };
  }
  return out;
}

export function loadMap(def: MapDef): Loaded {
  const legend = parseLegend(def.tiles);
  if (def.space) { const [gen, a, b] = def.space.split(','); legend[' '] = { ch: ' ', gen, a: +a, b: +b, solid: true, kind: '', n: 0, g: 0 }; }
  const h = def.rows.length;
  const w = Math.max(...def.rows.map((r) => r.length));
  const tiles: TileDef[] = [];
  const pts: Record<string, { x: number; y: number }[]> = {};
  const base = legend[def.base];
  if (!base) throw new Error('map ' + def.id + ' has no base tile ' + def.base);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const ch = def.rows[y][x] ?? ' ';
      let t = legend[ch];
      if (!t) {
        if (ch === ' ') t = legend[' '] ?? { ch: ' ', gen: 'void', a: 0, b: 0, solid: true, kind: '', n: 0, g: 0 };
        else {
          (pts[ch] ??= []).push({ x, y });
          const u = def.under?.[ch];
          t = (u && legend[u]) || base;
        }
      }
      tiles.push(t);
    }
  }
  return { def, w, h, tiles, pts, legend };
}

/** Finds a point by its character or by a longer name. */
export function pointOf(m: Loaded, name: string): { x: number; y: number } | null {
  const ch = m.def.names?.[name] ?? name;
  return m.pts[ch]?.[0] ?? null;
}
