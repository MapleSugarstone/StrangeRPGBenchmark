import type { MapDef } from '../world/map.ts';
import { parseScenes, type Op } from '../world/script.ts';
import * as ch1 from './chapters/ch1.ts';
import * as ch2 from './chapters/ch2.ts';
import * as ch3 from './chapters/ch3.ts';
import * as ch4 from './chapters/ch4.ts';
import * as ch5 from './chapters/ch5.ts';
import * as ch6 from './chapters/ch6.ts';
import * as caches from './chapters/caches.ts';
import * as ch7 from './chapters/ch7.ts';
import * as ch8 from './chapters/ch8.ts';
import * as ch9 from './chapters/ch9.ts';

export const MAPS: Record<string, MapDef> = {};
export const SCENES: Record<string, Op[]> = {};

for (const ch of [ch1, ch2, ch3, ch4, ch5, ch6, caches, ch7, ch8, ch9]) {
  for (const m of ch.maps) {
    if (MAPS[m.id]) throw new Error('map ' + m.id + ' is defined twice');
    MAPS[m.id] = m;
  }
  parseScenes(ch.script, SCENES);
}

/** Display names and box colors for everyone who speaks. */
export const SPEAKERS: Record<string, { name: string; c: number }> = {
  tare: { name: 'Tare', c: 12 },
  gram: { name: 'Gram', c: 18 },
  killick: { name: 'Killick', c: 2 },
  bailiff: { name: 'Bailiff', c: 9 },
  hundredweight: { name: 'Hundredweight', c: 9 },
  dram: { name: 'Dram', c: 6 },
  loft: { name: 'Loft', c: 22 },
  grain: { name: 'Grain', c: 21 },
  scruple: { name: 'Scruple', c: 14 },
  clerk: { name: 'Clerk', c: 2 },
  poise: { name: 'Poise', c: 8 },
  auditor: { name: 'The Auditor', c: 16 },
  registrar: { name: 'The Registrar', c: 7 },
  lead: { name: 'Sounding Lead', c: 8 },
  dreg: { name: 'Dreg', c: 9 },
  baker: { name: 'Baker', c: 1 },
  kid: { name: 'Kid', c: 8 },
  woman: { name: 'Woman', c: 20 },
  'old man': { name: 'Old man', c: 20 },
  splice: { name: 'Splice', c: 7 },
  farmer: { name: 'Farmer', c: 10 },
  cook: { name: 'Cook', c: 6 },
  dispenser: { name: 'Dispenser', c: 12 },
  call: { name: 'The Call', c: 4 },
  collector: { name: 'Collector', c: 21 },
  paid: { name: 'One of the Paid', c: 23 },
  aunt: { name: "Loft's aunt", c: 22 },
  porter: { name: 'Porter', c: 2 },
  keeper: { name: 'Scale keeper', c: 13 },
  sleeper: { name: 'Sleeper', c: 20 },
  rigger: { name: 'Rigger', c: 6 },
  trapper: { name: 'Trapper', c: 7 },
  reader: { name: 'Reader', c: 20 },
  nought: { name: 'Nought', c: 8 },
  sixteen: { name: 'Sixteen', c: 2 },
  teller: { name: 'The Teller', c: 9 },
  underwriter: { name: 'The Underwriter', c: 9 },
  oven: { name: 'Oven', c: 3 },
  post: { name: 'Post', c: 3 },
  pot: { name: 'Pot', c: 3 },
  house: { name: 'House', c: 3 },
  shop: { name: 'Shop', c: 3 },
  bell: { name: 'Bell', c: 3 },
  net: { name: 'Hundredweight, net', c: 3 },
  cow: { name: 'Cow', c: 3 },
  'small one': { name: 'Small one', c: 3 },
};
