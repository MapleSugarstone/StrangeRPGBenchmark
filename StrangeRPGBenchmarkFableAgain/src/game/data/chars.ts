import type { CharDef } from '../types.ts';
import { BALANCE, CAT, P, S } from '../../gfx/sprites.ts';

export const CHARS: Record<string, CharDef> = {
  tare: {
    id: 'tare', name: 'Tare', cls: 'Carrier', spr: P(1, 12, { hair: 3, belt: true, scarf: true }), strike: 'plain',
    hp: [30, 7], pow: [8, 1.6], grd: [4, 0.9], wt: 4, cap: 30,
    learn: [[1, 'shoulder'], [1, 'unload'], [3, 'heft'], [6, 'handoff'], [9, 'dropit'], [12, 'takeall'], [15, 'carry'], [20, 'takelot'], [22, 'setdown']],
    blurb: 'Weighs nothing. Carries anything.',
  },
  gram: {
    id: 'gram', name: 'Gram', cls: 'Rope-warden', spr: P(20, 19, { hair: 4, robe: true, tool: 3 }), strike: 'light',
    hp: [26, 6], pow: [7, 1.4], grd: [3, 0.7], wt: 5, cap: 14,
    learn: [[1, 'soup'], [1, 'scold'], [3, 'buckle']],
    blurb: 'Checks every rope in Settle. Twice.',
  },
  gram2: {
    id: 'gram2', name: 'Gram', cls: 'Paid', spr: P(20, 19, { hair: 4, robe: true, tool: 3 }), strike: 'light',
    hp: [24, 6], pow: [7, 1.5], grd: [3, 0.7], wt: 0, cap: 99, traits: ['paid'],
    learn: [[1, 'soup'], [1, 'scold'], [1, 'paidup'], [10, 'ladle'], [12, 'bigpot'], [14, 'letgo']],
    blurb: 'Owes nothing. Weighs nothing. Still bossy.',
  },
  dram: {
    id: 'dram', name: 'Dram', cls: 'Rigger', spr: P(20, 6, { hair: 2, thin: true, coil: true }), strike: 'light',
    hp: [26, 6.5], pow: [8, 1.7], grd: [3, 0.8], wt: 4, cap: 14,
    learn: [[1, 'lash'], [1, 'cut'], [5, 'whip'], [8, 'trip'], [12, 'snare']],
    blurb: 'Ties things to other things.',
  },
  ounce: {
    id: 'ounce', name: 'Ounce', cls: 'Cat', spr: CAT(1, 18), strike: 'light',
    hp: [20, 5], pow: [8, 1.8], grd: [2, 0.6], wt: 1, cap: 6, no: ['load', 'rig'],
    learn: [[1, 'pounce'], [5, 'knock'], [8, 'purr'], [11, 'zoom']],
    blurb: 'Weighs one ounce. Knocks things off.',
  },
  loft: {
    id: 'loft', name: 'Loft', cls: 'Kiter', spr: P(22, 16, { hat: 2, thin: true, scarf: true }), strike: 'light',
    hp: [24, 6], pow: [8, 1.6], grd: [3, 0.7], wt: 2, cap: 10,
    learn: [[1, 'gust'], [1, 'tailwind'], [9, 'squall'], [11, 'lift'], [14, 'downdraft']],
    blurb: 'Paid up and flying.',
  },
  scruple: {
    id: 'scruple', name: 'Scruple', cls: 'Notary', spr: P(1, 15, { hat: 3, mark: true, tool: 4 }), strike: 'plain',
    hp: [28, 6.5], pow: [7, 1.5], grd: [4, 0.9], wt: 6, cap: 18,
    learn: [[1, 'borrow'], [1, 'sign'], [1, 'writ'], [13, 'audit'], [15, 'stay'], [17, 'fineprint']],
    blurb: 'A clerk. A former clerk.',
  },
  poise: {
    id: 'poise', name: 'Poise', cls: 'Balance', spr: BALANCE(9, 8), strike: 'heavy',
    hp: [34, 8], pow: [8, 1.6], grd: [6, 1.1], wt: 12, cap: 30, no: ['rig'],
    learn: [[1, 'even'], [1, 'calibrate'], [1, 'zero'], [16, 'tip'], [18, 'trueweight']],
    blurb: 'Reading: one balance, founder make.',
  },
  hundredweight: {
    id: 'hundredweight', name: 'Hundredweight', cls: 'Bailiff', spr: P(9, 5, { wide: true, hat: 1, eyes: 1, mark: true }), strike: 'heavy',
    hp: [40, 9], pow: [9, 1.7], grd: [7, 1.2], wt: 18, cap: 44,
    learn: [[1, 'seize'], [1, 'notice'], [1, 'comedown'], [18, 'schedule']],
    blurb: 'This office is presently unattached!!',
  },
  killick: {
    id: 'killick', name: 'Killick', cls: 'Anchorite', spr: P(20, 2, { wide: true, robe: true, hat: 4, eyes: 2 }), strike: 'heavy',
    hp: [44, 10], pow: [9, 1.8], grd: [8, 1.3], wt: 22, cap: 50,
    learn: [[1, 'stand'], [1, 'holdfast']],
    blurb: 'Holds the village down.',
  },
  nought: {
    id: 'nought', name: 'Nought', cls: 'Security', spr: P(1, 8, { child: true, hair: 3, hand: true }), strike: 'light',
    hp: [22, 6.2], pow: [8, 1.75], grd: [3, 0.7], wt: 0, cap: 6,
    learn: [[1, 'sixfingers'], [1, 'none'], [1, 'nothingdoing'], [21, 'nevermind'], [23, 'notyet']],
    blurb: 'Item Nought. Holds six of anything.',
  },
  sixteen: {
    id: 'sixteen', name: 'Sixteen', cls: 'Belt', spr: S('00 10 21 20 31 30 41 40', 2, 3, 'sp.2'), strike: 'heavy', traits: ['fixed'], no: ['load', 'rig'],
    hp: [36, 8.5], pow: [11, 2.1], grd: [7, 1.2], wt: 16, cap: 99,
    learn: [[1, 'yr1'], [1, 'yr9'], [1, 'yr12'], [23, 'yr16']],
    blurb: 'Sixteen stones. One for every year.',
  },
};

/** Experience needed to go from a level to the next. */
export const xpNeed = (lv: number): number => Math.round(20 * Math.pow(lv, 1.05));

export const MAX_LV = 30;

/** What Tare gets from carrying a companion's keepsake: one of their skills. */
export const KEEPSAKES: Record<string, { name: string; from: string; skill: string; desc: string }> = {
  plumb: { name: "Killick's Plumb", from: 'killick', skill: 'plumbline', desc: 'Shows straight down. Tare learns Plumb Line.' },
  ladle: { name: "Gram's Ladle", from: 'gram', skill: 'soup', desc: 'Dented. Tare learns Soup.' },
  ropeend: { name: "Dram's Rope End", from: 'dram', skill: 'lash', desc: 'Whipped and tarred. Tare learns Lash.' },
  whisker: { name: "Ounce's Whisker", from: 'ounce', skill: 'knock', desc: 'Found on a blanket. Tare learns Knock Off.' },
  kitestring: { name: "Loft's Kite String", from: 'loft', skill: 'tailwind', desc: 'Hums in wind. Tare learns Tailwind.' },
  stamp: { name: "Scruple's Stamp", from: 'scruple', skill: 'borrow', desc: 'Says RECEIVED. Tare learns Borrow.' },
  weightone: { name: 'Weight No. 1', from: 'poise', skill: 'even', desc: 'The first weight ever made. Tare learns Even Out.' },
  badge: { name: "Bailiff's Badge", from: 'hundredweight', skill: 'seize', desc: 'Solid lead. Tare learns Seize.' },
};
