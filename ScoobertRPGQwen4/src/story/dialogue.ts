// Dialogue engine: in-square dialogue box with portraits, typewriter, choices.
// Scripts are arrays of beats tagged with Harmon story-circle steps via `circle` field.

export type CircleStep = "YOU" | "NEED" | "GO" | "SEARCH" | "FIND" | "TAKE" | "RETURN" | "CHANGE";

// Conditions gate beats and choices on run state, so flags actually branch.
export interface Condition {
  flag?: string;            // flag must be set
  notFlag?: string;         // flag must NOT be set
  chapter?: number;         // current chapter >= this
  notChapter?: number;      // current chapter < this
  item?: string;            // inventory count > 0
  roster?: string;          // member recruited
}

export interface Beat {
  who?: string;             // speaker name
  text?: string;
  portrait?: string;        // roster/enemy id for portrait sprite
  circle?: CircleStep;      // harmon step tag (for fun metrics audit)
  req?: Condition;          // beat only plays if condition holds
  choices?: BeatChoice[];
  setFlag?: string;
  giveItem?: string;
  partyJoin?: string;       // roster id joins here
  battle?: { group: string[]; boss?: string; winFlag?: string; onWin?: string };
  heal?: boolean;
  chapterEnd?: boolean;
}

export interface BeatChoice {
  text: string;
  setFlag?: string;
  goto?: number;
  effect?: string;
  req?: Condition;          // choice only offered if condition holds
}

export interface CondState {
  flags: Record<string, boolean>;
  chapter: number;
  inventory?: Record<string, number>;
  roster?: string[];
}

export function condMet(c: Condition | undefined, s: CondState): boolean {
  if (!c) return true;
  if (c.flag && !s.flags[c.flag]) return false;
  if (c.notFlag && s.flags[c.notFlag]) return false;
  if (c.chapter !== undefined && s.chapter < c.chapter) return false;
  if (c.notChapter !== undefined && s.chapter >= c.notChapter) return false;
  if (c.item && (s.inventory?.[c.item] ?? 0) <= 0) return false;
  if (c.roster && !(s.roster ?? []).includes(c.roster)) return false;
  return true;
}

// Filter a script down to the beats and choices the current state allows.
export function resolveScript(script: Script, s: CondState): Script {
  const out: Beat[] = [];
  for (const b of script) {
    if (!condMet(b.req, s)) continue;
    if (b.choices) {
      const cs = b.choices.filter(c => condMet(c.req, s));
      if (cs.length === 0) continue; // no valid choice: skip the whole beat
      out.push({ ...b, choices: cs });
    } else out.push(b);
  }
  return out;
}

export type Script = Beat[];

export interface DialogueRuntime {
  script: Script;
  index: number;
  charIndex: number;       // typewriter position
  done: boolean;
  choosing: boolean;
  choiceIndex: number;
}

export function startDialogue(script: Script): DialogueRuntime {
  return { script, index: 0, charIndex: 0, done: false, choosing: false, choiceIndex: 0 };
}

export function currentBeat(rt: DialogueRuntime): Beat | null {
  if (rt.index >= rt.script.length) return null;
  return rt.script[rt.index];
}

// Advance typewriter; returns true when the beat is fully revealed.
export function advanceText(rt: DialogueRuntime, speed = 2): boolean {
  const b = currentBeat(rt);
  if (!b) return true;
  rt.charIndex += speed;
  if (rt.charIndex >= (b.text ?? "").length) { rt.charIndex =  (b.text ?? "").length; return true; }
  return false;
}

// Confirm pressed: if typing, finish; if choices, pick; else next beat. Returns "next" | "chose" | "end".
export function confirmBeat(rt: DialogueRuntime): "next" | "chose" | "end" {
  const b = currentBeat(rt);
  if (!b) return "end";
  if (rt.charIndex <  (b.text ?? "").length) { rt.charIndex =  (b.text ?? "").length; return "next"; }
  if (b.choices && b.choices.length > 0) {
    rt.choosing = true;
    return "next";
  }
  rt.choosing = false;
  rt.index++;
  rt.charIndex = 0;
  if (rt.index >= rt.script.length) return "end";
  return "next";
}

export function moveChoice(rt: DialogueRuntime, dir: number) {
  const b = currentBeat(rt);
  if (!b?.choices) return;
  rt.choiceIndex = (rt.choiceIndex + dir + b.choices.length) % b.choices.length;
}

export function pickChoice(rt: DialogueRuntime): { text: string; setFlag?: string; goto?: number; effect?: string } | null {
  const b = currentBeat(rt);
  if (!b?.choices) return null;
  const c = b.choices[rt.choiceIndex];
  rt.choosing = false;
  rt.index++;
  rt.charIndex = 0;
  if (rt.index >= rt.script.length) return c;
  return c;
}

// Audit helper for Fun Metrics: which circle steps a script covers.
export function circleCoverage(script: Script): CircleStep[] {
  const seen = new Set<CircleStep>();
  for (const b of script) if (b.circle) seen.add(b.circle);
  return [...seen];
}

export const ALL_CIRCLE_STEPS: CircleStep[] = ["YOU", "NEED", "GO", "SEARCH", "FIND", "TAKE", "RETURN", "CHANGE"];