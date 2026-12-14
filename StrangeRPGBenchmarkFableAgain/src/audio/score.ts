// The music, as code that writes notes. Nothing here touches the sound card, so tests can run it.
// A track is a set of sections and a weighted choice of what follows each one. A section is written fresh
// every time it comes round, from a seeded generator, so no two passes are the same.
import { RNG } from '../core/rng.ts';

export type VoiceId = 'p1' | 'p2' | 'tri' | 'noise' | 'bell' | 'breath';

/**
 * One note. Times are in beats from the start of its section. For the noise voice, n picks the sound:
 * 0 tick, 1 hat, 2 snare, 3 thump. A note with lay plays at or above that intensity, with top below it.
 */
export interface Ev { v: VoiceId; t: number; d: number; n: number; g: number; duty?: number; lay?: number; top?: number; bend?: number }
export interface Section { beats: number; ev: Ev[]; bpm?: number; still?: boolean }
export interface Ctx { rng: RNG; pass: number; visit: number; intensity: number; mem: Record<string, number[]>; flags: Record<string, number> }
export interface TrackDef { bpm: number; start: string; sections: Record<string, { gen: (c: Ctx) => Section; next: [string, number][] }> }

type Motif = [number, number][];

const SC = {
  dorian: [0, 2, 3, 5, 7, 9, 10], aeolian: [0, 2, 3, 5, 7, 8, 10], major: [0, 2, 4, 5, 7, 9, 11],
  lydian: [0, 2, 4, 6, 7, 9, 11], phrygian: [0, 1, 3, 5, 7, 8, 10], mixo: [0, 2, 4, 5, 7, 9, 10],
};

// Figures are scale degrees and lengths in beats, so any track can play one in its own key.
const M: Record<string, Motif> = {
  // Tare: up a fourth from the second degree, then a step down. It never lands on the key note.
  tare: [[1, 1.5], [4, 1.5], [3, 1]],
  // Tare with a weight of Tare's own: the same figure, and then it lands.
  home: [[1, 1.5], [4, 1.5], [3, 1], [0, 2]],
  // Gram: three taps and a step up.
  gram: [[2, 0.5], [2, 0.5], [2, 0.5], [3, 1.5]],
  // Dram: a quick run up and a drop.
  dram: [[0, 0.5], [1, 0.5], [2, 0.5], [4, 0.5], [2, 1]],
  // Loft: leaps up and stays up.
  loft: [[4, 1], [8, 1], [7, 0.5], [11, 1.5]],
  // The House: counting down a line.
  ledger: [[7, 1], [6, 1], [5, 1], [4, 1]],
  // A plumb line going down a shaft.
  plumb: [[4, 1], [3, 1], [2, 1], [0, 3]],
  // The Bailiff: a march.
  bailiff: [[0, 0.75], [0, 0.25], [4, 1], [0, 1], [0, 1]],
  // The Call: Tare's figure upside down.
  call: [[4, 1.5], [1, 1.5], [2, 1]],
  // Nought: the key note and nothing else, in three octaves. Tare's figure kept off that note all through volume one.
  nought: [[0, 1.5], [7, 1.5], [-7, 1]],
  // Sixteen: Gram's three taps, an octave down and at half the speed.
  sixteen: [[-5, 1], [-5, 1], [-5, 1], [-4, 3]],
  // The Teller: a receipt has three fields.
  teller: [[4, 0.5], [4, 0.5], [2, 1]],
  // The Underwriter: the House's four notes counted down, then the same four counted up.
  under: [[7, 1], [6, 1], [5, 1], [4, 1], [4, 1], [5, 1], [6, 1], [7, 1]],
};

const CELLS = [[0.5, 0.5, 1], [1, 1], [1.5, 0.5], [0.5, 1.5], [2], [0.5, 0.5, 0.5, 0.5], [1, 0.5, 0.5]];
const EPS = 1e-6;

/** MIDI note of a scale degree. Degree 0 is the key note, 7 the octave above, -1 the note under the key note. */
function deg(key: number, sc: number[], d: number): number {
  return key + Math.floor(d / 7) * 12 + sc[((d % 7) + 7) % 7];
}

function note(v: VoiceId, t: number, d: number, n: number, g: number, x: Partial<Ev> = {}): Ev {
  return { v, t, d, n, g, ...x };
}

function nearestTone(d: number, root: number): number {
  let best = root, bd = 99;
  for (let o = -14; o <= 14; o += 7) for (const c of [root, root + 2, root + 4]) {
    const k = Math.abs(c + o - d);
    if (k < bd) { bd = k; best = c + o; }
  }
  return best;
}

interface Region {
  bpm: number; key: number; sc: number[];
  /** Beats in a bar. */
  bpb: number;
  /** Chord roots as scale degrees, one a bar. A pass picks one of the lists. */
  chords: number[][];
  bass: 'hold' | 'pulse' | 'walk' | 'off' | 'drone' | 'none';
  lead: VoiceId;
  leadG?: number;
  duty?: number;
  gate?: number;
  /** Lowest and highest degree the lead may reach. */
  lo?: number; hi?: number;
  motifs: Motif[];
  /** The lead keeps off the key note until Tare holds a weight. */
  avoidKey?: boolean;
  drums?: 'none' | 'tick3' | 'soft' | 'drive' | 'march' | 'thump';
  /** Intensity at which the second pulse voice joins. Leave out for never. */
  arp?: number;
  rest?: number;
  /** The track's own trick, applied to every section it writes. */
  post?: (c: Ctx, s: Section, r: Region) => void;
}

interface LineOpt { v: VoiceId; g: number; lo: number; hi: number; rest: number; gate: number; duty?: number; lay?: number; top?: number }

/** A line that wanders by step, leans on chord notes on strong beats, and never uses the same rhythm twice running. */
function phrase(c: Ctx, r: Region, t0: number, beats: number, roots: number[], o: LineOpt): Ev[] {
  const out: Ev[] = [];
  const cur = (c.mem.cur ??= [roots[0] + 4]);
  const last = (c.mem.cell ??= [-1, -1]);
  let t = 0;
  while (t < beats - EPS) {
    let k = c.rng.int(CELLS.length);
    if (k === last[0] || k === last[1]) k = (k + 1 + c.rng.int(CELLS.length - 1)) % CELLS.length;
    last[1] = last[0]; last[0] = k;
    for (const len of CELLS[k]) {
      if (t >= beats - EPS) break;
      const d = Math.min(len, beats - t);
      const root = roots[Math.min(roots.length - 1, Math.floor((t + EPS) / r.bpb))];
      let x = cur[0];
      const strong = Math.abs(t - Math.round(t)) < EPS && Math.round(t) % 2 === 0;
      const u = c.rng.f();
      if (strong && u < 0.7) x = nearestTone(x + (c.rng.chance(0.5) ? 1 : -1), root);
      else if (u < 0.75) x += c.rng.chance(0.5) ? 1 : -1;
      else if (u < 0.9) x += c.rng.chance(0.5) ? 2 : -2;
      if (x > o.hi) x -= 3 + c.rng.int(2);
      if (x < o.lo) x += 3 + c.rng.int(2);
      if (r.avoidKey && !c.flags.weight && ((x % 7) + 7) % 7 === 0) x += c.rng.chance(0.5) ? 1 : -1;
      cur[0] = x;
      if (!c.rng.chance(o.rest)) out.push(note(o.v, t0 + t, d * o.gate, deg(r.key, r.sc, x), o.g, { duty: o.duty, lay: o.lay, top: o.top }));
      t += len;
    }
  }
  return out;
}

interface MotifOpt { v: VoiceId; g: number; shift?: number; scale?: number; invert?: boolean; retro?: boolean; gate?: number; duty?: number; lay?: number; top?: number; oct?: number }

/** Plays a figure, moved, stretched, turned upside down, or run backward. Returns the notes and how long they take. */
function motif(r: Region, m: Motif, t0: number, o: MotifOpt): { ev: Ev[]; beats: number } {
  const seq = o.retro ? m.slice().reverse() : m;
  const ev: Ev[] = [];
  let t = 0;
  for (const [d, len] of seq) {
    const L = len * (o.scale ?? 1);
    ev.push(note(o.v, t0 + t, L * (o.gate ?? 0.9), deg(r.key, r.sc, (o.invert ? 4 - d : d) + (o.shift ?? 0)) + 12 * (o.oct ?? 0), o.g, { duty: o.duty, lay: o.lay, top: o.top }));
    t += L;
  }
  return { ev, beats: t };
}

function bass(r: Region, t0: number, bars: number, roots: number[], style: Region['bass'] = r.bass, g = 0.42): Ev[] {
  const out: Ev[] = [];
  const k = r.key - 24;
  for (let b = 0; b < bars; b++) {
    const root = roots[b % roots.length];
    const t = t0 + b * r.bpb;
    const n = deg(k, r.sc, root);
    switch (style) {
      case 'hold': out.push(note('tri', t, r.bpb * 0.95, n, g)); break;
      case 'drone':
        out.push(note('tri', t, r.bpb * 0.98, deg(k, r.sc, 0), g * 0.8));
        if (b % 2 === 1) out.push(note('tri', t + r.bpb / 2, r.bpb * 0.45, deg(k, r.sc, 4), g * 0.6));
        break;
      case 'pulse':
        out.push(note('tri', t, 0.8, n, g));
        if (r.bpb >= 3) out.push(note('tri', t + r.bpb - 1, 0.6, deg(k, r.sc, root + 4), g * 0.8));
        break;
      case 'walk': for (let i = 0; i < r.bpb; i++) out.push(note('tri', t + i, 0.85, deg(k, r.sc, root + [0, 2, 4, 2, 0, 4][i % 6]), g)); break;
      // No floor: the bass never plays on the first beat and never plays the key note.
      case 'off': out.push(note('tri', t + 1, r.bpb - 1.2, deg(k, r.sc, root % 7 === 0 ? root + 4 : root), g * 0.8)); break;
      case 'none': break;
    }
  }
  return out;
}

function drums(c: Ctx, r: Region, t0: number, bars: number, style: Region['drums'] = r.drums): Ev[] {
  const out: Ev[] = [];
  const beats = bars * r.bpb;
  if (style === 'tick3') {
    // The House charges by the tick, so its clock ticks one beat in three, across bar lines.
    const at = (c.mem.tick ??= [0]);
    for (let b = 0; b < beats; b++) { if (at[0] % 3 === 0) out.push(note('noise', t0 + b, 0.1, 0, 0.16)); at[0]++; }
  } else if (style === 'soft') {
    for (let b = 0; b < beats; b++) {
      if (b % r.bpb === r.bpb - 1 || (r.bpb === 4 && b % 4 === 1)) out.push(note('noise', t0 + b, 0.1, 1, 0.1));
      out.push(note('noise', t0 + b + 0.5, 0.08, 1, 0.06, { lay: 0.3 }));
    }
  } else if (style === 'thump') {
    for (let b = 0; b < beats; b += r.bpb * 2) out.push(note('noise', t0 + b, 0.3, 3, 0.3));
  } else if (style === 'drive' || style === 'march') {
    for (let b = 0; b < beats; b++) {
      const k = b % r.bpb;
      if (k === 0 || (style === 'drive' && k === 2)) out.push(note('noise', t0 + b, 0.2, 3, 0.3));
      if (style === 'march' || k % 2 === 1) out.push(note('noise', t0 + b, 0.12, 2, style === 'march' ? 0.13 : 0.18));
      if (style === 'march' && k === r.bpb - 1) for (let i = 1; i < 4; i++) out.push(note('noise', t0 + b + i * 0.25, 0.06, 2, 0.1));
      else out.push(note('noise', t0 + b + 0.5, 0.06, 1, 0.08, { lay: 0.35 }));
    }
  }
  return out;
}

function arp(c: Ctx, r: Region, t0: number, bars: number, roots: number[], lay: number, g = 0.11, step = 0.5): Ev[] {
  const out: Ev[] = [];
  const shape = c.rng.pick([[0, 2, 4, 2], [0, 4, 2, 4], [4, 2, 0, 2], [0, 2, 4, 7]]);
  for (let b = 0; b < bars; b++) {
    const root = roots[b % roots.length];
    for (let i = 0; i * step < r.bpb - EPS; i++) out.push(note('p2', t0 + b * r.bpb + i * step, step * 0.7, deg(r.key, r.sc, root + shape[i % 4]), g, { duty: 0.125, lay }));
  }
  return out;
}

/** Long quiet notes on chord tones, with gaps. */
function air(c: Ctx, r: Region, t0: number, bars: number, roots: number[], v: VoiceId, g: number): Ev[] {
  const out: Ev[] = [];
  for (let b = 0; b < bars; b++) {
    if (c.rng.chance(0.35)) continue;
    const root = roots[b % roots.length];
    const d = root + c.rng.pick([2, 4, 7, 9]);
    out.push(note(v, t0 + b * r.bpb + c.rng.pick([0, 0.5, 1]), r.bpb * (v === 'bell' ? 0.5 : 0.8), deg(r.key, r.sc, r.avoidKey && !c.flags.weight && d % 7 === 0 ? d + 1 : d), g));
  }
  return out;
}

function line(r: Region, x: Partial<LineOpt> = {}): LineOpt {
  return { v: r.lead, g: r.leadG ?? 0.17, lo: r.lo ?? -2, hi: r.hi ?? 9, rest: r.rest ?? 0.2, gate: r.gate ?? 0.85, duty: r.duty, ...x };
}

/** A place: four kinds of section that follow each other by weighted choice. */
function region(r: Region): TrackDef {
  const bars = 4;
  const chords = (c: Ctx): number[] => r.chords[(c.pass + c.rng.int(r.chords.length)) % r.chords.length];
  const fig = (c: Ctx): Motif => {
    const m = r.motifs[c.visit % r.motifs.length];
    return m === M.tare && c.flags.weight ? M.home : m;
  };
  const fin = (c: Ctx, s: Section): Section => { r.post?.(c, s, r); return s; };
  const under = (c: Ctx, ch: number[], n = bars): Ev[] => [
    ...bass(r, 0, n, ch, c.visit % 3 === 2 && r.bass === 'pulse' ? 'walk' : r.bass),
    ...drums(c, r, 0, n),
    ...(r.arp !== undefined ? arp(c, r, 0, n, ch, r.arp) : []),
  ];
  return {
    bpm: r.bpm, start: 'theme',
    sections: {
      theme: {
        next: [['walk', 3], ['air', 1], ['turn', 2]],
        gen: (c) => {
          const ch = chords(c);
          const m = motif(r, fig(c), 0, { v: r.lead, g: r.leadG ?? 0.17, duty: r.duty, gate: r.gate });
          const used = Math.min(bars - 1, Math.ceil(m.beats / r.bpb - EPS)) * r.bpb;
          return fin(c, { beats: bars * r.bpb, ev: [...m.ev, ...phrase(c, r, used, bars * r.bpb - used, ch.slice(used / r.bpb), line(r)), ...under(c, ch)] });
        },
      },
      walk: {
        next: [['theme', 2], ['turn', 2], ['air', 1], ['walk', 1]],
        gen: (c) => {
          const ch = chords(c);
          return fin(c, { beats: bars * r.bpb, ev: [...phrase(c, r, 0, bars * r.bpb, ch, line(r, { rest: (r.rest ?? 0.2) + 0.08 })), ...under(c, ch)] });
        },
      },
      air: {
        next: [['theme', 3], ['walk', 2]],
        gen: (c) => {
          const ch = chords(c);
          const n = c.rng.chance(0.5) ? 2 : 4;
          return fin(c, { beats: n * r.bpb, still: true, ev: [...air(c, r, 0, n, ch, r.lead === 'p1' ? 'breath' : r.lead, 0.16), ...air(c, r, 0, n, ch, 'bell', 0.1), ...bass(r, 0, n, ch, r.bass === 'none' ? 'none' : 'hold', 0.34)] });
        },
      },
      turn: {
        next: [['theme', 2], ['walk', 2], ['air', 1]],
        gen: (c) => {
          const ch = chords(c);
          const how = c.rng.int(3);
          const o: MotifOpt = { v: r.lead, g: r.leadG ?? 0.17, duty: r.duty, gate: r.gate, invert: how === 0, shift: how === 1 ? 2 : 0, retro: how === 2 };
          const m = motif(r, fig(c), 0, o);
          const echo = motif(r, fig(c), 0, { ...o, v: 'p2', g: 0.1, shift: (o.shift ?? 0) - 2, duty: 0.25, lay: 0.25 });
          const used = Math.min(bars - 1, Math.ceil(m.beats / r.bpb - EPS)) * r.bpb;
          return fin(c, { beats: bars * r.bpb, ev: [...m.ev, ...echo.ev, ...phrase(c, r, used, bars * r.bpb - used, ch.slice(used / r.bpb), line(r)), ...bass(r, 0, bars, ch), ...drums(c, r, 0, bars)] });
        },
      },
    },
  };
}

/** A fight: a driving section, a pressing one, and a short break. The trick function gives each boss its own fault. */
function fight(r: Region, trick?: (c: Ctx, s: Section, r: Region, kind: string) => void): TrackDef {
  const bars = 4;
  const chords = (c: Ctx): number[] => r.chords[c.pass % r.chords.length];
  const fin = (c: Ctx, s: Section, kind: string): Section => { trick?.(c, s, r, kind); return s; };
  return {
    bpm: r.bpm, start: 'a',
    sections: {
      a: {
        next: [['b', 3], ['a', 1], ['c', 1]],
        gen: (c) => {
          const ch = chords(c);
          const m = motif(r, r.motifs[c.visit % r.motifs.length], 0, { v: r.lead, g: 0.17, duty: r.duty, gate: 0.8, scale: 0.5 });
          const again = motif(r, r.motifs[c.visit % r.motifs.length], r.bpb, { v: r.lead, g: 0.17, duty: r.duty, gate: 0.8, scale: 0.5, shift: 2 });
          return fin(c, { beats: bars * r.bpb, ev: [...m.ev, ...again.ev, ...phrase(c, r, 2 * r.bpb, 2 * r.bpb, ch.slice(2), line(r, { rest: 0.1 })), ...bass(r, 0, bars, ch), ...drums(c, r, 0, bars), ...arp(c, r, 0, bars, ch, 0.3)] }, 'a');
        },
      },
      b: {
        next: [['a', 3], ['c', 2]],
        gen: (c) => {
          const ch = chords(c);
          return fin(c, { beats: bars * r.bpb, ev: [...phrase(c, r, 0, bars * r.bpb, ch, line(r, { rest: 0.12, hi: 11 })), ...bass(r, 0, bars, ch, 'walk'), ...drums(c, r, 0, bars), ...arp(c, r, 0, bars, ch, 0.5, 0.11, 0.25)] }, 'b');
        },
      },
      c: {
        next: [['a', 1]],
        gen: (c) => {
          const ch = chords(c);
          return fin(c, { beats: 2 * r.bpb, ev: [...air(c, r, 0, 2, ch, 'bell', 0.14), ...bass(r, 0, 2, ch, 'hold'), ...drums(c, r, 0, 2, 'thump')] }, 'c');
        },
      },
    },
  };
}

const lead = (s: Section): Ev[] => s.ev.filter((e) => e.v === 'p1');

export const TRACKS: Record<string, TrackDef> = {
  title: region({ bpm: 60, key: 62, sc: SC.dorian, bpb: 4, chords: [[0, 3, 4, 0], [0, 5, 3, 4]], bass: 'drone', lead: 'bell', leadG: 0.2, motifs: [M.tare, M.call], avoidKey: true, rest: 0.45 }),
  // The village: the ropes hum under everything, and Gram's three taps come round.
  settle: region({ bpm: 88, key: 62, sc: SC.dorian, bpb: 4, chords: [[0, 3, 4, 0], [0, 5, 3, 4], [3, 4, 0, 0]], bass: 'drone', lead: 'p1', duty: 0.25, motifs: [M.gram, M.tare, M.gram], avoidKey: true, drums: 'soft', arp: 0.15 }),
  // The same village with one voice gone, and the hum a fourth lower.
  quiet: region({ bpm: 66, key: 57, sc: SC.dorian, bpb: 4, chords: [[0, 3, 4, 0], [0, 5, 3, 3]], bass: 'drone', lead: 'breath', leadG: 0.2, motifs: [M.tare], avoidKey: true, rest: 0.5,
    post: (_c, s) => { s.ev = s.ev.filter((e) => e.v !== 'p2'); } }),
  // The Sounding: drips, a line going down, and long gaps.
  cave: region({ bpm: 62, key: 62, sc: SC.aeolian, bpb: 4, chords: [[0, 0, 5, 4], [0, 3, 0, 4]], bass: 'hold', lead: 'bell', leadG: 0.2, motifs: [M.plumb, M.tare], avoidKey: true, rest: 0.55, lo: 0, hi: 11,
    post: (c, s) => { if (c.rng.chance(0.3)) s.ev = s.ev.filter((e) => e.v !== 'tri' || e.t < s.beats / 2); } }),
  // Knot: three beats in a bar, like a hammock, and Dram's run.
  knot: region({ bpm: 108, key: 67, sc: SC.mixo, bpb: 3, chords: [[0, 3, 4, 0], [0, 6, 3, 4], [3, 0, 4, 0]], bass: 'pulse', lead: 'p1', duty: 0.5, motifs: [M.dram, M.tare, M.dram], avoidKey: true, drums: 'soft', arp: 0.2 }),
  // The Drift: no floor, so the bass never plays the first beat or the key note.
  drift: region({ bpm: 76, key: 65, sc: SC.lydian, bpb: 4, chords: [[0, 1, 4, 3], [3, 1, 0, 4]], bass: 'off', lead: 'bell', leadG: 0.19, motifs: [M.loft, M.tare], avoidKey: true, rest: 0.35, lo: 2, hi: 13, arp: 0.4 }),
  // The Counting-house: short notes, a clock that ticks one beat in three, and now and then a bar that is all tick.
  house: region({ bpm: 96, key: 64, sc: SC.phrygian, bpb: 4, chords: [[0, 1, 0, 4], [0, 5, 1, 0]], bass: 'pulse', lead: 'p1', duty: 0.125, gate: 0.4, motifs: [M.ledger, M.tare], avoidKey: true, drums: 'tick3', rest: 0.3,
    post: (c, s, r) => {
      if (c.pass % 5 !== 4 || s.still) return;
      const bar = c.rng.int(4) * r.bpb;
      s.ev = s.ev.filter((e) => e.t < bar || e.t >= bar + r.bpb || e.v === 'noise');
      for (let i = 0; i < r.bpb * 2; i++) s.ev.push(note('noise', bar + i * 0.5, 0.06, 0, 0.14));
    } }),
  // Inside the Lender: slow and low, and every long note sags toward the middle.
  lender: region({ bpm: 54, key: 60, sc: SC.aeolian, bpb: 4, chords: [[0, 6, 5, 4], [0, 3, 6, 4]], bass: 'walk', lead: 'breath', leadG: 0.2, motifs: [M.call, M.ledger], avoidKey: true, drums: 'thump', rest: 0.4, lo: -3, hi: 7,
    post: (_c, s) => { for (const e of s.ev) if (e.d >= 1.5 && e.v !== 'noise') e.bend = -35; } }),
  // The fall: every pass is a whole tone lower than the last and wraps round, so it keeps going down and never arrives.
  fall: region({ bpm: 118, key: 69, sc: SC.aeolian, bpb: 4, chords: [[0, 6, 5, 4], [0, 5, 3, 4]], bass: 'walk', lead: 'p1', duty: 0.25, motifs: [M.tare, M.dram, M.gram], avoidKey: true, drums: 'soft', arp: 0.2,
    post: (c, s, r) => {
      const down = 2 * (c.pass % 6);
      for (const e of s.ev) {
        if (e.v === 'noise') continue;
        let n = e.n - down;
        while (n < (e.v === 'tri' ? r.key - 31 : r.key - 9)) n += 12;
        while (e.v === 'breath' && n > 90) n -= 12;
        e.n = n;
      }
    } }),
  battle: fight({ bpm: 132, key: 62, sc: SC.dorian, bpb: 4, chords: [[0, 5, 3, 4], [0, 3, 6, 4], [0, 6, 5, 4]], bass: 'pulse', lead: 'p1', duty: 0.25, motifs: [M.tare, M.dram], avoidKey: true, drums: 'drive' }),
  boss: fight({ bpm: 138, key: 60, sc: SC.aeolian, bpb: 4, chords: [[0, 5, 3, 4], [0, 6, 5, 4]], bass: 'walk', lead: 'p1', duty: 0.25, motifs: [M.call, M.tare], avoidKey: true, drums: 'drive' }),
  // The Sounding Lead swings: the bass rocks between two notes three beats apart, against four in a bar.
  boss1: fight({ bpm: 120, key: 62, sc: SC.aeolian, bpb: 4, chords: [[0, 0, 5, 4], [0, 3, 5, 4]], bass: 'none', lead: 'p1', duty: 0.25, motifs: [M.plumb], avoidKey: true, drums: 'drive' },
    (c, s, r) => {
      const at = (c.mem.swing ??= [0]);
      for (let b = 0; b < s.beats; b += 1.5) { s.ev.push(note('tri', b, 1.3, deg(r.key - 24, r.sc, at[0] % 2 ? 4 : 0), 0.44)); at[0]++; }
      // Every fourth pass it reels in, and the whole section slows.
      if (c.pass % 4 === 3) s.bpm = r.bpm * 0.84;
    }),
  // The Bailiff marches, and every phrase runs a beat over.
  boss2: fight({ bpm: 126, key: 65, sc: SC.mixo, bpb: 4, chords: [[0, 4, 0, 4], [0, 3, 4, 0]], bass: 'pulse', lead: 'p1', duty: 0.5, motifs: [M.bailiff], drums: 'march' },
    (_c, s, r, kind) => {
      if (kind === 'c') return;
      s.ev.push(note('noise', s.beats, 0.12, 2, 0.16), note('noise', s.beats + 0.5, 0.12, 2, 0.16), note('tri', s.beats, 0.9, deg(r.key - 24, r.sc, 0), 0.44));
      s.beats += 1;
    }),
  // The Dredge rakes notes off the tune, pass after pass, then drops them all back in one bar.
  boss3: fight({ bpm: 128, key: 64, sc: SC.dorian, bpb: 4, chords: [[0, 5, 3, 4], [0, 6, 3, 4]], bass: 'walk', lead: 'p1', duty: 0.25, motifs: [M.loft, M.call], avoidKey: true, drums: 'drive' },
    (c, s, r) => {
      const k = c.pass % 4;
      if (k < 3) { let i = 0; s.ev = s.ev.filter((e) => e.v !== 'p1' || i++ % 4 >= k); return; }
      const tune = lead(s);
      tune.forEach((e, i) => { e.t = s.beats - r.bpb + (i * r.bpb) / Math.max(1, tune.length); e.d = 0.2; });
    }),
  // The Registrar charges interest: the figure gains a note every pass. At eight notes it forecloses with a silent bar.
  boss4: fight({ bpm: 132, key: 64, sc: SC.phrygian, bpb: 4, chords: [[0, 1, 0, 4], [0, 5, 1, 0]], bass: 'pulse', lead: 'p1', duty: 0.125, motifs: [M.ledger], drums: 'tick3' },
    (c, s, r, kind) => {
      const debt = (c.mem.debt ??= [3]);
      if (kind === 'c') return;
      if (debt.length >= 8) {
        debt.length = 1; debt[0] = 3;
        s.ev = s.ev.filter((e) => e.t < s.beats - r.bpb);
        return;
      }
      debt.push((debt[debt.length - 1] + [1, -2, 2, -1][debt.length % 4] + 7) % 7);
      debt.forEach((d, i) => s.ev.push(note('bell', i * 0.5, 0.3, deg(r.key, r.sc, d + 7), 0.13)));
    }),
  // The Auditor takes on load: the bass gains an octave under it as the fight goes on, and one bar in each pass drops out.
  boss5: fight({ bpm: 112, key: 58, sc: SC.aeolian, bpb: 4, chords: [[0, 6, 5, 4], [0, 3, 6, 4]], bass: 'walk', lead: 'p1', duty: 0.25, motifs: [M.ledger, M.call], avoidKey: true, drums: 'drive' },
    (c, s, r) => {
      s.ev = s.ev.filter((e) => e.v !== 'p2');
      for (const e of s.ev.filter((x) => x.v === 'tri')) s.ev.push(note('p2', e.t, e.d, e.n + 12, 0.12, { duty: 0.5, lay: 0.45 }));
      if (c.pass % 3 === 2) { const bar = s.beats - r.bpb; s.ev = s.ev.filter((e) => e.t < bar); s.ev.push(note('noise', bar, 0.4, 3, 0.34)); }
    }),
  // The Call asks with Tare's figure upside down. Once the fight turns, Tare's own figure answers it and lands.
  final: fight({ bpm: 140, key: 62, sc: SC.dorian, bpb: 4, chords: [[0, 1, 2, 4], [0, 3, 4, 6], [0, 5, 3, 4]], bass: 'walk', lead: 'p1', duty: 0.25, motifs: [M.call], drums: 'drive' },
    (_c, s, r, kind) => {
      if (kind !== 'a') return;
      const ask = motif(r, M.call, 2 * r.bpb, { v: 'bell', g: 0.2, oct: 1 });
      const answer = motif(r, M.home, 2 * r.bpb + 0.5, { v: 'p2', g: 0.16, duty: 0.5, scale: 0.5, lay: 0.5 });
      s.ev.push(...ask.ev, ...answer.ev);
    }),
};

/** Lowers a pitched note by whole octaves until it is inside its voice's range. */
function fit(e: Ev): void {
  const lo = e.v === 'tri' ? 26 : e.v === 'bell' ? 54 : 46, hi = e.v === 'tri' ? 60 : e.v === 'bell' ? 102 : e.v === 'breath' ? 90 : 96;
  while (e.n > hi) e.n -= 12;
  while (e.n < lo) e.n += 12;
}

// ---- Volume two
Object.assign(TRACKS, {
  // The far side is the back of the page: each section's tune is played with its notes in reverse order,
  // and it is free to land on the key note, which is Nought's.
  verso: region({ bpm: 58, key: 57, sc: SC.aeolian, bpb: 4, chords: [[0, 5, 3, 4], [0, 3, 6, 4], [5, 3, 0, 0]], bass: 'hold', lead: 'breath', leadG: 0.2, motifs: [M.nought, M.tare, M.nought, M.call], drums: 'thump', rest: 0.4, lo: -3, hi: 8,
    post: (c, s, r) => {
      const tune = s.ev.filter((e) => e.v === r.lead).sort((a, b) => a.t - b.t);
      const back = tune.map((e) => e.n).reverse();
      tune.forEach((e, i) => { e.n = back[i]; });
      for (const e of s.ev) if (e.v !== 'noise') fit(e);
      // Something small comes down: a few ticks, each later and quieter than the last.
      if (!s.still && c.rng.chance(0.5)) { const t0 = c.rng.int(8); for (let i = 0; i < 4; i++) s.ev.push(note('noise', t0 + i * (0.5 + i * 0.25), 0.06, 0, 0.14 - i * 0.025)); }
    } }),
  // The Settlement is Settle's tune as a remainder: the same key and chords, with only the notes on the beat left.
  settlement: region({ bpm: 66, key: 57, sc: SC.dorian, bpb: 4, chords: [[0, 3, 4, 0], [0, 5, 3, 4], [3, 4, 0, 0]], bass: 'drone', lead: 'bell', leadG: 0.19, motifs: [M.gram, M.sixteen, M.nought, M.gram], rest: 0.3, lo: 5, hi: 16,
    post: (_c, s, r) => {
      s.ev = s.ev.filter((e) => e.v !== r.lead || Math.abs(e.t - Math.round(e.t)) < EPS);
      for (const e of s.ev) { if (e.v === r.lead) e.d = Math.max(e.d, 0.9); if (e.v !== 'noise') fit(e); }
    } }),
  // The last morning: the village tune in the major. Tare's figure lands on the key note every time, and Nought's note rings over it.
  morning: region({ bpm: 80, key: 62, sc: SC.major, bpb: 4, chords: [[0, 3, 4, 0], [0, 5, 3, 4], [3, 4, 0, 0]], bass: 'walk', lead: 'p1', duty: 0.25, motifs: [M.gram, M.home, M.nought, M.home], drums: 'soft', arp: 0.15, rest: 0.2,
    post: (c, s, r) => {
      // Every third pass the bell answers the last bar with the key note, an octave up.
      if (c.pass % 3 !== 2 || s.still) return;
      s.ev.push(note('bell', s.beats - r.bpb, 2, r.key + 12, 0.16));
    } }),
  // The Founding: the House's key and its one-in-three clock, slower, with the Underwriter's clauses counted down and up.
  estate: region({ bpm: 72, key: 64, sc: SC.phrygian, bpb: 4, chords: [[0, 1, 0, 4], [0, 5, 1, 0], [0, 3, 1, 0]], bass: 'drone', lead: 'bell', leadG: 0.18, motifs: [M.under, M.nought, M.ledger], drums: 'tick3', rest: 0.4, lo: 0, hi: 11 }),
  // Sounding: the plumb's figure, and every pass a step deeper until it wraps.
  sounding: region({ bpm: 100, key: 62, sc: SC.aeolian, bpb: 4, chords: [[0, 5, 3, 4], [0, 3, 0, 4]], bass: 'pulse', lead: 'bell', leadG: 0.18, motifs: [M.plumb, M.tare], drums: 'soft', arp: 0, rest: 0.3, lo: 0, hi: 11,
    post: (c, s) => {
      const down = c.pass % 7;
      for (const e of s.ev) { if (e.v === 'noise') continue; e.n -= down; fit(e); }
    } }),
  // The Teller reads receipts: its three-note figure three times in every bar, a stamp on the last beat,
  // and every fourth pass a bar that says "Paid:" and nothing after it.
  boss7: fight({ bpm: 124, key: 59, sc: SC.mixo, bpb: 4, chords: [[0, 4, 3, 4], [0, 6, 3, 4]], bass: 'pulse', lead: 'p1', duty: 0.125, motifs: [M.teller, M.nought], drums: 'drive' },
    (c, s, r, kind) => {
      if (kind === 'c') return;
      for (let b = 0; b < s.beats; b += r.bpb) s.ev.push(note('bell', b + r.bpb - 1, 0.4, deg(r.key, r.sc, 11), 0.14));
      if (c.pass % 4 === 3) { const bar = s.beats - r.bpb; s.ev = s.ev.filter((e) => e.t < bar || (e.v === 'p1' && e.t < bar + 0.5)); }
    }),
  // Hundredweight, net: the Bailiff's march with the words taken out. Only the first note of each bar is left,
  // and the rest of the tune comes back once the fight turns.
  boss8: fight({ bpm: 120, key: 65, sc: SC.mixo, bpb: 4, chords: [[0, 4, 0, 4], [0, 3, 4, 0]], bass: 'pulse', lead: 'p1', duty: 0.5, motifs: [M.bailiff, M.sixteen], drums: 'march' },
    (c, s, r, kind) => {
      for (const e of s.ev) if (e.v === 'p1' && e.t % r.bpb > EPS) e.lay = 0.55;
      if (kind === 'c') return;
      const bar = c.rng.int(4) * r.bpb;
      for (let i = 0; i < 3; i++) s.ev.push(note('noise', bar + 1 + c.rng.int(6) * 0.5, 0.1, 2, 0.14));
      s.ev.push(note('tri', 3 * r.bpb + 2 + c.rng.int(2), 0.8, deg(r.key - 24, r.sc, c.rng.pick([2, 3, 4, 6])), 0.4));
      // Two beats where the words were.
      s.ev.push(note('noise', s.beats, 0.14, 2, 0.2), note('noise', s.beats + 0.5, 0.14, 2, 0.2), note('tri', s.beats, 0.9, deg(r.key - 24, r.sc, 0), 0.44));
      s.beats += 1;
    }),
  // The Sum: the Underwriter's count asks. A second voice plays the tune in unison, which is par.
  // Once the fight turns, Tare's figure answers, lands on the key note, and Nought's three octaves ring over it.
  final2: fight({ bpm: 134, key: 62, sc: SC.dorian, bpb: 4, chords: [[0, 5, 3, 4], [0, 3, 4, 6], [0, 1, 2, 4]], bass: 'walk', lead: 'p1', duty: 0.25, motifs: [M.under, M.call], drums: 'drive' },
    (_c, s, r, kind) => {
      if (kind === 'b') {
        s.ev = s.ev.filter((e) => e.v !== 'p2');
        for (const e of s.ev.filter((x) => x.v === 'p1' && Math.abs(x.t - Math.round(x.t)) < EPS)) s.ev.push(note('p2', e.t, e.d, e.n, 0.11, { duty: 0.5, lay: 0.35 }));
        return;
      }
      if (kind !== 'a') return;
      const answer = motif(r, M.home, 2 * r.bpb, { v: 'p2', g: 0.16, duty: 0.5, scale: 0.5, lay: 0.5 });
      const zero = motif(r, M.nought, 2 * r.bpb + 3, { v: 'bell', g: 0.18, scale: 0.25, oct: 1, lay: 0.75 });
      s.ev = s.ev.filter((e) => e.v !== 'p2' || e.t < 2 * r.bpb);
      s.ev.push(...answer.ev, ...zero.ev);
    }),
});

const MONO: VoiceId[] = ['p1', 'p2', 'tri', 'breath', 'noise'];

/** Makes a section playable on the chip: one note at a time on each voice, two ringing on the bell, nothing past the end. */
export function normalize(s: Section): Section {
  const ev = s.ev.filter((e) => e.t >= 0 && e.t < s.beats - EPS && e.d > 0).sort((a, b) => a.t - b.t || b.g - a.g);
  const out: Ev[] = [];
  const lastOf: Partial<Record<VoiceId, Ev>> = {};
  const ringing: Ev[] = [];
  for (const e of ev) {
    e.d = Math.min(e.d, s.beats - e.t);
    if (e.v === 'bell') {
      const live = ringing.filter((x) => x.t + x.d > e.t + EPS);
      if (live.length >= 2) continue;
      ringing.length = 0; ringing.push(...live, e);
      out.push(e);
      continue;
    }
    if (!MONO.includes(e.v)) continue;
    const p = lastOf[e.v];
    // Layered notes may share a slot: one of them plays, depending on intensity.
    const layered = p && (p.lay !== e.lay || p.top !== e.top);
    if (p && !layered) {
      if (Math.abs(p.t - e.t) < EPS) continue;
      if (p.t + p.d > e.t) p.d = e.t - p.t;
    }
    lastOf[e.v] = e;
    out.push(e);
  }
  return { ...s, ev: out };
}

/** Small changes to a finished section: grace notes, a dropped note, a note come early, and once in a while a fault. */
export function vary(c: Ctx, s: Section): Section {
  if (s.still) return s;
  const out: Ev[] = [];
  for (const e of s.ev) {
    const u = c.rng.f();
    if (e.v === 'p1' || e.v === 'bell' || e.v === 'breath') {
      if (u < 0.05 && e.d < 1) continue;
      if (u < 0.11 && e.t >= 0.25 && e.v === 'p1') { out.push({ ...e, t: e.t - 0.125, d: 0.12, n: e.n + 2, g: e.g * 0.7 }); out.push(e); continue; }
      if (u < 0.16 && e.t >= 0.5) { out.push({ ...e, t: e.t - 0.25, d: e.d + 0.25 }); continue; }
      if (u < 0.2 && e.d <= 0.5 && e.n < 84) { out.push({ ...e, n: e.n + 12, g: e.g * 0.8 }); continue; }
    } else if (e.v === 'noise') {
      if (e.n === 1 && u < 0.1) continue;
    } else if (u < 0.05) continue;
    else if (e.v === 'tri' && u < 0.09 && e.n < 48) { out.push({ ...e, n: e.n + 12 }); continue; }
    out.push(e);
  }
  // A fault: one long note sags, or the tune goes missing for a bar.
  if (c.rng.chance(0.05)) {
    const longs = out.filter((e) => e.d >= 1 && e.v !== 'noise');
    if (longs.length && c.rng.chance(0.6)) c.rng.pick(longs).bend = -50;
    else { const bar = c.rng.int(Math.max(1, Math.floor(s.beats / 4))) * 4; return { ...s, ev: out.filter((e) => !(e.v === 'p1' && e.t >= bar && e.t < bar + 4)) }; }
  }
  return { ...s, ev: out };
}

/** Walks a track's sections and writes each one as it comes up. */
export class Player {
  def: TrackDef;
  rng: RNG;
  cur: string;
  pass = 0;
  visits: Record<string, number> = {};
  mem: Record<string, number[]> = {};

  constructor(def: TrackDef, seed: number) {
    this.def = def;
    this.rng = new RNG(seed);
    this.cur = def.start;
  }

  next(intensity: number, flags: Record<string, number>): Section {
    const sec = this.def.sections[this.cur];
    const c: Ctx = { rng: this.rng, pass: this.pass, visit: this.visits[this.cur] ?? 0, intensity, mem: this.mem, flags };
    const s = normalize(vary(c, normalize(sec.gen(c))));
    this.visits[this.cur] = c.visit + 1;
    this.pass++;
    let total = 0;
    for (const [, w] of sec.next) total += w;
    let u = this.rng.f() * total;
    for (const [id, w] of sec.next) { u -= w; if (u < 0) { this.cur = id; break; } }
    return s;
  }
}
