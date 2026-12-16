// Sprite Forge: procedural 8x8 sprites, max 3 colors, deterministic from seed.
// A sprite is 64 cells; each cell is -1 (transparent) or a palette index 0..2.
//
// Design rules (old-console constraints + pixel-art craft):
// - Silhouette first: every archetype reads as a shape, not noise.
// - Palette roles: 0 = dark (outline/feet/shadow), 1 = main body, 2 = accent
//   (eyes, glows, gems). Light comes from above: highlights up top, dark feet.
// - Dither (checkerboard) shading stands in for extra colors — no alpha, no
//   mixels, everything on the same integer grid.
// - Characters are asymmetric on purpose (lantern, horn, tail, wing) so seeds
//   produce distinct silhouettes; mirrored symmetry is reserved for tiles.
// - Art is authored as row strings ("." transparent) and perturbed per seed,
//   so variation never degrades a hand-checked shape.

export type Palette = [string, string, string]; // [black/dark, colorA, colorB]

export type SpriteKind =
  | "creature" | "hero" | "npc" | "boss"
  | "tree" | "rock" | "water" | "wall" | "floor" | "grass"
  | "door" | "chest" | "sign" | "item" | "sigil" | "lamp";

// --- PRNG (mulberry32) ---
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export type Sprite = Int8Array; // 64 cells, -1 transparent, 0..2 palette idx

function blank(): Sprite { return new Int8Array(64).fill(-1); }
function set(s: Sprite, x: number, y: number, v: number) {
  if (x >= 0 && x < 8 && y >= 0 && y < 8) s[y * 8 + x] = v;
}
function get(s: Sprite, x: number, y: number): number { return s[y * 8 + x]; }

// Parse hand-authored 8x8 art: "." transparent, "0"/"1"/"2" palette indices.
function art(rows: string[]): Sprite {
  const s = blank();
  for (let y = 0; y < 8; y++) {
    const row = rows[y] ?? "";
    for (let x = 0; x < 8; x++) {
      const c = row[x] ?? ".";
      if (c >= "0" && c <= "2") s[y * 8 + x] = c.charCodeAt(0) - 48;
    }
  }
  return s;
}

// Mirror the left half (x 0..3) onto the right half (x 7..4). Tiles only.
function mirror(s: Sprite) {
  for (let y = 0; y < 8; y++)
    for (let x = 0; x < 4; x++)
      s[y * 8 + (7 - x)] = s[y * 8 + x];
}

// Checkerboard-dither a region: some "1" cells become "0" (shadow), giving
// shading depth without a fourth color.
function dither(s: Sprite, x0: number, y0: number, x1: number, y1: number, mod: number) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (get(s, x, y) === 1 && (x + y) % mod === 0) set(s, x, y, 0);
  }
}

// --- Creature archetypes (six distinct silhouettes, seed picks one) ---

// Slime: dome body, dithered under-shadow, two accent eyes, seeded drip.
function artSlime(r: () => number): Sprite {
  const s = art([
    "........",
    "...11...",
    "..1111..",
    ".111111.",
    ".121121.",
    ".111111.",
    ".011110.",
    ".000000.",
  ]);
  if (r() < 0.5) set(s, 2, 1, 1); else set(s, 5, 1, 1); // drip side
  if (r() < 0.12) { set(s, 2, 4, 1); set(s, 5, 4, 1); } // rare blink (eyes dim)
  dither(s, 1, 5, 6, 5, 2);                             // under-shadow
  return s;
}

// Moth: spread wings with accent dust, fuzzy body, antennae, dark tail.
function artMoth(r: () => number): Sprite {
  const s = art([
    ".2....2.",
    ".12..21.",
    ".112211.",
    "..1121..",
    ".112211.",
    ".12..21.",
    "..1..1..",
    "...00...",
  ]);
  if (r() < 0.5) { set(s, 1, 2, 2); set(s, 6, 2, 2); } // extra wing dust
  if (r() < 0.5) set(s, 3, 0, 2); else set(s, 4, 0, 2); // antenna tip glow
  dither(s, 1, 4, 2, 5, 2); dither(s, 5, 4, 6, 5, 2);   // wing shadow
  return s;
}

// Hound: long low body, head + snout to one side, tail up, dark legs.
function artHound(r: () => number): Sprite {
  const s = art([
    "........",
    ".0.....0",
    ".11...10",
    ".1111110",
    ".1211111",
    ".1111110",
    ".0.0.0.0",
    "........",
  ]);
  // seeded: ear rises above the head, tail flicks up, collar glint
  if (r() < 0.5) set(s, 1, 0, 1); else set(s, 6, 0, 1);
  if (r() < 0.5) set(s, 7, 2, 1);
  if (r() < 0.5) set(s, 2, 3, 2); // collar glint on the neck
  return s;
}

// Wraith: hooded spectre, hollow accent eyes, tattered hem, inner shadow.
function artWraith(r: () => number): Sprite {
  const s = art([
    "..1111..",
    ".111111.",
    ".121121.",
    ".111111.",
    ".111111.",
    ".111111.",
    ".1.11.1.",
    ".0....0.",
  ]);
  const hem = r();
  if (hem < 0.34) { set(s, 3, 6, 0); }        // torn hem variants
  else if (hem < 0.67) { set(s, 5, 6, 0); }
  if (r() < 0.25) { set(s, 2, 2, 1); set(s, 5, 2, 1); } // rare hollow-face variant
  dither(s, 1, 4, 6, 5, 3);                                 // inner shadow
  return s;
}

// Shell: spiral snail-shell with accent core, antennae peeking out.
function artShell(r: () => number): Sprite {
  const s = art([
    "..2..2..",
    "...11...",
    "..1111..",
    ".112211.",
    ".112211.",
    ".111111.",
    ".011110.",
    ".000000.",
  ]);
  if (r() < 0.5) set(s, 2, 1, 2); else set(s, 5, 1, 2); // antenna glow side
  if (r() < 0.5) set(s, 3, 3, 1); else set(s, 4, 4, 1); // shell spin break
  dither(s, 1, 5, 6, 5, 2);                               // under-shadow
  return s;
}

// Insect: carapace with accent stripe, six legs, mandibles, rear legs out.
function artInsect(r: () => number): Sprite {
  const s = art([
    "0......0",
    ".0.11.0.",
    "..0110..",
    ".012210.",
    ".011110.",
    "..0110..",
    ".0.11.0.",
    "0......0",
  ]);
  if (r() < 0.5) { set(s, 3, 3, 2); set(s, 4, 3, 2); } // stripe widen
  if (r() < 0.5) set(s, 1, 6, 1); else set(s, 6, 6, 1); // leg stance
  dither(s, 2, 4, 5, 4, 2);                               // carapace shadow
  return s;
}

const CREATURE_ARTS: ((r: () => number) => Sprite)[] = [
  artSlime, artMoth, artHound, artWraith, artShell, artInsect,
];

function genCreature(r: () => number): Sprite {
  return CREATURE_ARTS[Math.floor(r() * CREATURE_ARTS.length)](r);
}

// --- Characters ---

// Hero (Wren, the lamp-bearer): wide-brim hat, cloak, lantern held out to
// one side — the prop gives the silhouette its identity. Seeded: hat band
// glint, cloak shadow side, lantern swing.
function genHero(r: () => number): Sprite {
  const s = art([
    "...0000.",
    "..000000",
    "...1221.",
    "..111111",
    ".1111112",
    ".1111102",
    "..0110..",
    "..0..0..",
  ]);
  if (r() < 0.5) set(s, 4, 0, 2);   // hat-band glint on the crown
  dither(s, 1, 4, 3, 5, 2);         // cloak shadow on the lantern-less side
  if (r() < 0.4) set(s, 6, 4, 1); else set(s, 6, 5, 1); // lantern swing
  return s;
}

// NPC: robed villager with hood; seeded variants add a staff, basket, or hat.
function genNpc(r: () => number): Sprite {
  const s = art([
    "...00...",
    "..0110..",
    "..0110..",
    ".011110.",
    ".011110.",
    ".011110.",
    "..0110..",
    "..0..0..",
  ]);
  const v = r();
  if (v < 0.34) { set(s, 6, 1, 2); set(s, 6, 2, 0); set(s, 6, 3, 0); set(s, 6, 4, 0); set(s, 6, 5, 0); } // staff
  else if (v < 0.67) { set(s, 1, 5, 2); set(s, 2, 5, 2); } // basket
  else { set(s, 2, 0, 0); set(s, 5, 0, 0); set(s, 3, 0, 1); set(s, 4, 0, 1); } // wide hat
  dither(s, 1, 4, 6, 5, 3);
  return s;
}

// Boss: crowned idol — horns, glowing eyes, dithered robe, dark base.
// Imposing at scale 4 (battle + title screen sun).
function genBoss(r: () => number): Sprite {
  const s = art([
    "2......2",
    ".2....2.",
    ".000000.",
    "01111110",
    "01211210",
    "01111110",
    "01111110",
    "00000000",
  ]);
  const spike = 1 + Math.floor(r() * 2); // crown spike height
  for (let y = 0; y < spike; y++) { set(s, 1, y, 0); set(s, 6, y, 0); }
  if (r() < 0.4) { set(s, 2, 4, 2); set(s, 5, 4, 2); } // eye glow row
  dither(s, 1, 5, 6, 6, 2);                            // robe shadow
  return s;
}

// --- Tiles ---

// Tree: layered canopy (light top, dithered middle, dark underside) on a trunk.
function genTree(r: () => number): Sprite {
  const s = art([
    "...11...",
    "..1111..",
    ".111111.",
    "11111111",
    ".111111.",
    "..1111..",
    "...00...",
    "...00...",
  ]);
  dither(s, 1, 2, 6, 4, r() < 0.5 ? 2 : 3); // canopy shade
  if (r() < 0.5) { set(s, 2, 2, 2); set(s, 5, 3, 2); }       // fruit/spores
  else if (r() < 0.5) { set(s, 4, 1, 2); }                    // single blossom
  return s;
}

// Rock: faceted boulder — highlight facet up top, crack, dithered base.
function genRock(r: () => number): Sprite {
  const s = art([
    "........",
    "...11...",
    "..1111..",
    ".111111.",
    "11111111",
    "11111111",
    "00000000",
    "........",
  ]);
  if (r() < 0.5) set(s, 3, 2, 2); else set(s, 4, 2, 2); // highlight facet
  if (r() < 0.5) set(s, 2, 4, 0); else set(s, 5, 4, 0); // crack
  dither(s, 1, 5, 6, 5, 2);                              // base shadow
  return s;
}

// Water: wave bands with seeded phase + a sparkle.
function genWater(r: () => number): Sprite {
  const s = blank();
  const off = Math.floor(r() * 3);
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      let v = 1;
      if (y === (2 + off) % 8) v = 2;        // crest line
      else if (y === (5 + off) % 8) v = 0;   // trough line
      else if ((x + y + off) % 4 === 0) v = 0; // subtle ripple dither
      set(s, x, y, v);
    }
  }
  set(s, Math.floor(r() * 8), (1 + off) % 8, 2); // sparkle
  return s;
}

// Wall: running-bond bricks with mortar joints; seeded crack accent.
function genWall(r: () => number): Sprite {
  const s = art([
    "11111111",
    "10010010",
    "10010010",
    "11111111",
    "01001001",
    "01001001",
    "11111111",
    "00000000",
  ]);
  const crack = Math.floor(r() * 4);
  set(s, 1 + crack, 1 + (crack % 2) * 4, 2); // crack glint
  if (r() < 0.4) set(s, 6 - crack, 2, 2);
  return s;
}

// Floor: worn flagstones — faint speckle, short seam dashes, seeded pebble.
// Subtle by design: floors are the ground the world is drawn on.
function genFloor(r: () => number): Sprite {
  const s = blank();
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    if (r() < 0.1) set(s, x, y, 1); // faint worn speckle
  }
  // two short seam dashes (dark), seeded positions — flagstone edges
  const seamY = 1 + Math.floor(r() * 6);
  const seamX0 = Math.floor(r() * 5);
  for (let k = 0; k < 3; k++) set(s, seamX0 + k, seamY, 0);
  const seamX = 1 + Math.floor(r() * 6);
  const seamY0 = Math.floor(r() * 5);
  for (let k = 0; k < 3; k++) if (get(s, seamX, seamY0 + k) !== 0) set(s, seamX, seamY0 + k, 0);
  // pebble + rare glint
  set(s, Math.floor(r() * 8), Math.floor(r() * 8), 1);
  if (r() < 0.35) set(s, Math.floor(r() * 8), Math.floor(r() * 8), 2);
  return s;
}

// Grass: seeded tufts (dense at the bottom, sparse at the top) + flowers.
function genGrass(r: () => number): Sprite {
  const s = blank();
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const p = y < 3 ? 0.16 : y < 6 ? 0.28 : 0.4;
    if (r() < p) set(s, x, y, 1);
  }
  // a couple of tall blades catch the light
  const bx = Math.floor(r() * 8);
  set(s, bx, 1, 1); set(s, bx, 2, 1);
  // flowers
  if (r() < 0.6) set(s, Math.floor(r() * 8), 2 + Math.floor(r() * 4), 2);
  if (r() < 0.3) set(s, Math.floor(r() * 8), 2 + Math.floor(r() * 4), 2);
  return s;
}

// Door: framed panel with an accent latch and seeded arch glint.
function genDoor(r: () => number): Sprite {
  const s = art([
    "00000000",
    "01111110",
    "01000010",
    "01022010",
    "01022010",
    "01000010",
    "01111110",
    "00000000",
  ]);
  if (r() < 0.5) set(s, 3, 1, 2); else set(s, 4, 1, 2); // arch glint
  return s;
}

// Chest: banded lid, accent lock plate, seeded gem.
function genChest(r: () => number): Sprite {
  const s = art([
    "........",
    ".000000.",
    ".011110.",
    ".000000.",
    ".012210.",
    ".011110.",
    ".000000.",
    "........",
  ]);
  if (r() < 0.5) set(s, 3, 2, 2); else set(s, 4, 2, 2); // gem on the lid
  return s;
}

// Sign: post with a board; seeded "text" lines.
function genSign(r: () => number): Sprite {
  const s = art([
    "........",
    ".111111.",
    ".100001.",
    ".102201.",
    ".100001.",
    ".111111.",
    "...00...",
    "...00...",
  ]);
  if (r() < 0.5) { set(s, 2, 3, 0); set(s, 5, 3, 0); } // alternate text lines
  return s;
}

// Item: faceted gem/potion — dark rim, accent body, bright core.
function genItem(r: () => number): Sprite {
  const s = art([
    "...00...",
    "..0220..",
    ".022220.",
    ".021120.",
    ".021120.",
    ".022220.",
    "..0220..",
    "...00...",
  ]);
  if (r() < 0.5) set(s, 3, 1, 2); else set(s, 4, 4, 2); // core sparkle
  return s;
}

// Sigil: rune glyph — intentional strokes, seeded shape, accent heart.
function genSigil(r: () => number): Sprite {
  const s = blank();
  const strokes = 3 + Math.floor(r() * 3);
  for (let i = 0; i < strokes; i++) {
    const horiz = r() < 0.5;
    const pos = 1 + Math.floor(r() * 6);
    for (let k = 1; k <= 5; k++) {
      if (horiz) set(s, k, pos, i === 0 ? 0 : 1);
      else set(s, pos, k, i === 0 ? 0 : 1);
    }
  }
  set(s, 3 + Math.floor(r() * 2), 3 + Math.floor(r() * 2), 2);
  return s;
}

// Lamp: post lantern — dark post, glowing accent head, wide base.
function genLamp(r: () => number): Sprite {
  const s = art([
    "...00...",
    "..0220..",
    "..0220..",
    "...00...",
    "...00...",
    "...00...",
    "..0000..",
    "..0000..",
  ]);
  if (r() < 0.5) set(s, 3, 1, 2); else set(s, 4, 2, 1); // flame flicker
  return s;
}

const GEN: Record<SpriteKind, (r: () => number) => Sprite> = {
  creature: genCreature, hero: genHero, npc: genNpc, boss: genBoss,
  tree: genTree, rock: genRock, water: genWater, wall: genWall,
  floor: genFloor, grass: genGrass, door: genDoor, chest: genChest,
  sign: genSign, item: genItem, sigil: genSigil, lamp: genLamp,
};

// --- Cache & palette library ---

const cache = new Map<string, Sprite>();

export function sprite(kind: SpriteKind, seed: number | string, palette: Palette): Sprite {
  const key = `${kind}:${seed}:${palette.join(",")}`;
  let s = cache.get(key);
  if (!s) {
    s = GEN[kind](rng(typeof seed === "string" ? hashStr(seed) : seed));
    cache.set(key, s);
  }
  return s;
}

// Palettes: index 0 = black/dark, 1 = main color, 2 = accent.
export const PAL = {
  black: "#0d0d12" as string,
  wren:    ["#101018", "#e8b84b", "#7a4fd0"] as Palette, // lamp-light gold, void violet
  mote:    ["#101018", "#59e3d2", "#e8f7f2"] as Palette, // signal cyan
  ves:     ["#101018", "#d95f2b", "#f2c94c"] as Palette, // ember orange
  osk:     ["#101018", "#6f7ff2", "#c3ccff"] as Palette, // gravity indigo
  null7:   ["#101018", "#9aa0a6", "#ff3b6b"] as Palette, // dead grey, error red
  chorus:  ["#101018", "#b06fe0", "#59e3d2"] as Palette, // many-voice violet/cyan
  radiant: ["#101018", "#ffd75e", "#ff8b3d"] as Palette, // reborn sun
  enemyA:  ["#101018", "#7fae4f", "#d7e86a"] as Palette, // moss
  enemyB:  ["#101018", "#c2452d", "#f0a03c"] as Palette, // rust
  enemyC:  ["#101018", "#4f7fae", "#9fd0e8"] as Palette, // static blue
  enemyD:  ["#101018", "#8a4fae", "#e06fe0"] as Palette, // choir violet
  null:    ["#050508", "#2a2a33", "#555560"] as Palette, // the Null
  npc: ["#101018", "#8a8a96", "#c8c8d4"] as Palette,
  grass:   ["#0d0d12", "#3f6d3a", "#6da84f"] as Palette,
  water:   ["#0d0d12", "#2d5f8a", "#5fa8d3"] as Palette,
  wall:    ["#0d0d12", "#4a4a58", "#6a6a7a"] as Palette,
  floor:   ["#0d0d12", "#3a3a44", "#55555f"] as Palette,
  tree:    ["#0d0d12", "#2d5f3a", "#4f8a5f"] as Palette,
  rock:    ["#0d0d12", "#5a5a66", "#7a7a88"] as Palette,
  door:    ["#0d0d12", "#6d4a2d", "#a87a4f"] as Palette,
  chest:   ["#0d0d12", "#8a6d2d", "#e8c84f"] as Palette,
  sign:    ["#0d0d12", "#6d5a3a", "#c8b088"] as Palette,
  item:    ["#0d0d12", "#3fae6d", "#8fe8b0"] as Palette,
  sigil:   ["#0d0d12", "#b04fd0", "#59d3e3"] as Palette,
  lamp:    ["#0d0d12", "#8a6d2d", "#ffd75e"] as Palette,
} as const;