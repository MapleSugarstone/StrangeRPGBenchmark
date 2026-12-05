// Enemy templates and every fight in story order. Data only.
import type { DmgType } from './tuning';

/** A family of the Quick. Its members age, stand, and leave heirs. */
export interface QuickTmpl {
  name: string; spr: string; mass: number; atk: number; def: number; speed: number;
  moves: [string[], string[], string[]];
  ageless?: boolean; machine?: boolean;
}
/** Anything else: weather, structures, and single slow bodies. */
export interface ThingTmpl {
  name: string; spr: string; mass: number; atk: number; def: number; speed: number; ai: string;
  vuln?: Partial<Record<DmgType, number>>; passive?: boolean; big?: number;
}

export const QUICK: Record<string, QuickTmpl> = {
  flaker: { name: 'Flake-taker', spr: 'q_stone', mass: 16, atk: 2.8, def: 0, speed: 10, moves: [['chip'], ['split'], ['split']] },
  chipper: { name: 'Chipper', spr: 'q_clan', mass: 36, atk: 6.5, def: 0, speed: 10, moves: [['chip'], ['firedouse', 'split'], ['bless']] },
  toppler: { name: 'Toppler', spr: 'q_clan2', mass: 48, atk: 11, def: 0.05, speed: 10, moves: [['harry'], ['topple', 'split'], ['bless']] },
  guard: { name: 'Guard', spr: 'q_guard', mass: 44, atk: 8, def: 0.1, speed: 7, moves: [[], ['strike'], []], ageless: true },
  crew: { name: 'Rope hand', spr: 'q_crew', mass: 40, atk: 6, def: 0, speed: 8, moves: [[], ['rope', 'strike'], []], ageless: true },
  walker: { name: 'Walker', spr: 'q_walker', mass: 48, atk: 17, def: 0, speed: 10, moves: [['chip'], ['split', 'shove'], ['bless']] },
  seater: { name: 'Seater', spr: 'q_seater', mass: 54, atk: 19, def: 0.1, speed: 11, moves: [['chip'], ['bed', 'split'], ['bed']] },
  mortarman: { name: 'Mortar hand', spr: 'q_seater', mass: 48, atk: 6, def: 0, speed: 10, moves: [['bed'], ['bed'], ['bed']] },
  cutter: { name: 'Cutter', spr: 'q_drone', mass: 60, atk: 9.5, def: 0.1, speed: 10, moves: [[], ['split', 'split', 'saw'], []], ageless: true, machine: true },
  tiller: { name: 'Tiller', spr: 'q_tiller', mass: 96, atk: 13, def: 0.1, speed: 10, moves: [[], ['split', 'firedouse'], []], ageless: true, machine: true },
};

const FROST_VULN = { crush: 0.6, cut: 0.3, rot: 0.5, cold: 0, burn: 1.5 };
export const THING: Record<string, ThingTmpl> = {
  frost: { name: 'Frost', spr: 'e_frost', mass: 40, atk: 4, def: 0, speed: 22, ai: 'frost', vuln: FROST_VULN },
  frost2: { name: 'High Frost', spr: 'e_frost', mass: 90, atk: 22, def: 0, speed: 20, ai: 'frost', vuln: FROST_VULN },
  frost3: { name: 'Outrider', spr: 'e_frost', mass: 130, atk: 10, def: 0, speed: 20, ai: 'frost', vuln: FROST_VULN },
  drift: { name: 'Drift', spr: 'e_drift', mass: 11, atk: 4, def: 0, speed: 18, ai: 'drift' },
  flood: { name: 'The Flood', spr: 'e_flood', mass: 1, atk: 0, def: 0, speed: 0, ai: 'none', passive: true, big: 2 },
  brace: { name: 'Brace', spr: 'e_brace', mass: 260, atk: 17, def: 0.15, speed: 9, ai: 'brace' },
  keystone: { name: 'Keystone', spr: 'e_key', mass: 220, atk: 45, def: 0.2, speed: 40, ai: 'settle', big: 2 },
  buttress: { name: 'Buttress', spr: 'e_butt', mass: 75, atk: 0, def: 0.15, speed: 0, ai: 'none' },
  bell: { name: 'Bell', spr: 'e_bell', mass: 60, atk: 0, def: 0, speed: 40, ai: 'bell', vuln: { crush: 1.5 } },
  rust: { name: 'Rust', spr: 'e_rust', mass: 420, atk: 12, def: 0, speed: 20, ai: 'rust', vuln: { crush: 0.25, cut: 0.25, rot: 0.5, burn: 2 }, big: 2 },
  spot: { name: 'Bloom', spr: 'e_spot', mass: 44, atk: 4, def: 0, speed: 16, ai: 'spot', vuln: { crush: 0.25, cut: 0.25, rot: 0.5, burn: 2 } },
  tongue: { name: 'The Carrier', spr: 'e_ice', mass: 640, atk: 40, def: 0.25, speed: 15, ai: 'tongue', vuln: { cold: 0, burn: 1.5, cut: 0.5 }, big: 3 },
  grip: { name: 'Grip', spr: 'e_grip', mass: 84, atk: 0, def: 0, speed: 0, ai: 'none', vuln: { cold: 0, burn: 1.5 } },
};

export interface LineDef { t: string; heirs: number; feud: number; stood?: number }
export interface SchedDef { t: number; ev: string; n?: number }
export interface FightDef {
  id: string; title: string; ch: number; lv: number;
  lines: LineDef[]; things: string[]; sched: SchedDef[];
  legend: number; offerings: number;
  boss?: boolean; quickTime?: boolean; surviveUntil?: number; winOn?: string; cap?: number;
  joinCount?: boolean; loot?: string; optional?: boolean;
  /** Target order for the cursor: these template ids come first. */
  focus?: string[];
  hints?: string[];
  /** What the fight teaches. The balance tool checks that ignoring it hurts. */
  lesson?: string;
}

const F = (d: Partial<FightDef> & { id: string; title: string; ch: number; lv: number; legend: number }): FightDef =>
  ({ lines: [], things: [], sched: [], offerings: 0, ...d });

export const FIGHTS: FightDef[] = [
  F({
    id: 'flakers', title: 'Flake-takers', ch: 1, lv: 1, legend: 18, offerings: 6,
    lines: [{ t: 'flaker', heirs: 1, feud: 3 }],
    hints: ['Fall crushes one enemy. It glances off the Young.', 'Every action costs years. The strip at the top shows who is due next. One dot is ten years.'],
    lesson: 'resist',
  }),
  F({
    id: 'frost', title: 'Frost', ch: 1, lv: 2, legend: 22, offerings: 0, optional: true,
    things: ['frost'],
    hints: ['Frost freezes twice, then thaws. The thaw does the splitting.', 'Stand Fast halves every blow until your next turn.'],
    lesson: 'guard',
  }),
  F({
    id: 'flakers2', title: 'Two Families', ch: 1, lv: 2, legend: 36, offerings: 10,
    lines: [{ t: 'flaker', heirs: 1, feud: 3 }, { t: 'flaker', heirs: 2, feud: 3 }],
    hints: ['The Keeper cuts. You crush. Share the kills and no heir resists.', 'Carvings spend awe, the row of pips. Being struck raises it. So does standing fast.'],
    lesson: 'resist',
  }),
  F({
    id: 'flood', title: 'The Flood', ch: 1, lv: 3, legend: 74, offerings: 0, boss: true,
    things: ['flood'], surviveUntil: 215, loot: 'milk',
    sched: [{ t: 18, ev: 'drift', n: 2 }, { t: 60, ev: 'surge' }, { t: 88, ev: 'drift', n: 2 }, { t: 130, ev: 'surge' }, { t: 150, ev: 'drift', n: 3 }, { t: 200, ev: 'surge' }],
    hints: ['Three surges. Be standing fast when each one lands.', 'Still being here at the end is the win.'],
    lesson: 'guard',
  }),
  F({
    id: 'chippers', title: 'Chippers', ch: 2, lv: 4, legend: 110, offerings: 14,
    lines: [{ t: 'chipper', heirs: 1, feud: 3 }, { t: 'chipper', heirs: 2, feud: 3 }],
    hints: ['Fire, then cold water. The douse is the blow to stand fast for.', 'A line that lives out its feud forgets it and leaves.'],
    lesson: 'resist',
  }),
  F({
    id: 'topplers', title: 'The Topplers', ch: 2, lv: 5, legend: 170, offerings: 24, boss: true, loot: 'bands',
    lines: [{ t: 'toppler', heirs: 3, feud: 4, stood: 1 }, { t: 'toppler', heirs: 3, feud: 4, stood: 1 }],
    hints: ['Their Stood harden the whole family. Fall hits a Stood twice as hard.', 'Topple their dead and that feud never ends.'],
    lesson: 'stood',
  }),
  F({
    id: 'guards', title: 'Night Guards', ch: 3, lv: 6, legend: 150, offerings: 10, quickTime: true,
    lines: [{ t: 'guard', heirs: 0, feud: 9 }, { t: 'guard', heirs: 0, feud: 9 }],
    hints: ['Quick time. You are One. The Stone gets a turn now and then.', 'Quicken lets the Stone act at once. It costs mass.'],
    lesson: 'quicken',
  }),
  F({
    id: 'brace', title: 'Brace', ch: 3, lv: 7, legend: 320, offerings: 30, boss: true, quickTime: true, winOn: 'brace', loot: 'pin', focus: ['brace'],
    things: ['brace'], lines: [{ t: 'crew', heirs: 0, feud: 9 }, { t: 'crew', heirs: 0, feud: 9 }],
    hints: ['Brace hauls the Stone onto the plinth. Eight hauls and it is placed.', 'Hit her hard between her turns and the haul slips.'],
    lesson: 'quicken',
  }),
  F({
    id: 'walkers', title: 'Walkers', ch: 4, lv: 8, legend: 300, offerings: 16,
    lines: [{ t: 'walker', heirs: 1, feud: 3 }, { t: 'walker', heirs: 1, feud: 3 }],
    hints: ['Three shoves roll you back down the road. Stand Fast stops a shove.'],
    lesson: 'guard',
  }),
  F({
    id: 'seaters', title: 'Seaters', ch: 4, lv: 9, legend: 320, offerings: 16,
    lines: [{ t: 'seater', heirs: 1, feud: 3 }, { t: 'seater', heirs: 2, feud: 3 }],
    hints: ['Mortar slows every action. Us can bloom it off.'],
    lesson: 'resist',
  }),
  F({
    id: 'frost2', title: 'High Frost', ch: 4, lv: 9, legend: 300, offerings: 0, optional: true, loot: 'antenna',
    things: ['frost2', 'frost2'],
    hints: ['Two frosts on different counts.'],
    lesson: 'guard',
  }),
  F({
    id: 'foundation', title: 'The Foundation', ch: 4, lv: 11, legend: 520, offerings: 40, boss: true, winOn: 'keystone', loot: 'collar', focus: ['buttress', 'keystone', 'bell'],
    things: ['keystone', 'buttress', 'buttress', 'bell'], lines: [{ t: 'mortarman', heirs: 5, feud: 9 }],
    sched: [{ t: 10, ev: 'set' }],
    hints: ['The mortar sets. At 100 you never leave.', 'The buttresses guard the keystone. The bell eats awe.'],
    lesson: 'stood',
  }),
  F({
    id: 'samplers', title: 'The Cutters', ch: 5, lv: 12, legend: 360, offerings: 30, optional: true,
    lines: [{ t: 'cutter', heirs: 1, feud: 9 }, { t: 'cutter', heirs: 1, feud: 9 }],
    hints: ['Each revision is patched against what broke the last one.'],
    lesson: 'resist',
  }),
  F({
    id: 'rust', title: 'Rust', ch: 5, lv: 12, legend: 620, offerings: 0, boss: true, winOn: 'rust', joinCount: true, focus: ['rust'],
    things: ['rust'],
    hints: ['Rust lowers your greatest mass. Crushing it does almost nothing.', 'The Count seals a bloom shut. At zero it vents.'],
    lesson: 'count',
  }),
  F({
    id: 'outriders', title: 'Outriders', ch: 6, lv: 13, legend: 520, offerings: 0,
    things: ['frost3', 'frost3', 'frost3'],
    hints: ['Three frosts, three counts. Burn is the answer.'],
    lesson: 'guard',
  }),
  F({
    id: 'tillers', title: 'Tillers', ch: 6, lv: 14, legend: 560, offerings: 0,
    lines: [{ t: 'tiller', heirs: 1, feud: 9 }, { t: 'tiller', heirs: 1, feud: 9 }],
    hints: ['Nobody told them to stop.'],
    lesson: 'resist',
  }),
  F({
    id: 'carrier', title: 'The Carrier', ch: 6, lv: 15, legend: 0, offerings: 0, boss: true, winOn: 'tongue', cap: 1400, focus: ['grip', 'tongue'],
    things: ['tongue'],
    hints: ['Three carries and it has you. Quicken shakes one off.', 'It picks your friends up. Break the grip to get them back.'],
    lesson: 'quicken',
  }),
];

export const FIGHT: Record<string, FightDef> = Object.fromEntries(FIGHTS.map((f) => [f.id, f]));
