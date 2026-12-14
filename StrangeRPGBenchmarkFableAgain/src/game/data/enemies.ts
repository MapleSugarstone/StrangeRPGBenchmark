import type { Action, AiHelp, Battle, EnemyDef, Unit } from '../types.ts';
import { P, S, type Spec } from '../../gfx/sprites.ts';

export const ENEMIES: Record<string, EnemyDef> = {};

interface Extra { traits?: string[]; pat?: string[]; cyc?: string[]; ai?: EnemyDef['ai']; death?: EnemyDef['death']; minWt?: number; boss?: boolean; drop?: [string, number][]; spd?: number }

/** Stats come from a level and three role multipliers, so a whole chapter can be retuned by level. */
function mk(
  id: string, name: string, lv: number, m: [number, number, number], wt: number, cap: number,
  skills: string[], spr: Spec, entry: string, x: Extra = {},
): void {
  const boss = !!x.boss;
  ENEMIES[id] = {
    id, name, spr, wt, cap, skills, entry,
    hp: Math.round(m[0] * (11 + 8.5 * lv)),
    pow: Math.round(m[1] * (3 + 1.85 * lv)),
    grd: Math.round(m[2] * (1.5 + 0.8 * lv)),
    xp: Math.round((5.25 + 3.15 * lv) * (boss ? 5 : 1)),
    // On the far side everything is already paid, so it pays half as many grains.
    gr: Math.round((2.6 + 1.05 * lv + 0.09 * lv * lv) * (boss ? 5 : 1) * (lv >= 20 ? 0.5 : 1)),
    spd: boss ? 0.6 : 1,
    ...x,
  };
}

const use = (s: string, t: number[]): Action => ({ s, t });
/** The next move of a fixed cycle. It counts only the turns the unit chose a move. */
function cycle(b: Battle, u: Unit, list: string[]): string {
  const k = 'cyc' + u.i;
  const n = b.flags[k] ?? 0;
  b.flags[k] = n + 1;
  return list[n % list.length];
}
const pick = (h: AiHelp, a: Unit[]): number[] => [h.pick(a).i];

// Chapter 1: the Sounding
mk('mote', 'Dust Mote', 1, [0.5, 0.9, 0.5], 1, 6, ['e_flit'], S('00 00 10 21 21 10 00 00', 2, 8, '+3,3,2'),
  'Dust mote. Under one grain. Not worth an entry.', { drop: [['broth', 0.1]] });
mk('sinker', 'Sinker', 2, [1.3, 1.1, 1.5], 12, 20, ['e_slam', 'e_digin'], S('00 10 30 40 40 40 30 21', 7, 6, 'c1 e2:1'),
  'Sinker. Twelve stone of beetle. Owes nothing, eats lime.', { pat: ['e_slam', 'e_slam', 'e_digin'], drop: [['sandbag', 0.25]] });
mk('drip', 'Lime Drip', 2, [0.9, 0.9, 0.8], 5, 12, ['e_drip', 'e_crust'], S('00 10 10 20 30 30 40 40', 22, 1, 'e5:1 sp.2'),
  'Lime drip. Adds itself to whatever it lands on.', { pat: ['e_crust', 'e_drip'], drop: [['broth', 0.2]] });
mk('plumbfly', 'Plumb-fly', 3, [0.7, 1, 0.7], 3, 8, ['e_ping', 'e_sound'], S('31 20 10 31 40 31 10 10', 12, 8, 'core'),
  'Survey fly, founder make. Measures. Reports to nobody.', { pat: ['e_sound', 'e_ping', 'e_ping'], drop: [['broth', 0.15]] });
mk('lead', 'Sounding Lead', 4, [2.25, 1.05, 1.2], 20, 40, ['e_swing', 'e_reel', 'e_drop'], S('10 10 10 20 30 40 30 10', 2, 8, 's3 e5:1'),
  'Sounding lead. Property of the shaft. Reads depth.', { boss: true, traits: ['ballast'], pat: ['e_reel', 'e_drop', 'e_swing', 'e_swing'] });

// Chapter 2: the Fray
mk('worm', 'Fray-worm', 4, [0.9, 1.15, 0.6], 4, 10, ['e_gnaw'], S('10 20 10 20 10 20 10 00', 18, 5, 'alt'),
  'Fray-worm. Eats rope. Liable for the Tether, in theory.', { drop: [['broth', 0.15]] });
mk('spider', 'Knot-spider', 5, [1.1, 1.15, 0.9], 6, 12, ['e_bite', 'e_webline'], S('43 32 20 30 20 32 43 00', 16, 8, 'E3:0'),
  'Knot-spider. Ties itself to its dinner.', {
    ai: (_b, u, h) => (u.rope < 0 && h.foes.some((f) => f.rope < 0) && u.turn % 3 === 0 ? use('e_webline', pick(h, h.foes.filter((f) => f.rope < 0))) : null),
    pat: ['e_bite'], drop: [['knife', 0.3]],
  });
mk('gull', 'Line-gull', 4, [0.8, 1.1, 0.5], 2, 8, ['e_peck', 'e_snatch'], S('00 43 42 31 20 10 00 00', 1, 6, 's5'),
  'Line-gull. Takes small weights. No fixed address.', { pat: ['e_snatch', 'e_peck', 'e_peck'], drop: [['sandbag', 0.25]] });
mk('hound', 'Lien-hound', 5, [1.1, 1.15, 0.8], 5, 12, ['e_bite', 'e_track'], S('31 20 30 30 30 30 31 31', 1, 4, 'alt e2:1'),
  'Lien-hound. Folded from unpaid notices. Leashed in pairs.', { pat: ['e_track', 'e_bite', 'e_bite'], drop: [['broth', 0.2]] });
mk('cweight', 'Counterweight', 6, [1.5, 1.15, 1.6], 16, 24, ['e_cwdrop', 'e_settle'], S('10 10 20 30 30 40 40 40', 3, 2, 's5'),
  'Counterweight. Half of a lift. Missing its other half.', { pat: ['e_cwdrop', 'e_settle', 'e_cwdrop'], drop: [['sandbag', 0.4]] });
mk('bailiff', 'Hundredweight', 7, [4.3, 1.08, 1.6], 26, 60, ['e_mace', 'e_notice', 'e_seize', 'e_comedown'], P(9, 5, { wide: true, hat: 1, eyes: 1, mark: true }),
  'Hundredweight, Bailiff. Rated for descent.', {
    boss: true, traits: ['ballast'], minWt: 8, pat: ['e_seize', 'e_mace', 'e_comedown', 'e_notice', 'e_mace'],
    ai: (b, u, h) => {
      if (h.hpPct < 0.6 && !b.flags['offer.surrender']) return use('e_terms2', [u.i]);
      const attached = u.rope >= 0 && b.units[u.rope].side !== u.side;
      if (attached || u.turn % 4 !== 1) return null;
      const t = h.foes.find((f) => f.def === 'tare') ?? h.pick(h.foes);
      return use('e_attach', [t.i]);
    },
  });
mk('cage', 'Lift Cage', 6, [2.2, 0.8, 0.6], 14, 30, ['e_rattle'], S('40 41 41 41 41 41 41 40', 2, 9, 'c1'),
  'Lift cage. Roped to its bailiff.', { death: [{ t: 'dmgpct', pct: 0.22 }, { t: 'wt', n: -10 }] });

// Chapter 3: the Drift
mk('jelly', 'Gyre-jelly', 7, [0.9, 1.1, 0.6], 0, 8, ['e_sting'], S('00 20 30 30 30 32 21 32', 18, 16, 'rim'),
  'Gyre-jelly. Born weightless. Leaks what it touches.', { traits: ['driftborn'], drop: [['bladder', 0.3]] });
mk('wardrobe', 'Lost Wardrobe', 8, [1.4, 1.1, 1.3], 9, 18, ['e_doors', 'e_swallow'], S('00 30 30 30 30 30 30 31', 7, 8, 's1 E4:0'),
  'Wardrobe, oak. Foreclosed with contents.', { pat: ['e_doors', 'e_swallow', 'e_doors'], drop: [['stew', 0.2]] });
mk('salvager', 'Salvager', 8, [1.05, 1.1, 0.8], 3, 12, ['e_stab', 'e_hook', 'e_cutballast'], P(20, 21, { hat: 2, tool: 1 }),
  'Salvager. Sells ballast back to the House.', { pat: ['e_hook', 'e_stab', 'e_cutballast'], drop: [['sandbag', 0.4]] });
mk('skiff', 'Collector Skiff', 9, [1.15, 1.05, 1.2], 10, 22, ['e_ram', 'e_scrape'], S('10 10 30 30 40 40 30 00', 21, 1, 's2 s3'),
  'Collector skiff. Scrapes the last grains off the Paid.', { pat: ['e_scrape', 'e_ram'], drop: [['sandbag', 0.4], ['broth', 0.2]] });
mk('ray', 'Kite-ray', 7, [0.8, 1.1, 0.5], 1, 6, ['e_raylash', 'e_updraft'], S('10 20 30 40 30 20 10 10', 12, 1, 'core'),
  'Kite-ray. Rides the updraft. Brings it along.', { traits: ['driftborn'], pat: ['e_updraft', 'e_raylash', 'e_raylash'], drop: [['kite', 0.2]] });
mk('cow', 'Cow', 8, [2, 1.2, 1], 14, 30, ['e_graze', 'e_kick'], S('43 30 20 30 40 40 31 31', 1, 7, 'sp.3 e1:1'),
  'Cow, one. Called with the barn. Still grazing.', {
    traits: ['bystander'],
    ai: (_b, u, h) => (u.hp < u.max ? use('e_kick', pick(h, h.foes)) : use('e_graze', [u.i])),
  });
mk('dredge', 'The Dredge', 10, [2.7, 0.95, 1.4], 24, 60, ['e_grab', 'e_rake', 'e_dump', 'e_skim', 'e_belt'], S('30 40 41 40 40 31 42 42', 21, 4, 'rim'),
  'Dredge. Rakes a town to the grain.', {
    boss: true, minWt: 8, pat: ['e_rake', 'e_grab', 'e_rake'],
    ai: (b, u, h) => {
      if (h.hpPct < 0.78 && !b.flags['offer.salvage']) return use('e_terms3', [u.i]);
      const tare = h.foes.find((f) => f.def === 'tare' && f.wt > 0);
      if (h.hpPct < 0.6 && tare && !u.used.e_belt) return use('e_belt', [tare.i]);
      if (u.wt >= 34 && !u.used.e_dump) return use('e_dump', h.foes.map((f) => f.i));
      const adrift = h.foes.filter((f) => f.wt <= 0 && !f.traits.includes('paid'));
      return adrift.length && u.turn % 2 === 1 ? use('e_skim', adrift.map((f) => f.i)) : null;
    },
  });
mk('grapnel', 'Grapnel', 9, [1.3, 0.9, 1], 8, 16, ['e_snag', 'e_hookon'], S('10 10 10 10 30 42 43 00', 2, 4, 's0'),
  'Grapnel. Belongs to the Dredge.', {
    ai: (_b, u, h) => (u.rope < 0 && u.turn % 2 === 0 && h.foes.some((f) => f.rope < 0) ? use('e_hookon', pick(h, h.foes.filter((f) => f.rope < 0))) : null),
    pat: ['e_snag'],
  });

// Chapter 4: the Stacks
mk('writ', 'Writ', 10, [0.75, 1.3, 0.5], 1, 6, ['e_papercut', 'e_serve'], S('00 30 30 30 30 30 30 00', 1, 15, 'alt ho.1'),
  'Writ. Lends you weight you did not ask for.', { traits: ['driftborn'], pat: ['e_serve', 'e_papercut', 'e_papercut'], drop: [['receipt', 0.25]] });
mk('clerk', 'Clerk', 11, [1.0, 1.6, 0.9], 6, 14, ['e_stamp', 'e_itemize'], P(2, 15, { hat: 1, eyes: 1, mark: true }),
  'Clerk. Three words a sentence.', { pat: ['e_itemize', 'e_stamp', 'e_stamp'], drop: [['iou', 0.25], ['broth', 0.2]] });
mk('inkwell', 'Inkwell', 11, [1.15, 1.38, 1.1], 9, 18, ['e_splash', 'e_blot'], S('00 10 20 30 30 30 30 00', 15, 12, 's1'),
  'Inkwell. Soaks. Stains.', { pat: ['e_blot', 'e_splash'], drop: [['bladder', 0.3]] });
mk('tally', 'Tally-engine', 12, [1.1, 1.0, 1.2], 14, 26, ['e_carry', 'e_compound'], S('30 30 41 40 41 40 30 30', 9, 1, 'sp.3'),
  'Tally-engine. Compounds.', { pat: ['e_compound', 'e_carry', 'e_carry'], drop: [['stew', 0.25]] });
mk('leadcoat', 'Leadcoat', 12, [1.2, 1.0, 1.4], 18, 30, ['e_truncheon', 'e_collect'], P(3, 2, { wide: true, hat: 1, eyes: 1, mark: true }),
  'Leadcoat. Collects in person.', { pat: ['e_collect', 'e_truncheon'], drop: [['sandbag', 0.5]] });
mk('waxseal', 'Seal', 11, [1.0, 1.4, 1], 7, 14, ['e_press', 'e_seal'], S('10 30 40 40 40 40 30 10', 4, 5, 'core rim'),
  'Seal. Closes what you were about to use.', { pat: ['e_seal', 'e_press', 'e_press'], drop: [['receipt', 0.3]] });
mk('registrar', 'The Registrar', 13, [5.2, 1.3, 1.4], 30, 70, ['e_bigstamp', 'e_loanall', 'e_foreclose', 'e_interest'], S('40 40 41 40 40 40 43 43', 7, 1, 's0 sp.2'),
  'The Registrar. Desk, one. Forecloses.', {
    boss: true, minWt: 10, pat: ['e_loanall', 'e_interest', 'e_foreclose', 'e_bigstamp', 'e_bigstamp'],
    ai: (b, u, h) => {
      const owed = h.foes.some((f) => f.debt > 0);
      if (h.hpPct < 0.7 && !b.flags['offer.consolidate'] && !u.wind && owed) return use('e_terms4', [u.i]);
      // With every account clear there is nothing to foreclose, so he stamps.
      if (!u.wind && !owed && u.turn % 5 === 2) return use('e_bigstamp', pick(h, h.foes));
      return null;
    },
  });
mk('drawerc', 'Credit Drawer', 12, [1.5, 0.85, 1], 8, 18, ['e_drawer', 'e_advance'], S('00 30 30 30 30 30 00 00', 7, 9, 'rim E3:0'),
  'Drawer, credit. Advances.', { pat: ['e_advance', 'e_drawer'] });
mk('drawerd', 'Debit Drawer', 12, [1.5, 0.9, 1], 8, 18, ['e_drawer', 'e_collect'], S('00 30 30 30 30 30 00 00', 7, 4, 'rim E3:0'),
  'Drawer, debit. Collects.', { pat: ['e_collect', 'e_drawer'] });

// Chapter 5: the Lender
mk('governor', 'Governor', 13, [1.15, 1.1, 1.3], 10, 30, ['e_fling', 'e_spinup'], S('10 31 42 42 10 10 30 30', 9, 6, 's6 s7'),
  'Governor. Makes itself the heaviest on purpose.', { pat: ['e_spinup', 'e_fling'], drop: [['sandbag', 0.4]] });
mk('arrear', 'Arrear', 13, [0.9, 1.05, 0.6], 6, 16, ['e_loom', 'e_comedue'], S('00 20 30 30 30 30 32 21', 17, 16, 'e3:1 ho.2'),
  'Arrear. An unpaid sum. Grows until it comes due.', {
    traits: ['grow'],
    ai: (_b, u, h) => (u.wt >= u.cap - 1 ? use('e_comedue', h.foes.map((f) => f.i)) : null),
    pat: ['e_loom'], drop: [['receipt', 0.3]],
  });
mk('flywheel', 'Flywheel', 14, [1.3, 1.1, 1.2], 15, 28, ['e_grind', 'e_momentum'], S('20 31 42 43 43 42 31 20', 2, 6, '+3,3,2 +4,3,2 +3,4,2 +4,4,2'),
  'Flywheel. Faster every turn.', { pat: ['e_momentum', 'e_grind', 'e_grind', 'e_grind'], drop: [['kite', 0.3]] });
mk('cpoise', 'Counterpoise', 14, [1.05, 1.05, 1], 8, 40, ['e_match'], S('40 10 10 42 42 10 10 30', 21, 8, 's0'),
  'Counterpoise. Weighs what your heaviest weighs.', { traits: ['mirror'], drop: [['stew', 0.3]] });
mk('moonlet', 'Moonlet', 13, [0.7, 1, 0.7], 3, 8, ['e_sling'], S('00 10 20 30 30 20 10 00', 2, 3, 'sp.3'),
  'Moonlet. Circles whatever is heaviest.', { drop: [['bladder', 0.25]] });
mk('subaud', 'Sub-auditor', 15, [1.15, 1.1, 1.1], 12, 26, ['e_rule', 'e_reassess'], P(1, 17, { hat: 2, eyes: 1, mark: true }),
  'Sub-auditor. Reassesses.', { pat: ['e_reassess', 'e_rule'], drop: [['tonic', 0.2]] });
mk('auditor', 'The Auditor', 16, [4.4, 1.15, 1.6], 60, 86, ['e_entry', 'e_call', 'e_balance'], P(1, 17, { wide: true, hat: 2, robe: true, eyes: 1, mark: true }),
  'The Auditor. Heaviest man alive. Entries only.', {
    boss: true, minWt: 30, traits: ['overload'], pat: ['e_call', 'e_entry', 'e_balance', 'e_entry'],
    ai: (b, u, h) => {
      if (h.hpPct < 0.6 && !b.flags['offer.settlement']) return use('e_terms5', [u.i]);
      return b.flags.nocall && u.turn % 4 === 0 ? use('e_entry', pick(h, h.foes)) : null;
    },
  });
mk('pweight', 'Paperweight', 15, [1.6, 0.95, 1.2], 8, 20, ['e_press', 'e_file'], S('00 10 10 30 40 40 40 00', 17, 1, 's4'),
  'Paperweight. Files for the Auditor.', { pat: ['e_file', 'e_press'] });

// Chapter 6: the fall
mk('hail', 'Hailstone', 16, [0.9, 1, 0.9], 6, 14, ['e_pelt'], S('00 10 30 30 30 30 10 00', 23, 1, 'sp.3 j.3'),
  'Hailstone. Falling at your speed.', { drop: [['broth', 0.2]] });
mk('fbell', 'Loose Bell', 17, [1.6, 1.1, 1.5], 20, 34, ['e_toll', 'e_press'], S('10 20 20 30 30 40 40 10', 9, 8, 's5'),
  'Bell, loose. From the House tower.', { pat: ['e_toll', 'e_press'], drop: [['stew', 0.3]] });
mk('flock', 'Notice-flock', 16, [0.8, 0.95, 0.5], 1, 6, ['e_flurry'], S('32 00 21 43 00 32 10 00', 1, 4, ''),
  'Notice-flock. Every notice ever served.', { traits: ['driftborn'], drop: [['receipt', 0.3]] });
mk('ghook', 'Grab-hook', 17, [1.2, 1.05, 1], 9, 20, ['e_gaff', 'e_haul'], S('10 10 10 10 10 42 42 30', 3, 4, 's0'),
  'Grab-hook. Hauls up.', { pat: ['e_haul', 'e_gaff'], drop: [['sandbag', 0.5]] });
mk('sline', 'Slack Line', 17, [1, 1, 0.8], 4, 12, ['e_linewhip', 'e_tangle'], S('21 32 21 10 21 32 21 10', 20, 7, ''),
  'Slack line. The Tether, in pieces.', {
    ai: (_b: Battle, u: Unit, h: AiHelp) => {
      const free = h.foes.filter((f) => f.rope < 0);
      return u.turn % 3 === 0 && free.length >= 2 ? use('e_tangle', [free[0].i, free[1].i]) : null;
    },
    pat: ['e_linewhip'], drop: [['knife', 0.5]],
  });
mk('thecall', 'The Call', 19, [6.5, 1.15, 1.5], 40, 90, ['e_bighook', 'e_callhaul', 'e_collectitem', 'e_summons', 'e_finalcall'], S('20 10 10 10 42 43 43 30', 17, 4, 's0'),
  'The Call. Collects collateral.', {
    boss: true, minWt: 20,
    ai: (b, u, h) => {
      const p = h.hpPct;
      if (p < 0.6 && !b.flags['offer.collection']) return use('e_terms6', [u.i]);
      const tare = h.foes.find((f) => f.def === 'tare' && f.wt > 0);
      if (b.flags.collectnow) { b.flags.collectnow = 0; if (tare) return use('e_collectitem', [tare.i]); }
      const cyc = p > 0.6 ? ['e_callhaul', 'e_bighook', 'e_summons'] : p > 0.25 ? ['e_collectitem', 'e_bighook', 'e_callhaul', 'e_summons'] : ['e_finalcall', 'e_bighook', 'e_collectitem'];
      let s = cyc[u.turn % cyc.length];
      if (b.flags.nohaul && (s === 'e_callhaul' || s === 'e_summons')) s = 'e_bighook';
      if (s === 'e_summons' || s === 'e_finalcall') return use(s, h.foes.map((f) => f.i));
      if (s === 'e_collectitem') { const t = h.foes.find((f) => f.def === 'tare' && f.wt > 0); return t ? use(s, [t.i]) : use('e_bighook', pick(h, h.foes)); }
      if (s === 'e_callhaul') { const w = h.foes.filter((f) => f.wt > 0); return use(s, pick(h, w.length ? w : h.foes)); }
      void b;
      return use(s, pick(h, h.foes));
    },
  });
// Chapter 7: the Verso. On the far side every entry is one of the Teller's receipts.
mk('backpay', 'Back Payment', 20, [0.7, 0.9, 0.6], 3, 9, ['e_lodge', 'e_nip'], S('00 10 20 30 30 20 10 00', 3, 9, 'sp.2'),
  'Paid: one back payment. From: Knot. Payee: whoever is fullest.', { pat: ['e_lodge', 'e_nip', 'e_nip'], drop: [['broth', 0.2]] });
mk('deadwt', 'Dead Weight', 20, [0.85, 1.0, 0.95], 10, 13, ['e_lean'], S('00 20 30 40 40 40 40 40', 24, 3, 's4'),
  'Paid: one dead weight. From: a holder, deceased. Payee: whoever breaks it.', { death: [{ t: 'wt', n: 5, to: 'foes' }], drop: [['sandbag', 0.4]] });
mk('lump', 'Lump Sum', 20, [1.15, 1.0, 1.3], 20, 24, ['e_thump', 'e_loadall'], S('10 30 40 40 40 40 30 10', 3, 24, 'rim e3:1'),
  'Paid: one lump sum. From: the House. Payee: not found.', { pat: ['e_thump', 'e_loadall', 'e_thump'], drop: [['stew', 0.3]] });
mk('chit', 'Chit', 20, [0.6, 0.8, 0.5], 1, 4, ['e_chit', 'e_nip'], S('00 20 20 20 20 20 00 00', 1, 9, 'alt'),
  'Paid: one chit. From: the window. Payee: bearer.', { pat: ['e_chit', 'e_nip'] });
mk('teller', 'The Teller', 21, [3.35, 1.5, 1.5], 30, 56, ['e_received', 'e_payout', 'e_payout2', 'e_close', 'e_terms7'], S('40 41 40 42 42 40 41 40', 9, 8, 'rim'),
  'Paid: this window. From: the Founders. Payee: the Estate.', {
    boss: true, minWt: 12, traits: ['ballast', 'settles'], cyc: ['e_payout', 'e_payout2', 'e_received', 'e_close'],
    ai: (b, u, h) => (h.hpPct < 0.6 && !b.flags['offer.deposit'] ? use('e_terms7', [u.i]) : null),
  });

// Chapter 8: the Settlement
mk('demand', 'Demand', 23, [0.95, 1.05, 0.8], 6, 30, ['e_weigh', 'e_claim'], S('10 20 30 30 31 31 20 10', 17, 4, 'e2:1'),
  'Paid: nothing. From: nobody. Payee: the Estate, on demand.', {
    // It weighs itself against one of the party, then claims from that one at par.
    ai: (b, u, h) => {
      const k = 'aim' + u.i;
      const old = b.units[(b.flags[k] ?? 0) - 1];
      if (u.turn % 2 === 0 || !old || old.out !== 0) { const t = h.pick(h.foes); b.flags[k] = t.i + 1; return use('e_weigh', [t.i]); }
      return use('e_claim', [old.i]);
    },
    drop: [['receipt', 0.25]],
  });
mk('cclaim', 'Counter-claim', 23, [1.1, 1.0, 1.0], 8, 60, ['e_cmatch'], S('40 10 10 42 42 10 10 40', 17, 8, 's0 s7'),
  'Paid: the same again. From: your heaviest. Payee: your heaviest.', { traits: ['mirror'], drop: [['stew', 0.3]] });
mk('oddgrain', 'Odd Grain', 23, [0.6, 0.85, 0.5], 1, 5, ['e_oddgrain'], S('00 00 10 20 20 10 00 00', 8, 9, 'core'),
  'Paid: one grain over. From: a rounding. Payee: whoever was level.', { drop: [['bladder', 0.3]] });
mk('unclaimed', 'Unclaimed', 23, [1.25, 1.06, 1.3], 11, 99, ['e_thump'], S('00 30 30 30 30 30 30 31', 24, 3, 's1 E4:0'),
  'Paid: one wardrobe, oak, with contents. From: Flotsam. Payee: unclaimed.', { traits: ['fixed'], drop: [['stew', 0.25]] });
mk('hwnet', 'Hundredweight, net', 24, [5.6, 1.3, 6.0], 26, 80, ['e_netmace', 'e_netseize', 'e_netlevel', 'e_netdown', 'e_terms8'], P(24, 3, { wide: true, hat: 1, eyes: 1 }),
  'Paid: one bailiff, net of the bailiff. From: Knot. Payee: the well.', {
    boss: true, minWt: 16,
    ai: (b, u, h) => {
      if (h.hpPct < 0.55 && !b.flags['offer.receipt']) return use('e_terms8', [u.i]);
      const s = cycle(b, u, ['e_netseize', 'e_netmace', 'e_netlevel', 'e_netdown', 'e_netmace']);
      if (s === 'e_netseize') return b.flags.noseize ? use('e_netmace', pick(h, h.foes)) : use(s, [h.heavy(h.foes).i]);
      if (s === 'e_netlevel') {
        // It weighs itself against a member it can match. Come Down goes to that one.
        const can = h.foes.filter((f) => f.wt >= u.minWt && !f.st.braced);
        const t = h.pick(can.length ? can : h.foes);
        b.flags['aim' + u.i] = t.i + 1;
        return use(s, [t.i]);
      }
      if (s === 'e_netdown') {
        const t = b.units[(b.flags['aim' + u.i] ?? 0) - 1];
        return use(s, t && t.out === 0 ? [t.i] : pick(h, h.foes));
      }
      return use(s, pick(h, h.foes));
    },
  });

// Chapter 9: the Estate
mk('clause', 'Clause', 26, [1.0, 1.1, 1.0], 9, 30, ['e_cite', 'e_bind'], S('30 30 00 30 30 00 30 30', 1, 9, 'alt'),
  'Clause. Numbered. Binding on all parties.', { pat: ['e_bind', 'e_cite', 'e_cite'], drop: [['receipt', 0.3]] });
mk('signature', 'Signature', 26, [0.7, 0.95, 0.6], 2, 8, ['e_flourish'], S('21 32 21 10 21 32 43 00', 8, 9, ''),
  'Signature, one of thirty-one. The hand is dead. The ink is wet.', { drop: [['kite', 0.25]] });
mk('share', "Founder's Share", 26, [1.5, 1.1, 1.5], 31, 99, ['e_thump'], S('10 30 40 41 41 40 30 10', 9, 8, 'rim'),
  "Founder's share. One part in thirty-one. Never drawn.", { traits: ['fixed'], drop: [['tonic', 0.3]] });
mk('sum', 'The Sum', 27, [7.2, 1.35, 1.5], 60, 999, ['e_sumentry', 'e_carryfwd', 'e_total', 'e_reckon16', 'e_reckon0', 'e_terms9'], S('40 41 42 43 43 42 41 40', 1, 8, 'rim'),
  'The Sum. Every debt, as one figure.', {
    boss: true, traits: ['fixed', 'sum'],
    // It stands at 60, all Tare can hold, until a third of it is struck or eight of its turns pass. Then at 16, then at nothing.
    ai: (b, u, h) => {
      const p = h.hpPct;
      const ph = b.flags['ph' + u.i] ?? 0;
      const t = (b.flags['pt' + u.i] ?? 0) + 1;
      b.flags['pt' + u.i] = t;
      if (ph < 2 && (p <= (ph === 0 ? 0.66 : 0.33) || t > 8)) {
        b.flags['ph' + u.i] = ph + 1;
        b.flags['pt' + u.i] = 0;
        return use(ph === 0 ? 'e_reckon16' : 'e_reckon0', [u.i]);
      }
      if (p < 0.5 && !b.flags['offer.estate']) return use('e_terms9', [u.i]);
      const s = cycle(b, u, ['e_carryfwd', 'e_sumentry', 'e_total', 'e_sumentry']);
      return s === 'e_sumentry' ? use(s, pick(h, h.foes)) : use(s, h.foes.map((f) => f.i));
    },
  });

mk('chain', 'Chain Link', 18, [1.6, 1, 1.3], 10, 24, ['e_gaff', 'e_haul'], S('10 21 21 10 10 21 21 10', 3, 17, ''),
  'Chain link. Part of the Call.', { pat: ['e_gaff', 'e_haul'] });
