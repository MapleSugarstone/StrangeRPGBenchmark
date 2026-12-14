import type { GearDef, ItemDef, Kind } from '../types.ts';

export const ITEMS: Record<string, ItemDef> = {
  broth: { id: 'broth', name: 'Broth', desc: 'Heals one ally for 40%.', tg: 'ally', fx: [{ t: 'heal', pct: 0.4 }], price: 10, field: true },
  stew: { id: 'stew', name: 'Thick Stew', desc: 'Heals one ally for 80%.', tg: 'ally', fx: [{ t: 'heal', pct: 0.8 }], price: 32, field: true },
  tonic: { id: 'tonic', name: 'Lime Tonic', desc: 'Heals every ally for 30%.', tg: 'allies', fx: [{ t: 'heal', pct: 0.3 }], price: 48, field: true },
  sandbag: { id: 'sandbag', name: 'Sandbag', desc: 'One unit gains 3 weight.', tg: 'any', fx: [{ t: 'wt', n: 3 }], price: 8 },
  bladder: { id: 'bladder', name: 'Float Bladder', desc: 'One unit loses 3 weight.', tg: 'any', fx: [{ t: 'wt', n: -3 }], price: 8 },
  knife: { id: 'knife', name: 'Rope Knife', desc: 'Cuts one rope. Enemies on it are hurt.', tg: 'any', fx: [{ t: 'cut', m: 0.8 }], price: 6 },
  receipt: { id: 'receipt', name: 'Receipt', desc: "Clears one ally's debt, lien, seal, and leak.", tg: 'ally', fx: [{ t: 'clear' }], price: 14 },
  iou: { id: 'iou', name: 'IOU Slip', desc: 'An ally gains 5 weight now and owes 7 in 3 turns.', tg: 'ally', fx: [{ t: 'debt', n: 5, owe: 7, due: 3 }], price: 9 },
  kite: { id: 'kite', name: 'Pocket Kite', desc: 'One ally acts sooner.', tg: 'ally', fx: [{ t: 'delay', n: -10 }], price: 12 },
};

export const GEAR: Record<string, GearDef> = {};

function load(id: string, name: string, kind: Kind, pow: number, wt: number, price: number, desc: string): void {
  GEAR[id] = { id, name, slot: 'load', kind, pow, wt, price, desc };
}
function rig(id: string, name: string, grd: number, wt: number, price: number, desc: string): void {
  GEAR[id] = { id, name, slot: 'rig', grd, wt, price, desc };
}
function charm(id: string, name: string, price: number, desc: string, x: Partial<GearDef>): void {
  GEAR[id] = { id, name, slot: 'charm', wt: 0, price, desc, ...x };
}

// Loads. A load sets what kind of hit Strike is.
load('peg', 'Tent Peg', 'plain', 1, 0, 4, 'Plain. Holds a tent down.');
load('hook', 'Rope Hook', 'light', 2, 0, 12, 'Light. Better the less you weigh.');
load('mallet', 'Peg Mallet', 'heavy', 3, 2, 14, 'Heavy. Better the more you weigh.');
load('marlin', 'Marlinspike', 'light', 4, 0, 30, 'Light. A rigger\'s spike.');
load('gaff', 'Boat Gaff', 'plain', 5, 1, 32, 'Plain. Reaches.');
load('block', 'Pulley Block', 'heavy', 6, 3, 34, 'Heavy. Swings on its own line.');
load('spar', 'Kite Spar', 'light', 6, -1, 55, 'Light. Makes you lighter.');
load('oar', 'Roof Oar', 'plain', 7, 1, 56, 'Plain. Was a rafter.');
load('doorknob', 'Brass Doorknob', 'heavy', 9, 4, 60, 'Heavy. Still on its chain.');
load('pen', 'Steel Pen', 'light', 9, 0, 80, 'Light. Signs and stabs.');
load('rule', 'Brass Rule', 'plain', 11, 2, 84, 'Plain. Exactly one cubit.');
load('greatseal', 'Great Seal', 'heavy', 13, 5, 88, 'Heavy. Makes it official.');
load('needle', 'Balance Needle', 'light', 12, -1, 100, 'Light. Points at the truth.');
load('beam', 'Scale Beam', 'plain', 14, 2, 105, 'Plain. Level.');
load('flyball', 'Governor Ball', 'heavy', 17, 6, 110, 'Heavy. Wants to spin.');
load('clapper', 'Bell Clapper', 'heavy', 20, 7, 0, 'Heavy. Found falling.');
load('chalk', 'Tally Chalk', 'light', 12, 0, 0, 'Light. Worn down on a wall, four hundred lines.');
load('stylus', 'Wide Stylus', 'light', 19, -1, 240, 'Light. Cut for a hand with one more finger.');
load('tallystick', 'Split Tally', 'plain', 21, 1, 250, 'Plain. Half a stick. The other half is owed.');
load('ingot', 'Founder Ingot', 'heavy', 24, 7, 260, 'Heavy. Stamped thirty-one times.');
load('hailpick', 'Hail Pick', 'light', 15, -2, 0, 'Light. Cold to hold.');

// Rigs
rig('apron', 'Canvas Apron', 1, 0, 10, 'Guard +1.');
rig('stonebelt', 'Stone Belt', 2, 2, 14, 'Guard +2. Weight +2.');
rig('netvest', 'Net Vest', 2, 0, 26, 'Guard +2.');
rig('leadhem', 'Lead Hem', 4, 3, 30, 'Guard +4. Weight +3.');
rig('sailcloth', 'Sailcloth', 3, -1, 50, 'Guard +3. Weight -1.');
rig('shutter', 'Shutter Plate', 6, 3, 55, 'Guard +6. Weight +3.');
rig('gown', "Clerk's Gown", 5, 0, 75, 'Guard +5.');
rig('leadcoat', 'Lead Coat', 9, 5, 85, 'Guard +9. Weight +5.');
rig('foil', 'Founder Foil', 7, -1, 95, 'Guard +7. Weight -1.');
rig('casing', 'Engine Casing', 12, 5, 110, 'Guard +12. Weight +5.');
rig('shift', 'Founder Shift', 8, 0, 0, 'Guard +8. One sleeve is cut wide.');
rig('heapcloth', 'Heap Cloth', 11, 0, 220, 'Guard +11.');
rig('hullplate', 'Hull Plate', 17, 6, 260, 'Guard +17. Weight +6.');

// Charms
charm('pebble', 'Lucky Pebble', 10, 'Weight +1. Health +6.', { wt: 1, hp: 6 });
charm('shortwt', 'Short Weight', 0, 'Weight -1. Power +1. Stamped 2. It is not 2.', { wt: -1, pow: 1 });
charm('belaypin', 'Belaying Pin', 0, 'Power +2. Health +6. Seized, the tag says.', { pow: 2, hp: 6 });
charm('kitetail', 'Kite Tail', 0, 'Can hold 4 more. Health +8.', { cap: 4, hp: 8 });
charm('blotter', 'Blotter', 0, 'Health +14. Every line on it is backward.', { hp: 14 });
charm('founderkey', 'Founder Key', 0, 'Power +3. Can hold 3 more. Six notches.', { pow: 3, cap: 3 });
charm('tag', "Rigger's Tag", 0, 'Power +2. Says Dram may tie in at Knot.', { pow: 2 });
charm('pouch', 'Ballast Pouch', 24, 'Weight +3. Can hold 4 more.', { wt: 3, cap: 4 });
charm('catbell', 'Cat Bell', 28, 'Acts first in every fight.', { trait: 'first' });
charm('pin', 'Feather Pin', 45, 'Weight -2.', { wt: -2 });
charm('spareknot', 'Spare Knot', 50, 'Never drifts out of a fight.', { trait: 'knot' });
charm('locket', 'Lead Locket', 70, 'Weight +4. Guard +3.', { wt: 4, grd: 3 });
charm('oldreceipt', 'Old Receipt', 75, 'Enemies cannot put debts or liens on you.', { trait: 'solvent' });
charm('gyro', 'Small Gyro', 95, 'Enemies cannot take your weight. Can hold 6 more.', { trait: 'grip', cap: 6 });
charm('bead', 'Glass Bead', 90, 'Power +4. Health +20.', { pow: 4, hp: 20 });
charm('makeweight', 'Makeweight', 180, 'Weight +1. Power +5.', { wt: 1, pow: 5 });
charm('parstone', 'Par Stone', 750, 'The wearer hits two and a half times as hard at par, not twice.', { trait: 'parstone' });
charm('deadman', 'Deadman Anchor', 700, 'Once a fight, a wearer who is buried comes back up with empty hands.', { trait: 'deadman' });
charm('remnant', 'Remnant Cloth', 200, 'Health +30. Guard +2.', { hp: 30, grd: 2 });
// Paid by the shafts, never sold.
charm('fourropes', 'Four Ropes', 0, 'Health +16. Can hold 4 more. All four are whole.', { hp: 16, cap: 4 });
charm('oddbell', 'Cow Bell', 0, 'Acts first in every fight. Health +10.', { trait: 'first', hp: 10 });
charm('signet', 'Dead Signet', 0, 'Power +5. Guard +2. One of thirty-one.', { pow: 5, grd: 2 });
charm('fathomline', 'Fathom Line', 0, 'Health +10. Can hold 2 more. Knotted every fathom.', { hp: 10, cap: 2 });
charm('leadline', 'Lead Line', 0, 'Weight +2. Power +3. It has been to the bottom.', { wt: 2, pow: 3 });
charm('deepline', 'Deep Line', 0, 'Power +4. Guard +3. It has no end you can find.', { pow: 4, grd: 3 });
// Found, never sold.
charm('sixfinger', 'Six-finger Glove', 0, 'Can hold 6 more. It fits no hand in Settle.', { cap: 6 });
charm('oddboot', 'Odd Boot', 0, 'Weight +2. Health +12. The other one is still up there.', { wt: 2, hp: 12 });
charm('spoon', 'Drilled Spoon', 0, 'Health +18. It has a hole for a string.', { hp: 18 });
charm('hollow', 'Hollow Weight', 0, 'Weight -3. Power +3. A weight with nothing in it.', { wt: -3, pow: 3 });

export interface ShopDef { id: string; name: string; items: string[]; gear: string[] }

export const SHOPS: Record<string, ShopDef> = {
  settle: { id: 'settle', name: "Dreg's Chandlery", items: ['broth', 'sandbag'], gear: ['hook', 'mallet', 'apron', 'stonebelt', 'pebble'] },
  knot: { id: 'knot', name: 'The Splice Locker', items: ['broth', 'sandbag', 'knife'], gear: ['marlin', 'gaff', 'block', 'netvest', 'leadhem', 'pouch', 'catbell'] },
  flotsam: { id: 'flotsam', name: "Loft's Aunt's Roof", items: ['broth', 'stew', 'sandbag', 'bladder', 'knife', 'kite'], gear: ['spar', 'oar', 'doorknob', 'sailcloth', 'shutter', 'pin', 'spareknot'] },
  house: { id: 'house', name: 'Commissary', items: ['broth', 'stew', 'sandbag', 'bladder', 'receipt', 'iou'], gear: ['pen', 'rule', 'greatseal', 'gown', 'leadcoat', 'locket', 'oldreceipt'] },
  heap: { id: 'heap', name: 'Shop, one. Contents.', items: ['stew', 'tonic', 'sandbag', 'bladder', 'receipt', 'kite'], gear: ['stylus', 'tallystick', 'ingot', 'heapcloth', 'hullplate', 'makeweight', 'remnant', 'parstone', 'deadman'] },
  lender: { id: 'lender', name: 'Dispenser', items: ['stew', 'tonic', 'sandbag', 'bladder', 'receipt', 'iou', 'kite'], gear: ['needle', 'beam', 'flyball', 'foil', 'casing', 'gyro', 'bead'] },
};
