// Plays the whole story through the real game, headless, and fails loudly when the game gets stuck.
// Usage: node tools/route.ts [shot dir] [last chapter] [--menu] [--noshots] [--ending=0|1|2] [--ending2=0|1] [--cut] [--novice]
import fs from 'node:fs';
import { Driver } from './driver.ts';
import { chooseParty, handDown, outfit, type Profile } from '../sim/campaign.ts';
import { solve } from './solve.ts';
import { MAPS } from '../src/game/data/world.ts';
import { competent, novice } from '../sim/policy.ts';

const args = process.argv.slice(2);
const pos = args.filter((a) => !a.startsWith('--'));
const shotDir = pos[0] ?? 'shots';
const last = Number(pos[1] ?? 9);
const d = new Driver(shotDir);
d.menuFights = args.includes('--menu');
const shots = !args.includes('--noshots');
const shot = (n: string): void => { if (shots) d.shot(n); };
const ending = Number((args.find((a) => a.startsWith('--ending=')) ?? '--ending=0').slice(9));
const ending2 = Number((args.find((a) => a.startsWith('--ending2=')) ?? '--ending2=0').slice(10));
const cut = args.includes('--cut');
const asNovice = args.includes('--novice');
if (asNovice) d.policy = novice;
if (shots) d.cardShots = 'card';

const profile: Profile = {
  name: asNovice ? 'novice' : 'competent', policy: asNovice ? novice : competent, mode: asNovice ? 'novice' : 'competent',
  party: { 1: ['gram'], 2: ['dram', 'ounce'], 3: ['gram2', 'loft', 'dram'], 4: ['scruple', 'gram2'], 5: ['poise', 'gram2'], 6: ['hundredweight', 'gram2', 'poise'], 7: ['nought'], 8: ['nought', 'sixteen'], 9: ['nought', 'sixteen'] },
};

// The rope choices. With --cut the player keeps none of them.
d.choices = { q_ounce: cut ? 1 : 0, q_belay: cut ? 1 : 0, q_grain: cut ? 1 : 0, q_gramline: cut ? 1 : 0, q_hw: cut ? 1 : 0, q_end: ending, q_sit: 1, q_queue: 1, q_sum: 1, q_end2: ending2, q_well: 0 };
// The novice run takes no errands, so the plain path through the story stays covered.
const side = !asNovice;
const flag = (k: string): number => d.app.save.flags[k] ?? 0;
const knot = (k: string): boolean => d.app.save.knots.includes(k);

/** Talks to someone who may wander off, until the talk has had its effect. */
function talk(id: string, done: () => boolean): void {
  for (let i = 0; i < 6 && !done(); i++) d.use(id);
  if (!done()) throw new Error('talking to ' + id + ' had no effect: ' + d.where());
}

function must(ok: boolean, what: string): void {
  if (!ok) throw new Error(what + ': ' + d.where());
}

interface FightRow { enc: string; won: boolean; rounds: number; minHp: number; lv: number; ch: number }
const rows: FightRow[] = [];
d.onFightEnd = (enc, won, rounds, minHp) => rows.push({ enc, won, rounds, minHp, lv: d.app.save.party.tare.lv, ch: d.app.save.ch });

const marks: string[] = [];
function mark(label: string): void {
  const s = d.app.save;
  const mins = Math.round(d.frames / 3600);
  marks.push(`${label}: level ${s.party.tare.lv}, ${s.grains} grains, ${d.fights} fights, ${d.losses} losses, ${mins} min, party ${s.active.join('+')}`);
}

/** Picks the walking party and the keepsake the way the simulator's player does. */
function party(): void {
  const s = d.app.save;
  chooseParty(s, profile, s.roster.includes('killick') ? ['killick'] : []);
  d.f.followers();
}

/** Sounds a shaft from its post to the last mark, on a run that does the side content and owns the plumb. */
function soundAt(pt: string, id: string): void {
  if (!side || !d.app.save.keepsakes.includes('plumb')) return;
  d.soundTo = 3;
  d.use(pt);
  d.settle();
  must(flag('snd_' + id) >= 3, 'the ' + id + ' shaft was not sounded to its last mark');
}

/** Spends grains the way the simulator's player does. The shop screen itself is covered by the interface test. */
function shop(id: string): void {
  party();
  outfit(d.app.save, id, profile);
}

function ch1(): void {
  d.newGame();
  d.settle();
  shot('c1-01-house');
  d.toPt('x');
  d.settle();
  shot('c1-02-settle');
  d.use('kid');
  d.use('kid');
  if (side) {
    talk('oldman', () => flag('old12') === 1);
    d.useAt(3, 10);
    must(flag('rings_seen') === 1, 'the rings were not examined');
  }
  d.use('1');
  d.use('2');
  d.use('3');
  must(flag('soup_call') === 1, 'Gram did not send Tare to Killick');
  d.use('killick');
  must(flag('well_open') === 1, 'the bailiff scene did not play');
  shot('c1-04-notice');
  d.use('dreg');
  shop('settle');
  if (side) {
    d.use('killick');
    must(knot('anchor'), 'Killick did not tie the anchor bend');
    d.useAt(3, 6);
    d.useAt(19, 3);
  }
  d.use('o');
  shot('c1-05-sounding');
  d.battleShots.push('c1-b1-cmd');
  d.toPt('m');
  d.settle();
  d.useAt(7, 10);
  d.useAt(6, 12);
  shot('c1-07-gate');
  d.battleShots.push('c1-b2-cmd');
  d.toPt('s');
  d.use('c');
  if (side) d.useAt(16, 15);
  d.toPt('b');
  d.settle();
  // Back up to the village and down again: a solved gate stays open from both sides.
  d.go(0);
  d.go(1);
  if (d.f.m.def.id !== 'sounding1') throw new Error('the way back up is shut: ' + d.where());
  d.toPt('a');
  d.settle();
  if (d.f.m.def.id !== 'settle') throw new Error('the solved gate closed again: ' + d.where());
  d.use('o');
  d.toPt('b');
  d.settle();
  d.to(4, 8);
  d.useAt(5, 4);
  shot('c1-09-carry');
  d.useAt(13, 10);
  d.use('c');
  d.use('r');
  must(flag('t_gram1') === 1, 'the lamp talk did not play');
  if (side) {
    d.use('k');
    must(flag('crack1_open') === 1, 'the cracked wall did not open');
    d.toPt('t');
    d.settle();
    d.use('w');
    must(flag('has_twostone') === 1, 'the two-stone was not picked up');
    d.use('x');
    d.useAt(22, 6);
    shot('c1-10-secret');
  }
  d.toPt('b');
  d.settle();
  d.battleShots.push('c1-b3-boss');
  d.to(7, 5);
  d.settle();
  shot('c1-11-after');
  mark('Chapter 1 done');
  d.use('dreg');
  if (side) must(knot('fist'), 'Dreg did not tie the fist');
  talk('kid', () => flag('kid_2') === 1);
  shop('settle');
  d.toPt('u');
  d.settle();
}

function ch2(): void {
  shot('c2-01-knot');
  d.to(8, 14);
  d.use('porter');
  d.use('splice');
  shop('knot');
  soundAt('u', 'knot');
  if (side) {
    d.useAt(17, 2);
    must(flag('bet_ask') === 1, 'the notice board was not read');
    d.use('trapper');
    talk('netkid', () => flag('netkid_1') === 1);
  }
  shot('c2-02-dram');
  d.toPt('e');
  d.settle();
  shot('c2-03-fray');
  d.battleShots.push('c2-b1-hounds');
  d.to(7, 11);
  d.use('ounce');
  party();
  d.useAt(4, 9);
  d.useAt(6, 4);
  d.useAt(14, 9);
  d.useAt(12, 4);
  shot('c2-04-plates');
  d.use('c');
  if (side) {
    d.use('9');
    must(flag('nine_seen') === 1, 'line nine was not examined');
    d.toPt('a');
    d.settle();
    must(d.f.m.def.id === 'knot', 'the way back to Knot is shut');
    d.use('splice');
    must(flag('bet_done') === 1 && knot('sheep'), 'Splice did not settle the bet');
    d.use('trapper');
    must(flag('trap_done') === 1 && knot('trapper'), 'the trapper was not settled');
    d.toPt('e');
    d.settle();
  }
  d.toPt('b');
  d.settle();
  d.use('c');
  if (side) {
    d.use('x');
    d.use('m');
  }
  d.useAt(19, 9);
  d.useAt(2, 8);
  shot('c2-05-two-stones');
  d.to(7, 3);
  d.use('r');
  d.toPt('b');
  d.settle();
  shot('c2-06-hoist');
  d.battleShots.push('c2-b2-bailiff');
  d.to(7, 5);
  d.settle();
  mark('Chapter 2 done');
}

function ch3(): void {
  shot('c3-01-drift');
  party();
  d.useAt(3, 16);
  d.battleShots.push('c3-b1-float');
  d.to(4, 8);
  d.use('c');
  d.toPt('b');
  d.settle();
  shot('c3-02-flotsam');
  d.use('aunt');
  shop('flotsam');
  d.use('c');
  if (side) {
    d.use('farmer');
    must(flag('cow_ask') === 1 && flag('kite_ask') === 1, 'the Flotsam errands did not start');
    d.use('paid1');
    d.use('paid1');
    talk('paidkid', () => flag('paidkid_1') === 1);
  }
  d.to(17, 8);
  d.settle();
  d.toPt('b');
  d.settle();
  shot('c3-03-gyre');
  if (side) {
    d.toPt('m');
    d.settle();
    must(flag('cow_home') === 1, 'the cow fight did not play');
  }
  d.to(20, 10);
  d.go(2);
  shot('c3-04-current');
  d.useAt(3, 10);
  d.use('r');
  soundAt('q', 'gyre');
  d.useAt(9, 3);
  if (side) {
    d.use('stormkite');
    must(flag('kite_got') === 1, 'the kite fight did not play');
    d.use('x');
    shot('c3-05-kite-island');
    // Down the current, back to Flotsam for the two knots, and up again.
    d.to(7, 4);
    d.go(0);
    d.settle();
    d.to(7, 11);
    d.go(0);
    d.settle();
    d.toPt('a');
    d.settle();
    must(d.f.m.def.id === 'flotsam', 'the way back to Flotsam is shut');
    d.use('aunt');
    d.use('farmer');
    must(knot('bowline') && knot('cowhitch'), 'the Flotsam knots were not tied');
    d.toPt('b');
    d.settle();
    d.to(20, 10);
    d.go(2);
    d.to(9, 9);
    d.go(1);
    d.settle();
  }
  d.battleShots.push('c3-b2-dredge');
  d.toPt('b');
  d.settle();
  mark('Chapter 3 done');
}

function ch4(): void {
  shot('c4-01-house');
  d.use('scruple');
  d.use('cook');
  shop('house');
  if (side) {
    d.use('mute');
    must(flag('tally_ask') === 1, 'the mute clerk did not ask');
    d.useAt(9, 1);
    d.useAt(21, 4);
    d.use('v');
    must(flag('crack9_open') === 1, 'the paper wall did not open');
    d.use('q3');
    must(flag('queue_gone') === 1, 'the queue fight did not play');
    d.use('g');
    must(flag('complaint') === 1, 'the complaint was not stamped');
    shot('c4-01b-window-nine');
  }
  d.use('h');
  d.toPt('b');
  d.settle();
  shot('c4-02-stacks');
  soundAt('u', 'stacks');
  d.battleShots.push('c4-b1-debt');
  d.to(9, 7);
  d.useAt(1, 7);
  d.useAt(17, 3);
  shot('c4-03-loan');
  d.toPt('b');
  d.settle();
  d.use('r');
  d.use('c');
  if (side) {
    d.use('3');
    d.use('reader');
    d.use('reader');
    must(knot('debtor'), 'the reader did not tie his hitch');
    // Back to the hall with the sum, then in again.
    d.toPt('x');
    d.settle();
    d.use('1');
    d.use('2');
    d.toPt('x');
    d.settle();
    d.use('mute');
    must(knot('tally'), 'the mute clerk did not take the sum');
    d.toPt('b');
    d.settle();
    d.toPt('b');
    d.settle();
  }
  d.useAt(1, 9);
  d.to(9, 3);
  d.toPt('b');
  d.settle();
  shot('c4-04-page');
  d.battleShots.push('c4-b2-registrar');
  d.use('page');
  d.settle();
  mark('Chapter 4 done');
}

function ch5(): void {
  shot('c5-01-skin');
  d.to(9, 7);
  d.settle();
  party();
  if (side) {
    d.useAt(16, 5);
    d.useAt(6, 3);
    d.useAt(2, 1);
    d.useAt(13, 3);
    d.useAt(16, 1);
    d.useAt(11, 5);
    d.settle();
    must(knot('stopper'), 'the calibration did not finish');
    shot('c5-01b-calibrated');
  }
  d.toPt('b');
  d.settle();
  d.useAt(3, 10);
  soundAt('u', 'works');
  d.battleShots.push('c5-b1-pull');
  d.to(16, 3);
  d.useAt(15, 3);
  d.to(17, 1);
  d.go(2);
  d.settle();
  shot('c5-02-works2');
  d.use('c');
  d.use('y');
  shop('lender');
  d.to(2, 7);
  d.go(3);
  d.useAt(16, 7);
  d.use('r');
  d.useAt(4, 3);
  if (side) {
    d.use('k');
    must(flag('crack5_open') === 1, 'the seam did not open');
    d.to(21, 2);
    d.settle();
    d.use('h');
    d.use('z');
    d.useAt(22, 0);
    shot('c5-02b-item-nought');
  }
  d.toPt('b');
  d.settle();
  shot('c5-03-vault');
  if (side) {
    d.use('l');
    must(flag('shelf_done') === 1, 'the tagged stone was not taken');
  }
  d.use('weightobj');
  must(knot('splice'), 'Tare did not tie the splice');
  d.toPt('b');
  d.settle();
  d.battleShots.push('c5-b2-auditor');
  d.to(7, 5);
  d.settle();
  mark('Chapter 5 done');
}

function ch6(): void {
  shot('c6-01-fall');
  party();
  d.battleShots.push('c6-b1-landing');
  d.to(9, 7);
  d.use('c');
  d.to(9, 13);
  party();
  d.toPt('b');
  d.settle();
  d.use('r');
  d.use('c');
  party();
  d.to(9, 8);
  d.go(0);
  d.battleShots.push('c6-b2-call');
  d.toPt('b');
  const end = d.settle();
  mark('Chapter 6 done, ending ' + (d.app.save.flags.ending ?? 0) + ', back at ' + end);
  shot('c6-99-title');
}

const here = (): string => d.f?.m.def.id ?? 'none';
const carried = (): number => d.f.carryWt();

/** Solves a puzzle room by search and plays the answer with the keys. Tare must be standing at the room's door. */
function room(id: string): void {
  must(here() === id, 'not in ' + id);
  const ans = solve(id, 'a', d.app.save.flags.tare_wt ? 1 : 0, 6000000);
  if (!ans.moves) throw new Error('no answer for the room ' + id);
  d.play(ans.moves);
  const g = d.pt(MAPS[id].puzzle as string);
  must(d.f.me.x === g.x && d.f.me.y === g.y, 'the answer for ' + id + ' did not reach its gate');
}

/** Sets down whatever Tare holds, then picks up one stone of each weight named, wherever it lies. */
function carry(...wts: number[]): void {
  while (d.f.carry.length) d.putDown();
  for (const w of wts) {
    const p = d.f.props.find((q: { kind: string; wt: number }) => q.kind === 'stone' && q.wt === w);
    if (!p) throw new Error('no stone of weight ' + w + ' lies in ' + here());
    d.useAt(p.x, p.y);
  }
  const want = wts.reduce((a, b) => a + b, 0);
  must(carried() === want, 'Tare carries ' + carried() + ', not ' + want);
}

function ch7(): void {
  must(d.settle() === 'title', 'the game is not at the title screen after the ending');
  d.openFile();
  d.settle();
  must(here() === 'core2' && d.app.save.roster.join() === 'tare' && d.app.save.ch === 7, 'volume two did not open at the core with Tare alone');
  shot('c7-01-core');
  d.use('r');
  d.use('d');
  must(here() === 'core2', 'the back door opened before Tare held the plumb');
  d.use('plumb');
  must(flag('v2_plumb') === 1, 'Tare did not take the plumb');
  d.use('d');
  d.settle();
  must(here() === 'verso1', 'the back door did not open');
  party();
  shot('c7-02-verso');
  d.battleShots.push('c7-b1-alone');
  d.use('r');
  must(flag('v_first') === 1, 'the first fight on the far side did not start');
  d.use('c');
  must(flag('v_second') === 1, 'the second fight on the far side did not start');
  d.toPt('b');
  d.settle();
  must(here() === 'chute' && flag('chute_ask') === 1, 'Nought did not speak at the chute');
  shot('c7-03-nought');
  // The line cannot be taken down before the window is stopped.
  d.toPt('l');
  d.settle();
  must(here() === 'chute', 'the way down opened before the Teller was stopped');
  d.soundTo = 1;
  d.battleShots.push('c7-b2-lump');
  d.use('s');
  d.settle();
  must(d.app.save.roster.includes('nought') && knot('zeppelin') && flag('v2line') === 1, 'Nought did not join');
  handDown(d.app.save, 'nought');
  party();
  if (side) {
    d.soundTo = 3;
    d.use('s');
    d.settle();
    must(flag('snd_chute') >= 3, 'the chute was not sounded to its last mark');
  }
  d.use('r');
  must(flag('t_chute') === 1, 'the lamp talk with Nought did not play');
  d.toPt('b');
  d.settle();
  shot('c7-04-floats');
  room('floatroom');
  must(knot('thief'), 'the knot on the gate post was not found');
  d.toPt('b');
  d.settle();
  must(here() === 'verso2', 'the side shaft did not lead on');
  shot('c7-05-under');
  d.use('r');
  if (side) {
    d.use('c');
    must(flag('side7') === 1, 'the fight by the chest did not start');
  }
  d.toPt('b');
  d.settle();
  must(here() === 'window', 'the window was not reached');
  party();
  shot('c7-06-window');
  d.battleShots.push('c7-b3-teller');
  if (shots) {
    d.logShots.push(['winds up Close', 'c7-l1-close'], ['More than', 'c7-l2-over'], ['files it away', 'c7-l3-files'], ['is sinking', 'c7-l4-sinking'], ['up on the line', 'c7-l5-held'], ['was ready', 'c7-l6-ready']);
    Object.assign(d.targetShots, { setdown: 'c7-t1-setdown', dropit: 'c7-t2-dropit', none: 'c7-t3-none', takeall: 'c7-t4-takeall', sixfingers: 'c7-t5-sixfingers' });
  }
  d.to(7, 5);
  d.go(1);
  d.settle();
  must(here() === 'settlement' && d.app.save.ch === 8 && flag('house_fell') === 1, 'the chapter did not end at the Settlement');
  mark('Chapter 7 done');
}

function ch8(): void {
  shot('c8-01-settlement');
  party();
  d.use('p');
  must(!flag('weigh_in'), 'the post answered empty hands');
  carry(8);
  shot('c8-02-carry');
  d.use('p');
  must(flag('weigh_in') === 1, 'the post did not answer a weight of 8');
  d.use('shop');
  shop('heap');
  carry(8, 3);
  d.use('v');
  must(flag('lv_oven') === 1, 'the oven did not answer a weight of 11');
  if (side) {
    carry(3);
    d.use('t');
    must(flag('pot_done') === 1, 'the pot did not answer the ladle');
    carry(5);
    d.use('i');
    must(flag('bell_done') === 1, 'the bell did not ring');
    carry(2);
    d.use('rkid');
  }
  while (d.f.carry.length) d.putDown();
  d.toPt('y');
  d.settle();
  must(here() === 'heapwest' && flag('c8_tut') === 1, 'the heap fight did not start');
  d.use('sixteen');
  must(!d.app.save.roster.includes('sixteen'), 'Sixteen joined a Tare who carried nothing');
  carry(8, 5, 3);
  shot('c8-03-sixteen');
  d.use('sixteen');
  must(d.app.save.roster.includes('sixteen') && knot('fisherman'), 'Sixteen did not join');
  while (d.f.carry.length) d.putDown();
  handDown(d.app.save, 'sixteen');
  party();
  d.use('r');
  must(flag('t_west') === 1, 'the lamp talk with Sixteen did not play');
  d.use('c');
  d.toPt('e');
  d.settle();
  must(here() === 'settlement', 'the way back east did not lead to the Settlement');
  d.toPt('h');
  d.settle();
  shot('c8-04-house');
  room('house12');
  must(flag('lv_house') === 1 && flag('net_up') === 1, 'the village did not come level');
  d.use('x');
  d.toPt('d');
  d.settle();
  must(here() === 'settlement' && flag('net_seen') === 1, 'the net did not stand up at the well');
  shot('c8-05-net');
  if (side) {
    d.toPt('b');
    d.settle();
    must(here() === 'heapsouth', 'the south road did not lead to the heap');
    d.use('r');
    d.use('c');
    must(flag('side8') === 1, 'the fight on the south heap did not start');
    d.use('cow');
    must(flag('cow2_seen') === 1 && (!knot('cowhitch') || flag('cow2_done') === 1), 'the cow did not answer the hitch');
    d.toPt('e');
    d.settle();
  }
  party();
  d.battleShots.push('c8-b2-net');
  if (shots) {
    d.logShots.push(['They are level', 'c8-l1-level'], ['winds up Come Down', 'c8-l2-down']);
    Object.assign(d.targetShots, { weighin: 'c8-t1-weighin', unload: 'c8-t2-unload' });
    d.choiceShots.q_shop = 'c8-c1-shop';
    d.choiceShots.q_lot = 'c8-c2-lot';
  }
  d.use('net');
  d.settle();
  must(here() === 'settlement2' && flag('net_down') === 1, 'the fight at the well did not end in the sunk village');
  must((flag('hw_kept') === 1) === (flag('hw_stays') === 1), 'the Bailiff did not come down his rope');
  must(!d.app.save.roster.includes('hundredweight'), 'the Bailiff stayed in the party');
  shot('c8-06-sunk');
  // West and back: the level village must not come back, or the fight at the well could be had twice.
  d.toPt('y');
  d.settle();
  d.toPt('e');
  d.settle();
  must(here() === 'settlement2', 'the level village came back after the fight');
  d.use('shop');
  shop('heap');
  if (side) {
    // Lots: the shop sends up what the purse covers, dearest first, and keeps the rest.
    const purse = d.app.save.grains;
    const want = [600, 500, 400, 300].reduce((a, p) => (a.left >= p ? { n: a.n + 1, left: a.left - p } : a), { n: 0, left: purse });
    d.choices.q_shop = 1;
    d.use('shop');
    d.settle();
    d.choices.q_shop = 0;
    must((flag('lots_sent') || 0) === want.n, 'the shop sent up ' + (flag('lots_sent') || 0) + ' lots, and the purse of ' + purse + ' covers ' + want.n);
    must(d.app.save.grains === want.left, 'the lots cost ' + (purse - d.app.save.grains) + ' grains, expected ' + (purse - want.left));
  }
  if (side) {
    d.choices.q_well = 1;
    d.soundTo = 3;
    d.use('o');
    d.settle();
    must(flag('snd_well') >= 3, 'the well was not sounded to its last mark');
    d.choices.q_well = 0;
    if (shots) {
      // The player's page and its soundings side.
      d.tap('b');
      d.step(2);
      for (let i = 0; i < 9; i++) d.tap('down');
      d.tap('a');
      d.step(2);
      d.shot('c8-m1-page');
      d.tap('a');
      d.step(2);
      d.shot('c8-m2-soundings');
      d.tap('b');
      d.tap('b');
      d.step(2);
    }
  }
  d.use('o');
  d.settle();
  must(here() === 'founding' && d.app.save.ch === 9, 'the well did not lead down');
  mark('Chapter 8 done');
}

function ch9(): void {
  shot('c9-01-founding');
  party();
  if (side) {
    d.soundTo = 3;
    d.use('s');
    d.settle();
    must(flag('snd_founding') >= 3, 'the last shaft was not sounded to its last mark');
  }
  d.battleShots.push('c9-b1-clause');
  d.use('r');
  must(flag('c9_tut') === 1 && flag('t_found') === 1, 'the Founding fight or the lamp talk did not play');
  if (side) {
    d.use('c');
    must(flag('side9') === 1, 'the fight by the chest did not start');
  }
  // Up the well and down again: the way back is open, and the chapter card shows once.
  d.toPt('a');
  d.settle();
  must(here() === 'settlement2', 'the way back up the well is shut');
  d.use('o');
  d.settle();
  must(here() === 'founding', 'the well did not lead down a second time');
  d.toPt('b');
  d.settle();
  must(here() === 'gallery', 'the Founding did not lead to the signatories');
  shot('c9-02-signatories');
  d.use('y');
  must(flag('small_seen') === 1, 'the small cast was not looked at');
  if (side) d.use('c');
  d.toPt('b');
  d.settle();
  must(flag('c9_hall') === 1, 'the fight among the casts did not start');
  shot('c9-02-schedule');
  room('lastroom');
  d.toPt('b');
  d.settle();
  must(here() === 'bookroom', 'the schedule did not lead to the book');
  party();
  shot('c9-03-book');
  d.battleShots.push('c9-b2-sum');
  d.to(7, 6);
  d.go(1);
  let end = d.settle();
  if (ending2 === 1) {
    must(end === 'title' && flag('ending2') === 2, 'the estate was not collected');
    mark('Chapter 9 done, collected');
    // A collected estate can still be struck: the file opens in the book room.
    d.openFile();
    d.settle();
    must(here() === 'bookroom', 'the collected file did not open in the book room');
    d.use('underwriter');
    d.use('book');
    end = d.settle();
  }
  must(here() === 'settle4' && end === 'idle', 'striking the page did not lead to Settle');
  must(d.app.save.roster.join() === 'tare' && flag('tare_wt') === 17, 'the last morning did not leave Tare alone with a belt of 17');
  shot('c9-04-settle');
  for (const who of ['killick', 'dram', 'poise', 'baker', 'kid', 'dreg', 'loft', 'scruple', 'o', 'k', 'v', '1']) d.use(who);
  if (flag('gram_kept')) d.use('gram');
  if (flag('grain_kept')) d.use('grain');
  if (flag('ounce_kept')) d.use('ounce');
  d.use('noughtnpc');
  end = d.settle();
  must(end === 'title' && flag('ending2') === 1, 'the book did not close');
  mark('Chapter 9 done, struck');
  shot('c9-99-title');
}

const chapters = [ch1, ch2, ch3, ch4, ch5, ch6, ch7, ch8, ch9];
let failed = '';
try {
  for (let i = 0; i < Math.min(last, chapters.length); i++) chapters[i]();
} catch (e) {
  failed = (e as Error).message;
  try { d.shot('FAILED'); } catch { /* the screen may not draw */ }
}

const out: string[] = [];
out.push(...marks);
out.push(`total: ${d.fights} fights won, ${d.losses} lost, ${Math.round(d.frames / 3600)} min of play at full speed`);
out.push(`knots: ${d.app.save.knots.join(' ')} | tied: ${d.app.save.tied.join(' ')}`);
const byEnc: Record<string, FightRow[]> = {};
for (const r of rows) (byEnc[r.enc] ??= []).push(r);
for (const k of Object.keys(byEnc).filter((x) => x.includes('boss') || x.includes('tut') || x.includes('grain'))) {
  const a = byEnc[k];
  const w = a.filter((x) => x.won);
  out.push(`  ${k}: ${w.length}/${a.length} won, level after ${a[a.length - 1].lv}, rounds ${w[0] ? w[0].rounds.toFixed(1) : '-'}, lowest health ${w[0] ? Math.round(w[0].minHp * 100) + '%' : '-'}`);
}
const reg = rows.filter((r) => !(r.enc.includes('boss') || r.enc.includes('tut') || r.enc.includes('grain')));
for (let ch = 1; ch <= 9; ch++) {
  const a = reg.filter((r) => r.ch === ch && r.won);
  if (a.length) out.push(`  chapter ${ch} random fights: ${a.length}, rounds ${(a.reduce((p, q) => p + q.rounds, 0) / a.length).toFixed(1)}, lowest health ${Math.round((a.reduce((p, q) => p + q.minHp, 0) / a.length) * 100)}%`);
}
if (failed) out.push('FAILED: ' + failed, ...d.log.slice(-8).map((l) => '  log: ' + l));
console.log(out.join('\n'));
fs.mkdirSync('reports', { recursive: true });
fs.writeFileSync('reports/playthrough' + (asNovice ? '-novice' : '') + '.json', JSON.stringify({ marks, rows, failed, ending, cut }, null, 1));
// --dump=file writes every stored save, so a browser check can continue from where this run stopped.
const dump = args.find((a) => a.startsWith('--dump='));
if (dump) fs.writeFileSync(dump.slice(7), JSON.stringify(Object.fromEntries(d.plat.data)));
if (failed) process.exit(1);
