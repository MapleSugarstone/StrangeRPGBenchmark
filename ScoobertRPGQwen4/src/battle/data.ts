// Battle data: skills, enemies, party classes. Pure data + stat math (DOM-free).

export type Element = "none" | "volt" | "frost" | "void" | "echo" | "gravity" | "light";

export interface Skill {
  id: string;
  name: string;
  mp: number;
  power: number;        // multiplier of atk or mag
  element: Element;
  target: "one" | "all";
  usesMag?: boolean;
  targetAlly?: boolean; // heals/buffs the actor's own side instead of foes
  status?: { id: StatusId; chance: number; turns: number };
  desc: string;
}

export type StatusId = "stun" | "burn" | "freeze" | "guard" | "atkup" | "defup" | "shred" | "charged" | "douse" | "blur" | "locked" | "erratum";

export interface StatusDef { id: StatusId; name: string; desc: string; }

export const STATUSES: Record<StatusId, StatusDef> = {
  stun:    { id: "stun", name: "Stun", desc: "Skips next turn." },
  burn:    { id: "burn", name: "Burn", desc: "Loses HP each turn." },
  freeze:  { id: "freeze", name: "Freeze", desc: "Skips turn. A physical hit SHATTERS it (+50%, ends freeze)." },
  guard:   { id: "guard", name: "Guard", desc: "Half damage taken." },
  atkup:   { id: "atkup", name: "Atk Up", desc: "+50% attack." },
  defup:   { id: "defup", name: "Def Up", desc: "+50% defense." },
  shred:   { id: "shred", name: "Shred", desc: "-25% defense (stripped shell)." },
  charged: { id: "charged", name: "Charged", desc: "Winding up a heavy blow." },
  douse:   { id: "douse", name: "Douse", desc: "Light hurts half as much. A light skill re-kinds it." },
  blur:    { id: "blur", name: "Blur", desc: "-10% damage per stack. Built by repeating the same skill." },
  locked:  { id: "locked", name: "Locked", desc: "Skill sealed by a redaction. Cannot be used." },
  erratum: { id: "erratum", name: "Erratum", desc: "Element strengths inverted for one round." },
};

// Element chart: attacker element -> defender element -> multiplier.
export function elementMult(att: Element, def: Element): number {
  if (att === "none") return 1;
  const strong: Partial<Record<Element, Element[]>> = {
    volt: ["frost"], frost: ["gravity"], void: ["echo"], echo: ["volt"], gravity: ["void"], light: ["void"],
  };
  if (strong[att]?.includes(def)) return 1.5;
  if (strong[def]?.includes(att)) return 0.75;
  return 1;
}

export interface Stats { hp: number; mp: number; atk: number; def: number; mag: number; res: number; spd: number; }

export interface ClassDef {
  id: string;
  name: string;
  base: Stats;
  growth: Stats;          // per level
  skills: { level: number; skill: string }[];
}

export const CLASSES: Record<string, ClassDef> = {
  Lamplighter: {
    id: "Lamplighter", name: "Lamplighter",
    base: { hp: 22, mp: 8, atk: 6, def: 4, mag: 5, res: 4, spd: 5 },
    growth: { hp: 3, mp: 1, atk: 1.2, def: 0.8, mag: 1, res: 0.8, spd: 0.6 },
    skills: [
      { level: 1, skill: "flare" },
      { level: 3, skill: "emberlight" },
    ],
  },
  Blinker: {
    id: "Blinker", name: "Blinker",
    base: { hp: 16, mp: 12, atk: 4, def: 3, mag: 7, res: 5, spd: 8 },
    growth: { hp: 2, mp: 2, atk: 0.7, def: 0.5, mag: 1.4, res: 1, spd: 1 },
    skills: [
      { level: 1, skill: "spark" },
      { level: 3, skill: "blinkstrike" },
    ],
  },
  Warden: {
    id: "Warden", name: "Warden",
    base: { hp: 26, mp: 10, atk: 7, def: 7, mag: 4, res: 5, spd: 3 },
    growth: { hp: 3.5, mp: 1, atk: 1.3, def: 1.4, mag: 0.7, res: 0.8, spd: 0.4 },
    skills: [
      { level: 1, skill: "sigilbash" },
      { level: 2, skill: "frostnail" },
      { level: 3, skill: "wardwall" },
    ],
  },
  Anchor: {
    id: "Anchor", name: "Anchor",
    base: { hp: 28, mp: 6, atk: 8, def: 6, mag: 3, res: 4, spd: 4 },
    growth: { hp: 3.5, mp: 0.8, atk: 1.5, def: 1.1, mag: 0.5, res: 0.6, spd: 0.5 },
    skills: [
      { level: 1, skill: "crash" },
      { level: 3, skill: "downpour" },
    ],
  },
  Reaver: {
    id: "Reaver", name: "Reaver",
    base: { hp: 20, mp: 14, atk: 6, def: 4, mag: 8, res: 6, spd: 6 },
    growth: { hp: 2.5, mp: 2, atk: 1, mag: 1.5, res: 1.2, def: 0.7, spd: 0.7 },
    skills: [
      { level: 1, skill: "strip_shell" },
      { level: 3, skill: "unmake" },
    ],
  },
  Weaver: {
    id: "Weaver", name: "Weaver",
    base: { hp: 24, mp: 12, atk: 5, def: 5, mag: 6, res: 6, spd: 6 },
    growth: { hp: 3, mp: 1.5, atk: 0.9, def: 0.9, mag: 1.2, res: 1.1, spd: 0.8 },
    skills: [
      { level: 1, skill: "chord" },
      { level: 3, skill: "manyvoices" },
    ],
  },
  Radiant: {
    id: "Radiant", name: "Radiant",
    base: { hp: 26, mp: 16, atk: 7, def: 6, mag: 9, res: 7, spd: 7 },
    growth: { hp: 3, mp: 2, atk: 1.2, def: 1, mag: 1.6, res: 1.3, spd: 0.9 },
    skills: [
      { level: 1, skill: "dawnbreak" },
      { level: 4, skill: "relight" },
    ],
  },
  // --- Act 2 classes ---
  Errata: {
    id: "Errata", name: "Errata",
    base: { hp: 18, mp: 14, atk: 5, def: 4, mag: 7, res: 6, spd: 7 },
    growth: { hp: 2.2, mp: 1.8, atk: 0.8, def: 0.6, mag: 1.3, res: 1, spd: 0.8 },
    skills: [
      { level: 1, skill: "redact" },
      { level: 2, skill: "paste" },
      { level: 4, skill: "erratum" },
    ],
  },
  Indexer: {
    id: "Indexer", name: "Indexer",
    base: { hp: 30, mp: 12, atk: 9, def: 8, mag: 6, res: 6, spd: 4 },
    growth: { hp: 3.6, mp: 1, atk: 1.4, def: 1.3, mag: 0.8, res: 0.8, spd: 0.4 },
    skills: [
      { level: 1, skill: "index" },
      { level: 3, skill: "treasury" },
      { level: 5, skill: "foreclose" },
    ],
  },
  Auditor: {
    id: "Auditor", name: "Auditor",
    base: { hp: 24, mp: 8, atk: 7, def: 6, mag: 4, res: 5, spd: 5 },
    growth: { hp: 3, mp: 0.8, atk: 1.1, def: 1, mag: 0.6, res: 0.7, spd: 0.5 },
    skills: [], // The Taxman does not fight; the class exists for his restored ledger.
  },
};

export const SKILLS: Record<string, Skill> = {
  flare:       { id: "flare", name: "Flare", mp: 2, power: 1.4, element: "light", target: "one", usesMag: true, desc: "Lamp-light bolt." },
  emberlight:  { id: "emberlight", name: "Emberlight", mp: 4, power: 1.1, element: "light", target: "all", usesMag: true, desc: "Light hits all foes." },
  spark:       { id: "spark", name: "Spark", mp: 2, power: 1.3, element: "volt", target: "one", usesMag: true, status: { id: "stun", chance: 0.2, turns: 1 }, desc: "Volt jab, may stun." },
  blinkstrike: { id: "blinkstrike", name: "Blink Strike", mp: 3, power: 1.8, element: "volt", target: "one", desc: "Teleport slash." },
  sigilbash:   { id: "sigilbash", name: "Sigil Bash", mp: 2, power: 1.5, element: "none", target: "one", desc: "Shield slam." },
  frostnail:   { id: "frostnail", name: "Frost Nail", mp: 3, power: 1.1, element: "frost", target: "one", usesMag: true, status: { id: "freeze", chance: 0.6, turns: 2 }, desc: "Rime spike: may freeze. A physical hit then SHATTERS it." },
  wardwall:    { id: "wardwall", name: "Ward Wall", mp: 3, power: 0, element: "none", target: "one", status: { id: "defup", chance: 1, turns: 3 }, desc: "Def up on ally." },
  crash:       { id: "crash", name: "Crash", mp: 2, power: 1.6, element: "gravity", target: "one", desc: "Heavy gravity hit." },
  downpour:    { id: "downpour", name: "Downpour", mp: 4, power: 1.2, element: "gravity", target: "all", status: { id: "stun", chance: 0.3, turns: 1 }, desc: "Gravity all, may stun." },
  strip_shell: { id: "strip_shell", name: "Strip Shell", mp: 2, power: 1.2, element: "void", target: "one", status: { id: "shred", chance: 1, turns: 6 }, desc: "Strip a foe's shell (-25% def)." },
  unmake:      { id: "unmake", name: "Unmake", mp: 5, power: 1.4, element: "void", target: "one", desc: "Concept-stripping blast." },
  chord:       { id: "chord", name: "Chord", mp: 2, power: 1.2, element: "echo", target: "all", usesMag: true, desc: "Echo chord hits all." },
  manyvoices:  { id: "manyvoices", name: "Many Voices", mp: 4, power: 1.5, element: "echo", target: "one", usesMag: true, status: { id: "burn", chance: 0.5, turns: 2 }, desc: "Voices sear one foe." },
  dawnbreak:   { id: "dawnbreak", name: "Dawnbreak", mp: 3, power: 1.2, element: "light", target: "all", usesMag: true, desc: "Sunlight on all foes." },
  relight:     { id: "relight", name: "Relight", mp: 6, power: 0, element: "light", target: "all", status: { id: "atkup", chance: 1, turns: 3 }, desc: "Relight allies: atk up." },
  // --- Act 2 (The Margin) ---
  redact:      { id: "redact", name: "Redact", mp: 3, power: 0, element: "void", target: "one", status: { id: "locked", chance: 1, turns: 1 }, desc: "Seal one foe's next skill." },
  paste:       { id: "paste", name: "Paste", mp: 4, power: 0, element: "echo", target: "one", usesMag: true, desc: "Re-ink a fallen ally at half HP." },
  erratum:     { id: "erratum", name: "Erratum", mp: 3, power: 0, element: "none", target: "one", status: { id: "erratum", chance: 1, turns: 1 }, desc: "Invert a foe's element strengths, 1 round." },
  index:       { id: "index", name: "Index", mp: 2, power: 0, element: "none", target: "one", desc: "Mark a foe: party hits it +20% (Focus, upgraded)." },
  foreclose:   { id: "foreclose", name: "Foreclose", mp: 5, power: 2.0, element: "void", target: "one", desc: "Collect a debt. Heavy void hit." },
  treasury:    { id: "treasury", name: "Treasury", mp: 6, power: 0, element: "light", target: "all", usesMag: true, desc: "Spend a memory: heal all allies." },
  smudge:      { id: "smudge", name: "Smudge", mp: 3, power: 0.8, element: "void", target: "one", status: { id: "douse", chance: 0.6, turns: 2 }, desc: "Smear light out of the air." },
  unwrite:     { id: "unwrite", name: "Unwrite", mp: 6, power: 1.6, element: "void", target: "all", desc: "Erase a line of reality. Hits all." },
  reink:       { id: "reink", name: "Reink", mp: 4, power: 1.0, element: "light", target: "one", usesMag: true, desc: "Write light back onto a doused foe." },
};

// Sigils usable as one-shot battle items. The engine interprets `effect`.
export interface SigilItem {
  id: string;
  name: string;
  effect: "partyShield" | "burstAll" | "gravityStun" | "fullHeal";
  turns?: number;      // partyShield duration
  power?: number;      // burstAll / gravityStun
  element?: Element;
  usesMag?: boolean;
  amount?: number;     // fullHeal
  desc: string;
}

export const SIGIL_ITEMS: Record<string, SigilItem> = {
  sigil_ward:    { id: "sigil_ward", name: "Ward Sigil", effect: "partyShield", turns: 2, desc: "Guard + def up, party, 2 turns." },
  sigil_flare:   { id: "sigil_flare", name: "Flare Sigil", effect: "burstAll", power: 1.5, element: "light", usesMag: true, desc: "Light burst on all foes." },
  sigil_anchor:  { id: "sigil_anchor", name: "Anchor Sigil", effect: "gravityStun", power: 1.4, element: "gravity", desc: "Gravity hit + guaranteed stun." },
  res_nullward:  { id: "res_nullward", name: "Null-Ward", effect: "partyShield", turns: 3, desc: "Stronger ward, party, 3 turns." },
  res_dawnchorus:{ id: "res_dawnchorus", name: "Dawn Chorus", effect: "fullHeal", amount: 30, desc: "Full-party heal." },
  res_homegrav:  { id: "res_homegrav", name: "Gravity of Home", effect: "burstAll", power: 1.8, element: "gravity", desc: "Gravity on all foes." },
};

export function isSigilItem(id: string): boolean { return id in SIGIL_ITEMS; }

export interface EnemyDef {
  id: string;
  name: string;
  kind: "creature" | "boss";
  seed: number;
  palIndex: number; // which enemy palette
  stats: Stats;
  skills: string[];      // skill ids the enemy may use
  xp: number;
  drops: { id: string; chance: number }[];
  resist: Element;
  // Combat Loop Rework:
  tactic?: Tactic;       // how this foe fights (default "aggro")
  poiseMax?: number;     // poise meter: damage chips it; 0 -> staggered
}

// Per-enemy battle tactics so fights are not all the same. The AI reads these
// in aiAction(); each changes WHO a foe hits and WHEN it uses specials.
export type Tactic = "aggro" | "guardian" | "ritualist" | "berserker" | "trickster";

// Status Reactions: a status on the target + the right element = a named
// payoff with bonus damage. Setup -> detonation; rewards skill ordering.
export interface ReactionDef {
  id: string;
  name: string;          // printed as a flare: "SHATTER!"
  setup: StatusId;       // status the target must carry
  element?: Element;     // element the triggering hit must deal (omit = any of the right kind)
  physical?: boolean;    // trigger is a physical (non-magical) hit
  mult: number;          // damage multiplier applied to the trigger
  clears?: StatusId;     // status consumed by the reaction
  desc: string;
}

export const REACTIONS: ReactionDef[] = [
  { id: "shatter",   name: "SHATTER",   setup: "freeze", physical: true, mult: 1.5, clears: "freeze", desc: "Physical hit on a frozen foe: the shell bursts (+50%, freeze ends)." },
  { id: "overload",  name: "OVERLOAD",  setup: "burn",   element: "volt",   mult: 1.4, desc: "Volt hit on a burning foe: the fire takes the charge (+40%)." },
  { id: "crush",     name: "CRUSH",     setup: "shred",  element: "gravity", mult: 1.4, desc: "Gravity hit on a stripped foe: the shell cannot hold (+40%)." },
  { id: "resonance", name: "RESONANCE", setup: "stun",   element: "echo",   mult: 1.3, desc: "Echo hit on a stunned foe: the note lands true (+30%)." },
];

// Look up the reaction a hit triggers, or null. A reaction with no `element`
// (SHATTER) triggers on any hit of the required kind; otherwise the element
// must match exactly.
export function reactionFor(target: CombatantLike, element: Element, usesMag: boolean): ReactionDef | null {
  for (const r of REACTIONS) {
    if (r.element && r.element !== element) continue;
    if (r.physical && usesMag) continue;
    if (!target.statuses.some(s => s.id === r.setup)) continue;
    return r;
  }
  return null;
}

// Minimal shape reactionFor needs (avoids an import cycle with engine.ts).
export interface CombatantLike { statuses: { id: StatusId; turns: number }[]; }

const E_PALS = ["enemyA", "enemyB", "enemyC", "enemyD", "null"] as const;
export function enemyPalette(i: number) { return E_PALS[i % E_PALS.length]; }

export const ENEMIES: Record<string, EnemyDef> = {
  // Chapter 1
  staticmouse: { id: "staticmouse", name: "Hush Mouse", kind: "creature", seed: 11, palIndex: 0,
    stats: { hp: 12, mp: 0, atk: 5, def: 2, mag: 2, res: 2, spd: 6 },
    skills: [], xp: 6, drops: [{ id: "tonic", chance: 0.3 }], resist: "none" },
  echo_wisp: { id: "echo_wisp", name: "Echo Wisp", kind: "creature", seed: 12, palIndex: 2,
    stats: { hp: 14, mp: 6, atk: 4, def: 2, mag: 6, res: 4, spd: 5 },
    skills: ["spark"], xp: 8, drops: [{ id: "tonic", chance: 0.25 }], resist: "volt" },
  taxman: { id: "taxman", name: "The Tither", kind: "boss", seed: 13, palIndex: 1,
    stats: { hp: 128, mp: 8, atk: 6, def: 4, mag: 5, res: 3, spd: 3 },
    skills: ["sigilbash", "strip_shell"], xp: 40, drops: [{ id: "key_tithe", chance: 1 }], resist: "none",
    tactic: "ritualist", poiseMax: 70 },
  // Chapter 2
  static_priest: { id: "static_priest", name: "Hush Cantor", kind: "creature", seed: 21, palIndex: 2,
    stats: { hp: 20, mp: 8, atk: 6, def: 4, mag: 7, res: 5, spd: 4 },
    skills: ["spark", "chord"], xp: 12, drops: [{ id: "glyph_a", chance: 0.4 }], resist: "volt" },
  noise_hound: { id: "noise_hound", name: "Rift Hound", kind: "creature", seed: 22, palIndex: 1,
    stats: { hp: 18, mp: 0, atk: 8, def: 3, mag: 3, res: 3, spd: 7 },
    skills: [], xp: 11, drops: [{ id: "glyph_b", chance: 0.4 }], resist: "none" },
  static_sermon: { id: "static_sermon", name: "The Antiphon", kind: "boss", seed: 23, palIndex: 2,
    stats: { hp: 144, mp: 14, atk: 11, def: 6, mag: 8, res: 5, spd: 5 },
    skills: ["chord", "emberlight", "strip_shell"], xp: 70, drops: [{ id: "key_sermon", chance: 1 }], resist: "echo",
    tactic: "berserker", poiseMax: 80 },
  // Chapter 3
  dozing_shade: { id: "dozing_shade", name: "Dozing Shade", kind: "creature", seed: 31, palIndex: 3,
    stats: { hp: 26, mp: 6, atk: 8, def: 5, mag: 5, res: 5, spd: 3 },
    skills: ["crash"], xp: 15, drops: [{ id: "tonic", chance: 0.35 }], resist: "gravity" },
  grav_mite: { id: "grav_mite", name: "Grav Mite", kind: "creature", seed: 32, palIndex: 0,
    stats: { hp: 16, mp: 4, atk: 6, def: 6, mag: 4, res: 4, spd: 8 },
    skills: [], xp: 12, drops: [{ id: "glyph_c", chance: 0.4 }], resist: "gravity" },
  somnus: { id: "somnus", name: "Somnus, the Sleepless Gate", kind: "boss", seed: 33, palIndex: 3,
    stats: { hp: 267, mp: 15, atk: 15, def: 8, mag: 9, res: 6, spd: 4 },
    skills: ["downpour", "crash", "wardwall"], xp: 110, drops: [{ id: "key_gate", chance: 1 }], resist: "frost",
    tactic: "ritualist", poiseMax: 100 },
  // Chapter 4
  choir_acolyte: { id: "choir_acolyte", name: "Choir Acolyte", kind: "creature", seed: 41, palIndex: 3,
    stats: { hp: 30, mp: 10, atk: 9, def: 6, mag: 8, res: 6, spd: 5 },
    skills: ["unmake", "chord"], xp: 20, drops: [{ id: "tonic", chance: 0.3 }], resist: "echo" },
  name_thief: { id: "name_thief", name: "Name Thief", kind: "creature", seed: 42, palIndex: 1,
    stats: { hp: 24, mp: 8, atk: 10, def: 5, mag: 6, res: 5, spd: 9 },
    skills: ["strip_shell"], xp: 18, drops: [{ id: "glyph_d", chance: 0.4 }], resist: "void" },
  first_voice: { id: "first_voice", name: "The First Archivist", kind: "boss", seed: 43, palIndex: 4,
    stats: { hp: 531, mp: 20, atk: 18, def: 9, mag: 12, res: 8, spd: 6 },
    skills: ["unmake", "strip_shell", "manyvoices"], xp: 160, drops: [{ id: "key_voice", chance: 1 }], resist: "void",
    tactic: "berserker", poiseMax: 140 },
  // Chapter 5
  unwritten_knight: { id: "unwritten_knight", name: "Ledger Knight", kind: "creature", seed: 51, palIndex: 4,
    stats: { hp: 40, mp: 8, atk: 12, def: 9, mag: 5, res: 6, spd: 5 },
    skills: ["sigilbash", "crash"], xp: 26, drops: [{ id: "tonic", chance: 0.35 }], resist: "light",
    tactic: "guardian", poiseMax: 45 },
  echo_storm: { id: "echo_storm", name: "Echo Storm", kind: "creature", seed: 52, palIndex: 2,
    stats: { hp: 32, mp: 14, atk: 8, def: 6, mag: 10, res: 8, spd: 7 },
    skills: ["emberlight", "chord"], xp: 24, drops: [{ id: "glyph_b", chance: 0.4 }], resist: "echo",
    tactic: "ritualist", poiseMax: 40 },
  unwritten_king: { id: "unwritten_king", name: "The Ledger-King", kind: "boss", seed: 53, palIndex: 4,
    stats: { hp: 546, mp: 20, atk: 16, def: 8, mag: 11, res: 8, spd: 6 },
    skills: ["unmake", "downpour", "dawnbreak"], xp: 220, drops: [{ id: "key_king", chance: 1 }], resist: "void",
    tactic: "ritualist", poiseMax: 140 },
  // Chapter 6
  null_fragment: { id: "null_fragment", name: "Hush Fragment", kind: "creature", seed: 61, palIndex: 4,
    stats: { hp: 36, mp: 8, atk: 10, def: 8, mag: 8, res: 6, spd: 5 },
    skills: ["unmake"], xp: 30, drops: [{ id: "tonic", chance: 0.4 }], resist: "none",
    tactic: "berserker", poiseMax: 40 },
  hollow_sun: { id: "hollow_sun", name: "The Unsung", kind: "boss", seed: 62, palIndex: 4,
    stats: { hp: 543, mp: 24, atk: 18, def: 10, mag: 12, res: 9, spd: 7 },
    skills: ["unmake", "emberlight", "downpour", "strip_shell"], xp: 300, drops: [], resist: "void",
    tactic: "berserker", poiseMax: 150 },
  // --- Act 2: The Margin ---
  smudge: { id: "smudge", name: "Smudge", kind: "creature", seed: 71, palIndex: 4,
    stats: { hp: 34, mp: 8, atk: 9, def: 6, mag: 7, res: 5, spd: 6 },
    skills: ["smudge"], xp: 26, drops: [{ id: "glyph_a", chance: 0.3 }, { id: "tonic", chance: 0.3 }], resist: "light" },
  blank_moth: { id: "blank_moth", name: "Blank Moth", kind: "creature", seed: 72, palIndex: 0,
    stats: { hp: 26, mp: 10, atk: 7, def: 4, mag: 9, res: 6, spd: 9 },
    skills: ["smudge", "chord"], xp: 24, drops: [{ id: "glyph_b", chance: 0.35 }], resist: "echo" },
  margin_wraith: { id: "margin_wraith", name: "Margin Wraith", kind: "creature", seed: 73, palIndex: 2,
    stats: { hp: 40, mp: 12, atk: 11, def: 7, mag: 9, res: 7, spd: 7 },
    skills: ["strip_shell", "smudge"], xp: 32, drops: [{ id: "glyph_c", chance: 0.35 }, { id: "tonic", chance: 0.3 }], resist: "void",
    tactic: "aggro", poiseMax: 50 },
  redactor: { id: "redactor", name: "The Redactor", kind: "boss", seed: 74, palIndex: 4,
    stats: { hp: 144, mp: 16, atk: 11, def: 6, mag: 7, res: 5, spd: 5 },
    skills: ["redact", "unmake", "smudge"], xp: 240, drops: [{ id: "key_redactor", chance: 1 }], resist: "echo",
    tactic: "ritualist", poiseMax: 95 },
  half_written: { id: "half_written", name: "The Half-Heard", kind: "boss", seed: 75, palIndex: 1,
    stats: { hp: 217, mp: 20, atk: 15, def: 8, mag: 10, res: 7, spd: 6 },
    skills: ["foreclose", "downpour", "emberlight", "strip_shell"], xp: 280, drops: [{ id: "key_halfwritten", chance: 1 }], resist: "light",
    tactic: "berserker", poiseMax: 120 },
  blank_page: { id: "blank_page", name: "The Silent Page", kind: "boss", seed: 76, palIndex: 0,
    stats: { hp: 266, mp: 24, atk: 15, def: 8, mag: 12, res: 8, spd: 8 },
    skills: ["unwrite", "redact", "unmake"], xp: 400, drops: [], resist: "light",
    tactic: "ritualist", poiseMax: 135 },
};

// Battle groups per chapter (random trash + fixed bosses above).
export const GROUPS: Record<string, string[]> = {
  ch1_fields: ["staticmouse", "staticmouse"],
  ch1_fields2: ["echo_wisp", "staticmouse"],
  ch2_trash: ["static_priest", "noise_hound"],
  ch3_trash: ["dozing_shade", "grav_mite"],
  ch4_trash: ["choir_acolyte", "name_thief"],
  ch5_trash: ["unwritten_knight", "echo_storm"],
  ch6_trash: ["null_fragment", "null_fragment"],
  ch7_trash: ["smudge", "blank_moth"],
  ch8_trash: ["margin_wraith", "smudge"],
  ch9_trash: ["margin_wraith", "blank_moth"],
};

export function statsAtLevel(cls: ClassDef, level: number): Stats {
  const g = cls.growth, b = cls.base;
  const r = (n: number) => Math.round(n);
  const L = level - 1;
  return {
    hp: r(b.hp + g.hp * L), mp: r(b.mp + g.mp * L),
    atk: r(b.atk + g.atk * L), def: r(b.def + g.def * L),
    mag: r(b.mag + g.mag * L), res: r(b.res + g.res * L),
    spd: r(b.spd + g.spd * L),
  };
}

export function xpForLevel(level: number): number {
  // XP needed to go from `level` to level+1
  return Math.round(10 * Math.pow(level, 1.5));
}