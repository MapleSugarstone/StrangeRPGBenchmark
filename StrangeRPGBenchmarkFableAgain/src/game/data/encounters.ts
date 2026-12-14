import type { EncDef, Zone } from '../types.ts';

export const Z: Record<string, Zone> = {
  floor: { floor: true },
  sky: {},
  gyre: { updraft: 55 },
  pull: { pull: true },
  fall: { landing: 60, landK: 4 },
  heap: { heap: true },
  par: { heap: true, par: true },
};

export const ENC: Record<string, EncDef> = {};

function enc(id: string, foes: string, zone: Zone, x: Partial<EncDef> = {}): void {
  ENC[id] = { id, foes: foes.split(' '), zone, ...x };
}

// Chapter 1
enc('c1_tut1', 'mote mote', Z.floor, { noFlee: true });
enc('c1_tut2', 'sinker', Z.floor, { noFlee: true });
enc('s1a', 'mote mote drip', Z.floor);
enc('s1b', 'sinker mote', Z.floor);
enc('s1c', 'drip drip', Z.floor);
enc('s1d', 'plumbfly mote', Z.floor);
enc('s2a', 'sinker drip', Z.floor);
enc('s2b', 'plumbfly plumbfly mote', Z.floor);
enc('s2c', 'sinker sinker', Z.floor);
enc('s2d', 'drip plumbfly mote', Z.floor);
enc('c1_boss', 'lead', Z.floor, { boss: true, noFlee: true, music: 'boss1', lv: 4 });

// Side fights. Nobody has to take them.
enc('c1_side', 'drip sinker drip', Z.floor, { noFlee: true, lv: 4 });
enc('c3_kite', 'ray ray jelly', Z.gyre, { noFlee: true, lv: 9 });
enc('c3_cow', 'salvager cow salvager', Z.gyre, { noFlee: true, lv: 9 });
enc('c4_side', 'clerk waxseal clerk', Z.sky, { noFlee: true, lv: 12 });
enc('c5_side', 'cpoise moonlet cpoise', Z.pull, { noFlee: true, lv: 15 });

// Chapter 2
enc('c2_tut', 'hound hound', Z.floor, { ropes: [[0, 1]], noFlee: true });
enc('f1a', 'worm worm', Z.floor);
enc('f1b', 'gull worm', Z.floor);
enc('f1c', 'spider worm', Z.floor);
enc('f1d', 'hound hound', Z.floor, { ropes: [[0, 1]] });
enc('f2a', 'spider gull worm', Z.floor);
enc('f2b', 'cweight worm', Z.floor);
enc('f2c', 'hound hound gull', Z.floor, { ropes: [[0, 1]] });
enc('f2d', 'spider spider', Z.floor);
enc('c2_boss', 'bailiff cage', Z.floor, { ropes: [[0, 1]], boss: true, noFlee: true, music: 'boss2', lv: 7 });

// Chapter 3
enc('c3_tut', 'jelly salvager', Z.sky, { noFlee: true });
enc('d1a', 'jelly jelly', Z.sky);
enc('d1b', 'salvager jelly', Z.sky);
enc('d1c', 'wardrobe ray', Z.sky);
enc('d1d', 'ray ray jelly', Z.sky);
enc('d1e', 'skiff salvager', Z.sky);
enc('g1a', 'skiff jelly jelly', Z.gyre);
enc('g1b', 'wardrobe wardrobe', Z.gyre);
enc('g1c', 'salvager salvager ray', Z.gyre);
enc('g1d', 'skiff skiff', Z.gyre);
enc('g1e', 'cow salvager salvager', Z.gyre);
enc('c3_grain', 'salvager skiff salvager', Z.sky, { noFlee: true });
enc('c3_boss', 'grapnel dredge grapnel', Z.sky, { boss: true, noFlee: true, music: 'boss3', lv: 10 });

// Chapter 4
enc('c4_tut', 'writ writ clerk', Z.sky, { noFlee: true });
enc('k1a', 'writ writ clerk', Z.sky);
enc('k1b', 'inkwell writ', Z.sky);
enc('k1c', 'clerk clerk', Z.sky);
enc('k1d', 'waxseal writ', Z.sky);
enc('k2a', 'tally writ writ', Z.sky);
enc('k2b', 'leadcoat clerk', Z.sky);
enc('k2c', 'waxseal inkwell writ', Z.sky);
enc('k2d', 'tally clerk waxseal', Z.sky);
enc('k2e', 'leadcoat leadcoat', Z.sky);
enc('c4_boss', 'drawerc registrar drawerd', Z.sky, { boss: true, noFlee: true, music: 'boss4', lv: 13 });

// Chapter 5
enc('c5_tut', 'governor moonlet', Z.pull, { noFlee: true });
enc('w1a', 'governor moonlet moonlet', Z.pull);
enc('w1b', 'arrear moonlet', Z.pull);
enc('w1c', 'flywheel moonlet', Z.pull);
enc('w1d', 'cpoise arrear', Z.pull);
enc('w2a', 'subaud governor', Z.pull);
enc('w2b', 'flywheel arrear moonlet', Z.pull);
enc('w2c', 'cpoise subaud', Z.pull);
enc('w2d', 'governor governor moonlet', Z.pull);
enc('w2e', 'arrear arrear flywheel', Z.pull);
enc('c5_boss', 'pweight auditor pweight', Z.pull, { boss: true, noFlee: true, music: 'boss5', lv: 15 });

// Chapter 6
enc('c6_tut', 'hail flock', Z.fall, { noFlee: true });
enc('l1a', 'hail hail flock', Z.fall);
enc('l1b', 'fbell hail', Z.fall);
enc('l1c', 'ghook flock', Z.fall);
enc('l2a', 'sline ghook hail', Z.fall);
enc('l2b', 'fbell ghook', Z.fall);
enc('l2c', 'flock flock sline', Z.fall);
enc('c6_boss', 'chain thecall chain', Z.fall, { boss: true, noFlee: true, music: 'final', lv: 18 });

// Chapter 7. Tare is alone for the first fights, so they are small.
enc('c7_solo1', 'backpay', Z.heap, { noFlee: true, lv: 22 });
enc('c7_solo2', 'backpay deadwt', Z.heap, { noFlee: true, lv: 22 });
enc('v1a', 'backpay backpay', Z.heap, { lv: 22 });
enc('v1b', 'deadwt backpay', Z.heap, { lv: 22 });
enc('v1c', 'deadwt', Z.heap, { lv: 22 });
enc('c7_tut', 'lump backpay', Z.heap, { noFlee: true });
enc('v2a', 'lump backpay', Z.heap);
enc('v2b', 'deadwt deadwt', Z.heap);
enc('v2c', 'lump chit', Z.heap);
enc('v2d', 'chit backpay deadwt', Z.heap);
enc('c7_side', 'lump chit lump', Z.heap, { noFlee: true, lv: 21 });
enc('c7_boss', 'chit chit teller', Z.heap, { boss: true, noFlee: true, music: 'boss7', lv: 21 });

// Chapter 8
enc('c8_tut', 'demand oddgrain', Z.par, { noFlee: true });
enc('h1a', 'demand demand', Z.par);
enc('h1b', 'unclaimed oddgrain', Z.par);
enc('h1c', 'cclaim oddgrain', Z.par);
enc('h1d', 'demand unclaimed', Z.par);
enc('h2a', 'cclaim demand oddgrain', Z.par);
enc('h2b', 'unclaimed unclaimed', Z.par);
enc('h2c', 'cclaim cclaim', Z.par);
enc('h2d', 'demand lump oddgrain', Z.par);
enc('c8_side', 'unclaimed cclaim unclaimed', Z.par, { noFlee: true, lv: 24 });
enc('c8_boss', 'oddgrain oddgrain hwnet', Z.par, { boss: true, noFlee: true, music: 'boss8', lv: 24 });
// With Hundredweight on the line the party is four, so a Demand comes with the office.
enc('c8_boss4', 'oddgrain oddgrain demand hwnet', Z.par, { boss: true, noFlee: true, music: 'boss8', lv: 21 });

// Chapter 9
enc('c9_tut', 'clause signature', Z.par, { noFlee: true });
enc('e1a', 'clause clause', Z.par);
enc('e1b', 'share signature', Z.par);
enc('e1c', 'signature demand signature', Z.par);
enc('e1d', 'share clause', Z.par);
enc('c9_hall', 'signature share clause', Z.par, { noFlee: true });
enc('c9_side', 'share signature share', Z.par, { noFlee: true, lv: 27 });
enc('c9_boss', 'sum', Z.par, { boss: true, noFlee: true, music: 'final2', lv: 27 });

/** Random encounter tables by map area. */
export const AREAS: Record<string, string[]> = {
  sounding1: ['s1a', 's1b', 's1c', 's1d'],
  sounding2: ['s2a', 's2b', 's2c', 's2d'],
  fray1: ['f1a', 'f1b', 'f1c', 'f1d'],
  fray2: ['f2a', 'f2b', 'f2c', 'f2d'],
  drift: ['d1a', 'd1b', 'd1c', 'd1d', 'd1e'],
  gyre: ['g1a', 'g1b', 'g1c', 'g1d', 'g1e'],
  stacks1: ['k1a', 'k1b', 'k1c', 'k1d'],
  stacks2: ['k2a', 'k2b', 'k2c', 'k2d', 'k2e'],
  works1: ['w1a', 'w1b', 'w1c', 'w1d'],
  works2: ['w2a', 'w2b', 'w2c', 'w2d', 'w2e'],
  fall1: ['l1a', 'l1b', 'l1c'],
  fall2: ['l2a', 'l2b', 'l2c'],
  verso1: ['v1a', 'v1b', 'v1c'],
  verso2: ['v2a', 'v2b', 'v2c', 'v2d'],
  heap1: ['h1a', 'h1b', 'h1c', 'h1d'],
  heap2: ['h2a', 'h2b', 'h2c', 'h2d'],
  founding: ['e1a', 'e1b', 'e1c', 'e1d'],
};
