// Every sprite is 8 by 8 with black and two colors. Some are drawn here by hand and the rest are generated.
import { S, C, type Sprite } from '../gfx/screen';

export type Pair = [number, number];
interface Art { s: Sprite; c: Pair }
const A = (rows: string, c1: number, c2: number): Art => ({ s: S(rows), c: [c1, c2] });

export const ART: Record<string, Art> = {
  // The Stone, from freshly dropped to the end of the walk.
  stone_j: A('...bb.b./.bbaabab/bakaaaab/baaaaabb/baaakaab/.baaaaab/.bakaab./..bbbb..', C.D, C.G),
  stone: A('..bbbb../.baaaab./bakaaaab/baaaaaab/baaakaab/baaaaaab/.bakaab./..bbbb..', C.D, C.G),
  stone_s: A('......../..bbb.../.baaab../.bakab../.baaab../..bbb.../......../........', C.D, C.G),
  o_lichen: A('......../.ab...../ab....../a......./......../......../......../........', C.L, C.M),
  o_cut: A('......../.....b../......b./......b./......b./......b./.....b../........', C.G, C.W),
  o_rust: A('......../......../......a./.....ab./......a./.....a../......../........', C.R, C.E),
  o_band: A('......../......../......../abababab/......../......../......../........', C.G, C.W),

  keeper: A('......../...bb.../...bb.../..aaaa../.aaaaaa./.aaaaaa./..b..b../........', C.W, C.S),
  child: A('......../......../...bb.../...bb.../..aaaa../..aaaa../..b..b../........', C.W, C.S),
  one: A('...bb.../...bb.../..aaaa../.aaaaaa./..aaaa../..aaaa../..a..a../..b..b..', C.W, C.S),
  king: A('.b.b.b../.bbbbb../..bbb.../.aabaa../.aaaaa../.aaaaa../aaaaaaa./aaaaaaa.', C.G, C.Y),
  brace: A('...bb.../...bb.../.aaaaaa./aaaaaaaa/a.aaaa.a/..aaaa../..a..a../..a..a..', C.O, C.S),
  thole: A('......../...bb.../...bb.../..bbbb../.bbbbbb./.aaaaaa./aaaaaaaa/a......a', C.G, C.S),
  seated: A('......../..aaaa../.aabaaa./aaaaaaaa/aabaaaba/aaaaaaaa/aaaaaaaa/.aaaaaa.', C.G, C.W),
  us: A('......../..ab.a../.aabaab./.abbaba./..aabba./.abaab../..a.ba../........', C.L, C.M),
  count: A('...a..../..aa..a./..ab.a../a.aaa.../.aabaa../..aaa.../..aba.../.bbbbb..', C.Y, C.D),

  e_frost: A('...a..../.a.a.a../..aba.../aabbbaa./..aba.../.a.a.a../...a..../........', C.I, C.W),
  e_drift: A('......../..aaaa../.aabbaa./aaabbaaa/aaaaaaaa/.aabaaa./..aaaa../........', C.T, C.G),
  e_flood: A('..bb..../.bbbb.../bbaabb.b/baaaabbb/aaaaaaab/aaaaaaaa/aaaaaaaa/aaaaaaaa', C.B, C.W),
  e_brace: A('...bb.../...bb.../.aaaaaa./aaaaaaaa/a.aaaa.a/..aaaa../..a..a../..a..a..', C.O, C.S),
  e_key: A('aaaaaaaa/abaaaaba/.aaaaaa./.aabbaa./..aaaa../..aaaa../...aa.../...aa...', C.G, C.W),
  e_butt: A('......aa/.....aab/....aaba/...aabaa/..aabaaa/.aabaaaa/aabaaaaa/abaaaaaa', C.G, C.D),
  e_bell: A('...bb.../..abba../..aaaa../.aaaaaa./.aaaaaa./aaaaaaaa/...bb.../...bb...', C.O, C.Y),
  e_rust: A('..a..a../.aaa.aa./aabaaaa./.aaabaaa/aaaaaab./.abaaaa./..aa.aa./...a....', C.R, C.E),
  e_spot: A('......../..a...../.aaa.a../.abaaa../..aaba../...aa.../......../........', C.R, C.E),
  e_ice: A('bbbbbbbb/bbabbbab/aabaabba/aaaakaaa/aakaaaaa/aaaaaaka/akaaaaaa/aaaaaaaa', C.I, C.W),
  e_grip: A('a......a/aa....aa/.aa..aa./.aabbaa./..abba../..abba../.aa..aa./aa....aa', C.I, C.W),
  q_drone: A('a..aa..a/.a.aa.a./..abba../.abbbba./.abkkba./..abba../...aa.../..a..a..', C.C, C.D),
  q_tiller: A('......../..aaaa../.abbbba./.abkkba./.aaaaaa./bbbbbbbb/b.b.b.bb/bbbbbbbb', C.C, C.D),

  // Damage type and status icons.
  i_crush: A('aaaaaaa./.aaaaa../.aaaaa../..aaa.../..aaa.../...a..../...a..../........', C.G, C.W),
  i_cut: A('......a./.....aa./....aa../...aa.../..aa..../.ba...../bb....../........', C.W, C.S),
  i_rot: A('......../..a.a.../.aaaa.../.aabaa../..aaaa../.a.aa.../......../........', C.L, C.M),
  i_cold: A('...a..../.a.a.a../..aaa.../aaaaaaa./..aaa.../.a.a.a../...a..../........', C.I, C.W),
  i_burn: A('...a..../..aa..../..aba.../.aabaa../.abbba../.abbba../..aaa.../........', C.E, C.Y),
  i_awe: A('......../...a..../..aba.../.abbba../..aba.../...a..../......../........', C.Y, C.W),
  i_heir: A('......../......../...aa.../..aaaa../..aaaa../...aa.../......../........', C.S, C.W),
  i_feud: A('......../.a...a../..a.a.../...a..../..a.a.../.a...a../......../........', C.R, C.E),
  i_cover: A('......../..aa..../.aaba.../.abaa.../..aaa.a./...aaa../......../........', C.L, C.M),
  i_guard: A('.aaaaa../.abbba../.abbba../.abbba../..aba.../...a..../......../........', C.G, C.W),
  i_seal: A('......../.aaaaa../.a.b.a../.abbba../.a.b.a../.aaaaa../......../........', C.C, C.W),
  i_cur: A('a......./aa....../aaa...../aaaa..../aaa...../aa....../a......./........', C.W, C.Y),
  i_down: A('......../aaaaaaa./.aaaaa../..aaa.../...a..../......../......../........', C.W, C.Y),
  i_jar: A('..aaa.../...a..../..aaa.../.aabaa../.abbba../.aabaa../..aaa.../........', C.S, C.W),

  // Carvings.
  c_cup: A('......../..aaa.../.a...a../.a.a.a../.a...a../..aaa.../......../........', C.G, C.W),
  c_ring: A('.a...a../...a..../a.....a./..a.a.../.....a../.a.a..../....a.a./a.......', C.G, C.W),
  c_spiral: A('.aaaaa../a.....a./a.aaa.a./a.a.a.a./a.a...a./a.aaaaa./a......./.aaaaaa.', C.G, C.W),
  c_row: A('......../a.a.a.a./a.a.a.a./a.a.a.a./a.a.a.a./a.a.a.a./......../........', C.G, C.W),
  c_law: A('aaa.aa.a/......../aa.aaa.a/......../a.aa.aaa/......../aaaa.a.a/........', C.Y, C.W),
  c_steps: A('a......./aa....../aaa...../aaaa..../aaaaa.../aaaaaa../aaaaaaa./aaaaaaaa', C.G, C.W),
  c_tag: A('aaaaaaa./a.....a./a.aaa.a./a.a.a.a./a.aaa.a./a...a.a./a.aaa.a./aaaaaaa.', C.C, C.W),
  c_thorn: A('...a..../...a..a./a..a.a../.a.aa.../..aaa.../aaaaaaa./..aaa.../.a.a.a..', C.Y, C.W),
  c_oath: A('......../aaa.aaa./......../aa.aaaa./......../aaaa.aa./......../aaaaaaa.', C.W, C.S),
  c_own: A('..aaa.../.a...a../a.a.a.a./a..a..a./a.a.a.a./.a...a../..aaa.../........', C.W, C.Y),

  // Things in the wake and on the maps.
  w_camp: A('......../...b..../..bbb.../.bbbbb../.bb.bb../......a./.....aaa/........', C.E, C.S),
  w_huts: A('......../.aa...../aaaa..a./abba.aaa/abba.aba/.....aba/......../........', C.O, C.S),
  w_village: A('.a...b../aaa..b../aba.aaa./....aba./.aa...../aaaa.aa./abba.ab./........', C.O, C.G),
  w_town: A('aaaaaaaa/a.b..b.a/a.bb.b.a/a......a/a.bb.b.a/a.b..bba/a......a/aaa..aaa', C.G, C.O),
  w_ruin: A('a......./a..b...a/aa.....a/.....b../.b....../a......a/aa..b.aa/.a....a.', C.D, C.G),
  w_dome: A('......../..aaaa../.abbbba./abbbbbba/abbbbbba/aaaaaaaa/......../........', C.C, C.D),
  hearth: A('......../...b..../..bab.../..aba.../.aabaa../..aaa.../.kkkkk../........', C.E, C.Y),
  sledge: A('......../......../aaaaaaaa/abababab/aaaaaaaa/.b....b./bbb..bbb/........', C.T, C.S),
  rope: A('......../......../......../a.a.a.a./.a.a.a.a/......../......../........', C.S, C.O),
  lamp: A('...a..../..aaa.../..aba.../..aba.../..aaa.../...a..../...a..../..aaa...', C.O, C.Y),
  ball: A('......../......../......../..aa..../.aaba.../.aaaa.../..aa..../........', C.O, C.Y),
  thorn: A('...a..../...a..a./a..a.a../.a.aa.../..aaa.../..aaa.../..aaa.../.aaaaa..', C.Y, C.D),
  door: A('aaaaaaaa/abbbbbba/abkkkkba/abkkkkba/abkbbkba/abkkkkba/abkkkkba/abkkkkba', C.D, C.Y),
  door_open: A('aaaaaaaa/abbbbbba/ab....ba/ab....ba/ab....ba/ab....ba/ab....ba/ab....ba', C.D, C.Y),
  socket: A('aaaaaaaa/aa.kk.aa/a.kkkk.a/akkkkkka/akkkkkka/akkkkkka/a.kkkk.a/aaaaaaaa', C.G, C.D),
  hole: A('......../..aaaa../.akkkka./.akkkka./.akkkka./..aaaa../......../........', C.T, C.D),
  gate: A('aaaaaaaa/abababab/abababab/abababab/abababab/abababab/abababab/abababab', C.G, C.O),
  plinth: A('......../......../......../......../.aaaaaa./abbbbbba/aaaaaaaa/aaaaaaaa', C.G, C.D),
  scope: A('......b./.....bb./....bb../..aabb../.aaaa.../.aaaa.../..aa..../.aaaa...', C.D, C.C),
  title_e: A('aaaaaaa./aa...../aa...../aaaaa.../aa...../aa...../aaaaaaa./........', C.G, C.W),
};

export const art = (id: string): Art => ART[id] ?? ART.stone;

function rng(seed: number): () => number {
  let a = (seed * 2654435761) | 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
}

const cache = new Map<string, Sprite>();
function cached(key: string, make: () => Sprite): Sprite {
  let s = cache.get(key);
  if (!s) { s = make(); cache.set(key, s); }
  return s;
}

const BODY = [
  ['....bb..', '....bb..', '...bb...', '..bbb...', '..bb....', '.b..b...', 'b....b..', '........'],
  ['...bb...', '...bb...', '..bbbb..', '.bbbbbb.', '..bbbb..', '..b..b..', '..b..b..', '..a..a..'],
  ['...bb...', '...bb...', '..bbbb..', '.bbbbbb.', '.aaaaaa.', '..aaaa..', '..aaaa..', '.aaaaaa.'],
];
const HEAD: Record<number, string[]> = {
  1: ['...bb...', '...bb...'],
  2: ['..b..b..', '...bb...'],
  3: ['..bbbb..', '...bb...'],
  4: ['..bbbb..', '..bkkb..'],
  5: ['.bbbbbb.', '..bkkb..'],
};

/** One of the Quick. The soft parts take the family color and the hardened parts are gray, and the gray climbs with age. */
export function quickSprite(era: number, stage: number, seed: number): Sprite {
  return cached(`q${era}.${stage}.${seed % 4}`, () => {
    const rows = BODY[stage].slice();
    const head = HEAD[era] ?? HEAD[1];
    if (stage > 0) { rows[0] = head[0]; rows[1] = head[1]; }
    const r = rng(seed % 4 + era * 7 + stage * 31);
    if (stage === 1) {
      const tool = r() < 0.5 ? 6 : 7;
      for (let y = 1; y <= 2 + Math.floor(r() * 2); y++) rows[y] = rows[y].slice(0, tool) + 'b' + rows[y].slice(tool + 1);
    }
    return S(rows.join('/'));
  });
}

/** A hardened elder. Every one differs a little, and the eye is the one bright pixel. */
export function stoodSprite(seed: number, eye = 0): Sprite {
  return cached(`s${seed % 12}.${eye % 3}`, () => {
    const r = rng(seed % 12 + 101);
    const out = new Uint8Array(64);
    const top = Math.floor(r() * 3);
    const half = 1 + Math.floor(r() * 2);
    const lean = Math.floor(r() * 3) - 1;
    for (let y = top; y < 8; y++) {
      const k = (y - top) / (8 - top);
      const cx = 3.5 + lean * (1 - k) * 0.9;
      const w = y === top ? Math.max(0.6, half - 0.6) : half + (y > 5 ? 0.5 : 0);
      for (let x = 0; x < 8; x++) if (Math.abs(x - cx) <= w) out[y * 8 + x] = 1;
    }
    const ey = top + 1;
    const ex = Math.round(3.5 + lean * 0.7) + ((eye % 3) - 1);
    if (out[ey * 8 + ex]) out[ey * 8 + ex] = 2; else out[ey * 8 + 3] = 2;
    return out;
  });
}

/** A lying Stood, for the bridge. */
export function lyingSprite(seed: number): Sprite {
  return cached(`l${seed % 6}`, () => {
    const r = rng(seed % 6 + 55);
    const out = new Uint8Array(64);
    const y0 = 2 + Math.floor(r() * 2);
    for (let y = y0; y < y0 + 3; y++) for (let x = 0; x < 8; x++) out[y * 8 + x] = 1;
    out[(y0 + 1) * 8 + (r() < 0.5 ? 1 : 6)] = 2;
    return out;
  });
}

export interface Tile { s: Sprite; c: Pair }
const TILE_COL: Record<string, Pair> = {
  meadow: [C.M, C.W], heath: [C.P, C.M], scree: [C.G, C.D], rock: [C.G, C.D], water: [C.B, C.I], ice: [C.I, C.W], snow: [C.W, C.I],
  wood: [C.F, C.M], stumps: [C.T, C.M], bog: [C.T, C.P], gravel: [C.D, C.G], road: [C.S, C.O], wall: [C.G, C.D], floor: [C.D, C.G],
  plain: [C.S, C.O], crop: [C.O, C.M], dark: [C.N, C.D], terrace: [C.G, C.D], cloud: [C.W, C.I], dust: [C.D, C.T],
};

/** Ground tiles are generated from a kind and a small variant number. */
export function tile(kind: string, v: number): Tile {
  const s = cached(`t${kind}.${v % 4}`, () => {
    const r = rng((v % 4) * 97 + kind.length * 13 + kind.charCodeAt(0) * 7);
    const o = new Uint8Array(64);
    const scatter = (p1: number, p2: number): void => { for (let i = 0; i < 64; i++) { const h = r(); o[i] = h < p1 ? 1 : h < p1 + p2 ? 2 : 0; } };
    switch (kind) {
      case 'meadow': scatter(0.1, 0.05); break;
      case 'heath': scatter(0.13, 0.09); break;
      case 'plain': scatter(0.04, 0.02); break;
      case 'dust': scatter(0.08, 0.04); break;
      case 'scree': scatter(0.16, 0.08); break;
      case 'gravel': scatter(0.2, 0.07); break;
      case 'snow': scatter(0.5, 0.1); break;
      case 'dark': scatter(0.04, 0.02); break;
      case 'cloud': for (let i = 0; i < 64; i++) o[i] = ((i >> 3) + (i & 7)) % 2 === 0 ? 1 : r() < 0.2 ? 2 : 0; break;
      case 'rock': for (let i = 0; i < 64; i++) { const h = r(); o[i] = ((i >> 3) + (i & 7)) % 3 === 0 ? (h < 0.8 ? 2 : 0) : h < 0.05 ? 1 : 0; } break;
      case 'ice':
        for (let i = 0; i < 64; i++) o[i] = r() < 0.2 ? 2 : 1;
        for (let k = 0; k < 2; k++) { let x = Math.floor(r() * 8); for (let y = Math.floor(r() * 3); y < 8 && x >= 0 && x < 8; y++) { o[y * 8 + x] = 3; if (r() < 0.6) x += r() < 0.5 ? 1 : -1; } }
        break;
      case 'water':
        o.fill(1);
        for (const y of [1, 4, 6]) { const x0 = Math.floor(r() * 6); for (let x = x0; x < Math.min(8, x0 + 2 + Math.floor(r() * 3)); x++) o[y * 8 + x] = 2; }
        break;
      case 'wood':
        for (let k = 0; k < 4; k++) {
          const cx = 1 + r() * 6, cy = 1 + r() * 6, rad = 1.6 + r();
          for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= rad * rad) o[y * 8 + x] = (x - cx) + (cy - y) > 1 ? 2 : 1;
        }
        break;
      case 'stumps':
        for (let k = 0; k < 3; k++) { const x = Math.floor(r() * 7), y = 1 + Math.floor(r() * 6); o[y * 8 + x] = 1; o[y * 8 + x + 1] = 1; if (r() < 0.6) o[(y - 1) * 8 + x] = 2; }
        break;
      case 'bog': for (let i = 0; i < 64; i++) o[i] = ((i >> 3) + (i & 7)) % 2 === 0 ? 1 : r() < 0.12 ? 2 : 0; break;
      case 'road': for (let y = 0; y < 8; y++) for (let x = 2; x < 6; x++) if (r() < 0.55) o[y * 8 + x] = r() < 0.2 ? 2 : 1; break;
      case 'wall':
        for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) o[y * 8 + x] = y % 4 === 3 ? 3 : (x + (y >> 2) * 4) % 8 === 7 ? 3 : r() < 0.12 ? 2 : 1;
        break;
      case 'floor': for (let i = 0; i < 64; i++) o[i] = (i & 7) % 4 === 0 && (i >> 3) % 4 === 0 ? 2 : r() < 0.06 ? 1 : 0; break;
      case 'terrace': for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) o[y * 8 + x] = y === 0 ? 1 : y === 1 && r() < 0.5 ? 2 : r() < 0.08 ? 2 : 0; break;
      case 'crop': for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) o[y * 8 + x] = y % 2 === 1 ? (r() < 0.75 ? 1 : 2) : 0; break;
    }
    return o;
  });
  return { s, c: TILE_COL[kind] ?? [C.G, C.D] };
}

/** The Stone's sprite and overlays for the current point in the story. */
export function stoneLook(st: { jagged: boolean; small: boolean; lichen: boolean; cut: boolean; rust: boolean; band: boolean }): { base: Art; over: Art[] } {
  const over: Art[] = [];
  if (st.small) return { base: ART.stone_s, over };
  if (st.band) over.push(ART.o_band);
  if (st.lichen) over.push(ART.o_lichen);
  if (st.cut) over.push(ART.o_cut);
  if (st.rust) over.push(ART.o_rust);
  return { base: st.jagged ? ART.stone_j : ART.stone, over };
}

export const FAMILY_COL: Record<string, Pair> = {
  q_stone: [C.G, C.O], q_clan: [C.G, C.E], q_clan2: [C.G, C.R], q_guard: [C.G, C.B], q_crew: [C.G, C.S],
  q_walker: [C.G, C.Y], q_seater: [C.G, C.P], keeper: [C.G, C.W], one: [C.G, C.W],
};
export const FAMILY_ERA: Record<string, number> = { q_stone: 1, q_clan: 2, q_clan2: 2, q_guard: 3, q_crew: 3, q_walker: 4, q_seater: 4, keeper: 1, one: 3 };
