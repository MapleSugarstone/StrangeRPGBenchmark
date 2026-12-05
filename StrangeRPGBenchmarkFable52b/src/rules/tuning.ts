// Every balance number and every piece of build data. The game and the balance tool read the same values.

export type DmgType = 'crush' | 'cut' | 'rot' | 'cold' | 'burn' | 'true';

export const T = {
  stageEnd: [20, 50, 70],          // age at which Young, Grown, and Old end
  stageDmg: [0.6, 1.0, 0.7],
  stageInt: [0.8, 1.0, 1.4],
  stageDef: [0, 0, 0.3],
  vsStage: {
    crush: [0.5, 1.0, 0.7], cut: [1.25, 1.0, 0.5], rot: [0.5, 0.75, 1.0],
    cold: [1, 1, 1], burn: [1, 1.2, 1], true: [1, 1, 1],
  } as Record<DmgType, number[]>,
  vsStood: { crush: 2, cut: 0.25, rot: 1.5, cold: 1, burn: 0.5, true: 1 } as Record<DmgType, number>,
  heirDelay: 5,
  orphanDelay: 15,
  resist: 0.5,
  traditionDmg: 0.15,
  auraEnemy: 0.15,
  auraParty: 0.08,
  stoodMax: 3,
  rec: { fall: 24, stand: 18, wait: 8, jar: 10 },
  guardSpan: 12,
  aweMax: 10,
  aweStart: 2,
  coverMax: 5,
  coverCut: 0.05,
  coverMend: 0.01,
  quickenCost: 0.12,
  quickenStep: 0.03,
  jarHeal: 0.25,
  keeper: { mass: 0.4, atk: 0.3, int: [8, 10, 14], tend: 0.03, wardDelay: 6 },
  us: { mass: 0.3, atk: 0.55, rec: 20 },
  count: { mass: 0.6, atk: 0.9, rec: 22, start: 3, reset: 4 },
  againSpan: 40,
  lossEase: 0.1,
  lossEaseMax: 0.3,
};

export const stoneMax = (lv: number): number => Math.round(60 + 14 * (lv - 1));
export const stoneAtk = (lv: number): number => 10 + 2 * (lv - 1);
/** Legend needed to go from this level to the next. */
export const legendFor = (lv: number): number => Math.round(16 * Math.pow(lv, 1.35));
export const MAX_LV = 20;

export interface NameDef { id: string; title: string; from: string; text: string }
/** Names are classes. Each era gives one, and the Stone answers to one at a time. */
export const NAMES: Record<string, NameDef> = {
  warm: { id: 'warm', title: 'Warm One', from: 'Lee', text: 'Every Keeper action also mends 2% mass.' },
  grandmother: { id: 'grandmother', title: 'Grandmother', from: 'The Council', text: 'Lines start with 1 less feud. +1 awe when anyone stands.' },
  mark: { id: 'mark', title: 'The Mark', from: 'The Council', text: 'Stand Fast shields the whole party. Hardness +15%.' },
  plinth: { id: 'plinth', title: "King's Plinth", from: 'The Tall King', text: 'Fall hits 25% harder. Awe starts 1 lower.' },
  refuser: { id: 'refuser', title: 'The Refuser', from: 'Arrival', text: 'Quicken costs a third less. Shoves and mortar do nothing.' },
  erratic: { id: 'erratic', title: 'Erratic 9', from: 'The Assayer', text: 'A Fall after a Wait ignores resistance.' },
  marker: { id: 'marker', title: 'Marker', from: 'The Count', text: 'Every enemy starts 8 years late. The count starts 1 lower.' },
  quick: { id: 'quick', title: 'Quick One', from: 'The Mountain', text: 'The Stone recovers 15% sooner from every action.' },
};

export interface CarvingDef { id: string; title: string; cost: number; rec: number; target: 'none' | 'enemy' | 'line' | 'quick'; text: string; passive?: boolean }
export const CARVINGS: Record<string, CarvingDef> = {
  cup: { id: 'cup', title: 'Cup', cost: 3, rec: 16, target: 'none', text: 'Mend 20% mass. The Keeper acts at once.' },
  ring: { id: 'ring', title: 'Ring', cost: 2, rec: 16, target: 'none', text: 'Every Quick enemy loses 10 years. The Young lose 20.' },
  spiral: { id: 'spiral', title: 'Spiral', cost: 3, rec: 26, target: 'enemy', text: 'Fall on one enemy and on every Stood of its line.' },
  row: { id: 'row', title: 'Row', cost: 3, rec: 16, target: 'none', text: '40 years: enemies can strike only the Stone, 20% softer.' },
  law: { id: 'law', title: 'Law', cost: 2, rec: 10, target: 'line', text: "A line's next heir inherits nothing." },
  steps: { id: 'steps', title: 'Steps', cost: 3, rec: 14, target: 'quick', text: 'Age one of the Quick by a stage.' },
  tag: { id: 'tag', title: 'Tag', cost: 2, rec: 8, target: 'none', text: 'The next Fall ignores resistance and age.' },
  thorn: { id: 'thorn', title: 'Thorn', cost: 3, rec: 14, target: 'line', text: "A line loses 1 feud and 12 years. At 0 feud it leaves." },
  oath: { id: 'oath', title: 'Oath', cost: 0, rec: 0, target: 'none', passive: true, text: 'When a Keeper stands, mend 8% mass.' },
  own: { id: 'own', title: 'Own Mark', cost: 0, rec: 0, target: 'none', passive: true, text: 'The first Quicken in a fight is free.' },
};

export interface AccDef { id: string; title: string; text: string; price: number }
export const ACCRETIONS: Record<string, AccDef> = {
  milk: { id: 'milk', title: 'Milk Skin', text: 'Mend 2% mass on each Stone turn.', price: 30 },
  bands: { id: 'bands', title: 'Iron Bands', text: 'Hardness +12%.', price: 60 },
  heap: { id: 'heap', title: 'Offering Heap', text: 'Start each fight with 2 more awe.', price: 40 },
  pin: { id: 'pin', title: 'Brass Pin', text: 'Fall no longer glances off the Young.', price: 70 },
  antenna: { id: 'antenna', title: 'Sky Wire', text: "Again's pass lasts half as long again and falls harder.", price: 90 },
  collar: { id: 'collar', title: 'Thorn Collar', text: 'Attackers take 15% of what they deal.', price: 110 },
  raincup: { id: 'raincup', title: 'Deep Cup', text: 'The jar holds one more pour.', price: 50 },
  soot: { id: 'soot', title: 'Soot Coat', text: 'Enter every fight standing fast.', price: 45 },
};

export interface LessonDef { id: string; title: string; text: string }
export const LESSONS: Record<string, LessonDef> = {
  hands: { id: 'hands', title: 'Quick Hands', text: 'The Young act 25% sooner.' },
  knees: { id: 'knees', title: 'Stone Knees', text: 'The Old take 25% less.' },
  whet: { id: 'whet', title: 'Whetstone', text: 'Cuts land 20% harder.' },
  milkjar: { id: 'milkjar', title: 'Milk Jar', text: 'Tending mends half as much again.' },
  memory: { id: 'memory', title: 'Long Memory', text: 'Heirs arrive Grown.' },
  wardcraft: { id: 'wardcraft', title: 'Wardcraft', text: 'Warding costs the enemy 9 years.' },
  roots: { id: 'roots', title: 'Deep Roots', text: 'Each Stood Keeper shields 12%.' },
  avenger: { id: 'avenger', title: 'Avenger', text: '+30% against a line that killed a Keeper.' },
};

export type Tradition = 'harry' | 'tend' | 'ward';
export const TRADITIONS: Record<Tradition, { title: string; text: string }> = {
  harry: { title: 'Harry', text: 'Cut the youngest enemy.' },
  tend: { title: 'Tend', text: 'Mend the Stone.' },
  ward: { title: 'Ward', text: 'Hold up whoever acts next.' },
};

export const TYPE_NAME: Record<DmgType, string> = { crush: 'Crush', cut: 'Cut', rot: 'Rot', cold: 'Cold', burn: 'Burn', true: 'True' };
export const STAGE_NAME = ['Young', 'Grown', 'Old'];
