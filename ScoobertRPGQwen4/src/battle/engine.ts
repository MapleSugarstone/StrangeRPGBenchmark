// Battle engine: pure logic, DOM-free so simulations can run it headlessly.

import {
  CLASSES, SKILLS, ENEMIES, GROUPS, SIGIL_ITEMS, isSigilItem, statsAtLevel, xpForLevel, elementMult,
  reactionFor, type Element, type Skill, type Stats, type StatusId, type EnemyDef, type SigilItem, type Tactic,
} from "./data.ts";

// Strike Timing grades (Press Action): the scene computes the grade from the
// sweeping marker and passes it in; the engine only applies the multiplier.
export type TimingGrade = "perfect" | "good" | "ok";
export const TIMING_MULT: Record<TimingGrade, number> = { perfect: 1.4, good: 1.15, ok: 1.0 };

export interface Combatant {
  side: "party" | "foe";
  id: string;          // roster id or enemy def id
  name: string;
  level: number;
  xp: number;
  hp: number; maxHp: number;
  mp: number; maxMp: number;
  stats: Stats;
  skills: string[];
  statuses: { id: StatusId; turns: number }[];
  resist: Element;
  kind: "creature" | "boss" | "member";
  isEnemyDef?: boolean;
  seed: number;
  palIndex: number;
  lastSkillId?: string; // for Blur: repeating the same skill stacks
  // Poise & Stagger: bosses/elites carry a poise meter. Damage chips it; at 0
  // the foe is staggered (loses its next action, takes +50% for a round).
  poise?: number;
  poiseMax?: number;
  staggered?: number;   // rounds remaining staggered
  // Tactic state (ritualist channel counter, etc.)
  tactic?: Tactic;
  channel?: number;     // ritualist: rounds since last channel
}

export interface BattleAction {
  actorIndex: number;             // index into combatants on acting side
  kind: "attack" | "skill" | "item" | "guard" | "flee" | "charge";
  skillId?: string;
  targetIndex?: number;           // index into opposing side
  itemId?: string;
  timing?: TimingGrade;           // strike-timing grade on the triggering blow
}

export interface BattleState {
  party: Combatant[];
  foes: Combatant[];
  round: number;
  order: number[];                // indices into a flattened list; see nextTurn
  log: string[];
  over: null | "win" | "lose" | "flee";
  xpGained: number;
  drops: string[];
  rngState: number;
  items: Record<string, number>;  // party inventory snapshot for item actions
  sigils: string[];               // party sigil snapshot (consumed as battle items)
  guardUsedThisRound: boolean;
  focusIndex: number | null;      // Focus-marked foe (index into bs.foes); +20% party dmg
  guardedIndex: number | null;    // foe protected by a living guardian tactic (-50% dmg taken)
}

// --- RNG (deterministic, seeded) ---
export function nextRand(bs: BattleState): number {
  // xorshift32
  let x = bs.rngState >>> 0;
  x ^= x << 13; x >>>= 0;
  x ^= x >> 17;
  x ^= x << 5; x >>>= 0;
  bs.rngState = x;
  return x / 4294967296;
}

export function seedFrom(...nums: number[]): number {
  let h = 2166136261;
  for (const n of nums) { h ^= n & 0xff; h = Math.imul(h, 16777619); h ^= (n >> 8) & 0xff; h = Math.imul(h, 16777619); }
  return h >>> 0 || 1;
}

// --- Construction ---

export function makeMemberCombatant(m: { id: string; name: string; classId: string; level: number; xp: number; hp: number; mp: number }): Combatant {
  const cls = CLASSES[m.classId];
  const stats = statsAtLevel(cls, m.level);
  const skills = cls.skills.filter(s => s.level <= m.level).map(s => s.skill);
  return {
    side: "party", id: m.id, name: m.name, level: m.level, xp: m.xp,
    hp: Math.min(m.hp, stats.hp), maxHp: stats.hp,
    mp: Math.min(m.mp, stats.mp), maxMp: stats.mp,
    stats, skills, statuses: [], resist: "none", kind: "member",
    seed: 0, palIndex: 0,
  };
}

export function makeEnemyCombatant(def: EnemyDef, levelBump = 0): Combatant {
  return {
    side: "foe", id: def.id, name: def.name, level: 1 + levelBump, xp: 0,
    hp: def.stats.hp, maxHp: def.stats.hp, mp: def.stats.mp, maxMp: def.stats.mp,
    stats: { ...def.stats }, skills: [...def.skills], statuses: [],
    resist: def.resist, kind: def.kind, isEnemyDef: true,
    seed: def.seed, palIndex: def.palIndex,
    poise: def.poiseMax, poiseMax: def.poiseMax, staggered: 0,
    tactic: def.tactic ?? "aggro", channel: 0,
  };
}

export interface PartyInput { id: string; name: string; classId: string; level: number; xp: number; hp: number; mp: number; }

export function startBattle(
  partyInput: PartyInput[], group: string[], seed: number, items: Record<string, number>,
  sigils: string[] = [],
): BattleState {
  const bs: BattleState = {
    party: partyInput.map(makeMemberCombatant),
    foes: group.map(id => makeEnemyCombatant(ENEMIES[id])),
    round: 0, order: [], log: [], over: null, xpGained: 0, drops: [],
    rngState: seed, items: { ...items }, sigils: [...sigils], guardUsedThisRound: false,
    focusIndex: null, guardedIndex: null,
  };
  bs.log.push("Battle start!");
  return bs;
}

export function startBossBattle(partyInput: PartyInput[], bossId: string, seed: number, items: Record<string, number>, sigils: string[] = []): BattleState {
  return startBattle(partyInput, [bossId], seed, items, sigils);
}

// --- Turn machinery ---

function alive(list: Combatant[]): number[] {
  return list.map((c, i) => i).filter(i => list[i].hp > 0);
}

export function livingParty(bs: BattleState): number[] { return alive(bs.party); }
export function livingFoes(bs: BattleState): number[] { return alive(bs.foes); }

// Simple round-based order: all living combatants sorted by spd desc (ties: party first).
export function roundOrder(bs: BattleState): Combatant[] {
  const all = [...bs.party, ...bs.foes];
  return all
    .map((c, i) => ({ c, i }))
    .filter(({ c }) => c.hp > 0)
    .sort((a, b) => b.c.stats.spd - a.c.stats.spd || (a.c.side === "party" ? -1 : 1))
    .map(({ c }) => c);
}

export function hasStatus(c: Combatant, id: StatusId): boolean {
  return c.statuses.some(s => s.id === id);
}

function tickStatuses(c: Combatant, bs: BattleState): string[] {
  const msgs: string[] = [];
  for (const s of c.statuses) s.turns--;
  // burn tick
  if (hasStatus(c, "burn")) {
    const dmg = Math.max(1, Math.round(c.maxHp * 0.06));
    c.hp = Math.max(0, c.hp - dmg);
    msgs.push(`${c.name} burns for ${dmg}.`);
  }
  c.statuses = c.statuses.filter(s => s.turns > 0);
  return msgs;
}

export function damageCalc(
  attacker: Combatant, defender: Combatant, power: number, element: Element, usesMag: boolean, bs: BattleState,
  timing?: TimingGrade,
): { dmg: number; reaction?: string } {
  const atkStat = usesMag ? attacker.stats.mag : attacker.stats.atk;
  let defStat = usesMag ? defender.stats.res : defender.stats.def;
  if (hasStatus(defender, "shred")) defStat *= 0.75; // stripped shell: -25% def
  // Berserker tactic: a cornered foe (below 40% HP) trades defense for offense.
  const berserk = defender.side === "foe" && defender.tactic === "berserker" && defender.hp < defender.maxHp * 0.4;
  if (berserk) defStat *= 0.75;
  let mult = elementMult(element, defender.resist);
  // Erratum: the Marginalian's correction inverts element strengths for a round.
  if (hasStatus(defender, "erratum")) {
    if (mult > 1) mult = 0.75; else if (mult < 1) mult = 1.5;
  }
  // Douse: a doused attacker's light hurts half as much.
  if (hasStatus(attacker, "douse") && element === "light") mult *= 0.5;
  if (hasStatus(attacker, "atkup")) mult *= 1.5;
  if (hasStatus(defender, "defup")) mult *= 0.75;
  // Blur: each stack shaves 10% off the blow (max 3). Built by skill repetition.
  const blurStacks = Math.min(3, defender.statuses.find(s => s.id === "blur")?.turns ?? 0);
  mult *= 1 - 0.1 * blurStacks;
  // Focus: party strikes on the marked foe hit +20%; the rest of the party's
  // damage to other foes is dampened -10%, so Focus is a burst tool, not free.
  if (attacker.side === "party" && defender.side === "foe" && bs.focusIndex !== null) {
    const fi = bs.foes.indexOf(defender);
    if (fi === bs.focusIndex) mult *= 1.2;
    else if (fi >= 0) mult *= 0.9;
  }
  // Guardian: a living guardian tactics foe halves damage to the one it guards.
  if (defender.side === "foe" && bs.guardedIndex !== null && bs.foes.indexOf(defender) === bs.guardedIndex) {
    const guardianAlive = bs.foes.some(f => f.hp > 0 && f.tactic === "guardian" && f !== defender);
    if (guardianAlive) mult *= 0.5;
  }
  // Combat Loop: strike-timing grades on the triggering blow.
  if (timing) mult *= TIMING_MULT[timing];
  // Staggered foes take +50% — the burst window.
  if ((defender.staggered ?? 0) > 0) mult *= 1.5;
  // Berserker offense: the cornered foe's own blows land +50% harder.
  if (attacker.side === "foe" && attacker.tactic === "berserker" && attacker.hp < attacker.maxHp * 0.4) mult *= 1.5;
  // Status Reactions: setup + element = named payoff.
  let reaction: string | undefined;
  const rx = reactionFor(defender, element, usesMag);
  if (rx) { mult *= rx.mult; reaction = rx.name; }
  let dmg = atkStat * power * mult - defStat / 2;
  dmg *= 0.9 + nextRand(bs) * 0.2; // +-10%
  if (hasStatus(defender, "guard")) dmg *= 0.5;
  return { dmg: Math.max(1, Math.round(dmg)), reaction };
}

export function applyStatus(target: Combatant, id: StatusId, turns: number) {
  const existing = target.statuses.find(s => s.id === id);
  if (existing) existing.turns = Math.max(existing.turns, turns);
  else target.statuses.push({ id, turns });
}

// Small suffix printed after a timed strike so the grade reads in the log.
function timingSuffix(timing?: TimingGrade): string {
  if (timing === "perfect") return " PERFECT!";
  if (timing === "good") return " (good)";
  return "";
}

// Post-hit bookkeeping shared by every damaging action: consume SHATTER's
// freeze, chip the target's poise, and trigger a stagger when poise breaks.
// Returns extra messages (reaction flare, stagger). Only foes carry poise.
function afterHit(bs: BattleState, actor: Combatant, target: Combatant, dmg: number, reaction?: string): string[] {
  const msgs: string[] = [];
  if (reaction) msgs.push(`${reaction}!`);
  // SHATTER consumes the freeze it made.
  if (reaction === "SHATTER") target.statuses = target.statuses.filter(s => s.id !== "freeze");
  // Poise chip: damage chips poise, capped so a huge hit can't one-break.
  if (target.poiseMax !== undefined && target.poise !== undefined && target.hp > 0) {
    const cap = Math.max(4, Math.round(target.poiseMax * 0.35));
    target.poise = Math.max(0, target.poise - Math.min(dmg, cap));
    if (target.poise === 0 && (target.staggered ?? 0) === 0) {
      target.staggered = 1;            // loses its next action, takes +50%
      target.poise = target.poiseMax;  // meter resets after the break
      msgs.push(`${target.name} is STAGGERED!`);
      // A staggered foe's wind-up is interrupted: cancel any charge.
      if (hasStatus(target, "charged")) {
        target.statuses = target.statuses.filter(s => s.id !== "charged");
        msgs.push(`${target.name}'s wind-up is broken!`);
      }
    }
  }
  return msgs;
}

// Consume a sigil item and apply its effect. Sigils are one-shot battle items.
function useSigil(bs: BattleState, actor: Combatant, sig: SigilItem): string[] {
  const msgs: string[] = [];
  const foes = bs.foes.filter(f => f.hp > 0);
  const party = bs.party.filter(p => p.hp > 0);
  switch (sig.effect) {
    case "partyShield": {
      const t = sig.turns ?? 2;
      for (const p of party) { applyStatus(p, "guard", t); applyStatus(p, "defup", t); }
      msgs.push(`${sig.name}! The party is warded (${t} turns).`);
      break;
    }
    case "burstAll": {
      for (const f of foes) {
        const { dmg, reaction } = damageCalc(actor, f, sig.power ?? 1.5, sig.element ?? "light", !!sig.usesMag, bs);
        f.hp = Math.max(0, f.hp - dmg);
        msgs.push(`${sig.name} sears ${f.name} for ${dmg}!`);
        msgs.push(...afterHit(bs, actor, f, dmg, reaction));
      }
      break;
    }
    case "gravityStun": {
      const f = bs.foes.find(x => x.hp > 0);
      if (f) {
        const { dmg, reaction } = damageCalc(actor, f, sig.power ?? 1.4, sig.element ?? "gravity", false, bs);
        f.hp = Math.max(0, f.hp - dmg);
        applyStatus(f, "stun", 1);
        msgs.push(`${sig.name} crushes ${f.name} for ${dmg} and stuns it!`);
        msgs.push(...afterHit(bs, actor, f, dmg, reaction));
      }
      break;
    }
    case "fullHeal": {
      for (const p of party) p.hp = Math.min(p.maxHp, p.hp + (sig.amount ?? 30));
      msgs.push(`${sig.name}! The party is made whole.`);
      break;
    }
  }
  return msgs;
}

function performAction(bs: BattleState, actor: Combatant, action: BattleAction): string[] {
  const msgs: string[] = [];
  const foesSide = actor.side === "party" ? bs.foes : bs.party;
  const allies = actor.side === "party" ? bs.party : bs.foes;

  if (actor.hp <= 0) return msgs;
  // Staggered: the foe loses its action entirely (and the party's +50% window
  // is open until this skip resolves).
  if ((actor.staggered ?? 0) > 0) {
    actor.staggered!--;
    msgs.push(`${actor.name} is staggered — the turn is lost!`);
    return msgs;
  }
  if (hasStatus(actor, "stun") || hasStatus(actor, "freeze")) {
    msgs.push(`${actor.name} is ${hasStatus(actor, "stun") ? "stunned" : "frozen"}!`);
    return msgs;
  }

  switch (action.kind) {
    case "attack": {
      const ti = action.targetIndex ?? 0;
      const target = foesSide[ti];
      if (!target || target.hp <= 0) return msgs;
      const { dmg, reaction } = damageCalc(actor, target, 1, "none", false, bs, action.timing);
      target.hp = Math.max(0, target.hp - dmg);
      msgs.push(`${actor.name} hits ${target.name} for ${dmg}.${timingSuffix(action.timing)}`);
      msgs.push(...afterHit(bs, actor, target, dmg, reaction));
      break;
    }
    case "skill": {
      const sk: Skill | undefined = action.skillId ? SKILLS[action.skillId] : undefined;
      if (!sk) return msgs;
      // Locked: a redaction seals the actor's skills for the round.
      if (hasStatus(actor, "locked")) {
        msgs.push(`${actor.name}'s skills are redacted — sealed!`);
        return msgs;
      }
      if (actor.mp < sk.mp) { msgs.push(`${actor.name} lacks MP!`); return msgs; }
      actor.mp -= sk.mp;
      // Index (Margin Stance): mark a foe for the party's Focus.
      if (sk.id === "index") {
        const t = foesSide[action.targetIndex ?? 0];
        if (t && t.hp > 0) {
          bs.focusIndex = bs.foes.indexOf(t);
          msgs.push(`${actor.name} indexes ${t.name}. The party sees its margins.`);
        }
        break;
      }
      // Ally-targeted support: auto-targets (no UI for ally selection yet).
      if (sk.targetAlly) {
        const side = actor.side === "party" ? bs.party : bs.foes;
        const living = side.filter(c => c.hp > 0);
        if (sk.id === "paste") {
          // Re-ink a fallen ally at half HP, or paste a mending line over the hurt-most.
          const fallen = side.find(c => c.hp <= 0);
          if (fallen) {
            fallen.hp = Math.round(fallen.maxHp / 2);
            msgs.push(`${actor.name} pastes ${fallen.name} back into the story! (+${fallen.hp} HP)`);
          } else if (living.length > 0) {
            const hurt = living.slice().sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
            const amt = Math.round((actor.stats.mag || 5) * 1.2) + 6;
            hurt.hp = Math.min(hurt.maxHp, hurt.hp + amt);
            msgs.push(`${actor.name} pastes a mending line over ${hurt.name} (+${amt}).`);
          }
        } else if (sk.id === "reink") {
          // Write light back onto a doused ally (or self).
          const doused = living.filter(c => hasStatus(c, "douse"));
          const t = doused[0] ?? actor;
          t.statuses = t.statuses.filter(s => s.id !== "douse");
          msgs.push(`${actor.name} re-inks the light in ${t === actor ? "themself" : t.name}.`);
        } else if (sk.target === "all") {
          for (const c of living) {
            const amt = Math.round((actor.stats.mag || 5) * 1.1) + 4;
            c.hp = Math.min(c.maxHp, c.hp + amt);
          }
          msgs.push(`${actor.name} opens the ${sk.name}. The party is mended.`);
        }
        break;
      }
      const targets = sk.target === "all"
        ? foesSide.filter(c => c.hp > 0)
        : [foesSide[action.targetIndex ?? 0]].filter(c => c && c.hp > 0);
      if (sk.power > 0) {
        for (const t of targets) {
          const { dmg, reaction } = damageCalc(actor, t, sk.power, sk.element, !!sk.usesMag, bs, action.timing);
          t.hp = Math.max(0, t.hp - dmg);
          msgs.push(`${actor.name} casts ${sk.name} on ${t.name} for ${dmg}!${timingSuffix(action.timing)}`);
          msgs.push(...afterHit(bs, actor, t, dmg, reaction));
        }
      }
      if (sk.status) {
        for (const t of targets) {
          if (nextRand(bs) < sk.status.chance) {
            applyStatus(t, sk.status.id, sk.status.turns);
            msgs.push(`${t.name} gains ${sk.status.id}!`);
          }
        }
      }
      // Blur: repeating the same skill thickens the line — -10% per stack.
      if (actor.lastSkillId === sk.id) {
        const cur = actor.statuses.find(s => s.id === "blur");
        if (cur) cur.turns = Math.min(3, cur.turns + 1);
        else applyStatus(actor, "blur", 2);
        msgs.push(`${actor.name} repeats ${sk.name} — the line blurs! (-10% dmg)`);
      }
      actor.lastSkillId = sk.id;
      break;
    }
    case "item": {
      const itemId = action.itemId ?? "tonic";
      if (isSigilItem(itemId)) {
        const si = bs.sigils.indexOf(itemId);
        if (si < 0) { msgs.push("No sigils left!"); return msgs; }
        bs.sigils.splice(si, 1);
        msgs.push(...useSigil(bs, actor, SIGIL_ITEMS[itemId]));
        break;
      }
      if ((bs.items[itemId] ?? 0) <= 0) { msgs.push("No items left!"); return msgs; }
      bs.items[itemId]--;
      const ti = action.targetIndex ?? 0;
      const target = allies[ti];
      if (target && target.hp > 0) {
        const heal = itemId === "tonic" ? 12 : 6;
        target.hp = Math.min(target.maxHp, target.hp + heal);
        msgs.push(`${actor.name} uses ${itemId} on ${target.name} (+${heal}).`);
      }
      break;
    }
    case "guard": {
      applyStatus(actor, "guard", 1);
      msgs.push(`${actor.name} guards.`);
      break;
    }
    case "charge": {
      // Telegraphed wind-up: a weak hit now, a heavy blow next round. The
      // player sees it coming and can Guard or ward — readable, not a free round.
      applyStatus(actor, "charged", 2);
      const ti = action.targetIndex ?? 0;
      const target = foesSide[ti];
      if (target && target.hp > 0) {
        const { dmg } = damageCalc(actor, target, 0.6, "none", false, bs);
        target.hp = Math.max(0, target.hp - dmg);
        msgs.push(...afterHit(bs, actor, target, dmg));
        msgs.push(`${actor.name} winds up — a glancing blow for ${dmg}. Something is coming...`);
      } else {
        msgs.push(`${actor.name} winds up... something is coming.`);
      }
      break;
    }
    case "flee": {
      if (actor.side === "foe") break;
      const chance = 0.5 + 0.1 * (bs.party.reduce((a, p) => a + p.stats.spd, 0) - bs.foes.reduce((a, f) => a + f.stats.spd, 0));
      if (nextRand(bs) < Math.min(0.9, Math.max(0.1, chance))) {
        bs.over = "flee";
        msgs.push("You fled!");
      } else msgs.push("Could not flee!");
      break;
    }
  }
  return msgs;
}

function checkOver(bs: BattleState): void {
  if (bs.over) return;
  if (bs.foes.every(f => f.hp <= 0)) {
    bs.over = "win";
    // XP + drops
    let xp = 0;
    for (const f of bs.foes) {
      const def = ENEMIES[f.id];
      if (def) {
        xp += def.xp;
        for (const d of def.drops) if (nextRand(bs) < d.chance) bs.drops.push(d.id);
      }
    }
    bs.xpGained = xp;
    bs.log.push(`Victory! +${xp} XP`);
    for (const p of bs.party) {
      if (p.hp > 0) {
        p.xp += xp;
        while (p.xp >= xpForLevel(p.level)) {
          p.xp -= xpForLevel(p.level);
          p.level++;
          const cls = CLASSES[p.id === "wren" ? "Lamplighter" : classForId(p.id)];
          const st = statsAtLevel(cls, p.level);
          p.maxHp = st.hp; p.maxMp = st.mp; p.stats = st;
          for (const s of cls.skills) if (s.level <= p.level && !p.skills.includes(s.skill)) p.skills.push(s.skill);
          p.hp = p.maxHp; p.mp = p.maxMp;
          bs.log.push(`${p.name} reached level ${p.level}!`);
        }
      }
    }
  } else if (bs.party.every(p => p.hp <= 0)) {
    bs.over = "lose";
    bs.log.push("The party falls...");
  }
}

function classForId(id: string): string {
  const map: Record<string, string> = {
    wren: "Lamplighter", mote: "Blinker", ves: "Warden", osk: "Anchor",
    null7: "Reaver", chorus: "Weaver", echo_sun: "Radiant",
    quill: "Errata", unwritten_king: "Indexer",
  };
  return map[id] ?? "Lamplighter";
}

// Advance one full round: every living combatant acts once (party uses policy fn).
export type PolicyFn = (bs: BattleState, actor: Combatant) => BattleAction;

export function runRound(bs: BattleState, partyPolicy: PolicyFn): string[] {
  if (bs.over) return [];
  bs.round++;
  const msgs: string[] = [];
  const order = roundOrder(bs);
  for (const actor of order) {
    if (bs.over) break;
    if (actor.hp <= 0) continue;
    msgs.push(...tickStatuses(actor, bs));
    checkOver(bs);
    if (bs.over) break;
    let action: BattleAction;
    if (actor.side === "party") {
      action = partyPolicy(bs, actor);
    } else {
      action = aiAction(bs, actor);
    }
    msgs.push(...performAction(bs, actor, action));
    checkOver(bs);
  }
  bs.log.push(...msgs);
  return msgs;
}

// Drive a single round actor-by-actor so the scene can interleave UI.
// Returns the round order (combatants in speed order). The scene calls
// runOneTurn() for each entry; the scene supplies the player's action for
// party members and the engine supplies AI actions for foes.
export function beginRound(bs: BattleState): Combatant[] {
  bs.round++;
  return roundOrder(bs);
}

// Execute exactly one actor's turn (status tick + action). The scene passes
// the action for party members; foes always use aiAction.
export function runOneTurn(bs: BattleState, actor: Combatant, action: BattleAction): string[] {
  const msgs: string[] = [];
  msgs.push(...tickStatuses(actor, bs));
  checkOver(bs);
  if (bs.over || actor.hp <= 0) return msgs;
  const resolved = actor.side === "foe" ? aiAction(bs, actor) : action;
  msgs.push(...performAction(bs, actor, resolved));
  checkOver(bs);
  bs.log.push(...msgs);
  return msgs;
}

// Heavy skills are telegraphed: a boss winds up ("charged") one round, then
// releases. Readable agency — the player can Guard or ward the charged round.
function isHeavy(sk: Skill): boolean { return sk.power >= 1.4 || sk.target === "all"; }

// Enemy AI. Bosses telegraph + use skills when MP allows; the `tactic` field
// then varies WHO each foe hits and WHEN, so fights stop being identical.
export function aiAction(bs: BattleState, actor: Combatant): BattleAction {
  const targets = livingParty(bs);
  if (targets.length === 0) return { actorIndex: 0, kind: "guard" };
  const tactic: Tactic = actor.tactic ?? "aggro";
  const lowest = targets.reduce((a, b) => (bs.party[a].hp <= bs.party[b].hp ? a : b));
  // A redaction seals skills: the foe falls back to plain blows.
  const usable = hasStatus(actor, "locked")
    ? []
    : actor.skills.map(id => SKILLS[id]).filter(s => s && actor.mp >= s.mp);

  // Ritualist: every 3rd round, channel a heavy blow instead of a normal one.
  // The channel is visible ("channels...") and breakable by a stagger.
  if (tactic === "ritualist" && usable.length > 0) {
    actor.channel = (actor.channel ?? 0) + 1;
    if (actor.channel % 3 === 0 && actor.mp >= 4) {
      const heavy = usable.filter(isHeavy);
      if (heavy.length > 0) {
        const sk = heavy[Math.floor(nextRand(bs) * heavy.length)];
        return { actorIndex: 0, kind: "skill", skillId: sk.id, targetIndex: sk.target === "all" ? lowest : targets[Math.floor(nextRand(bs) * targets.length)] };
      }
    }
  }

  if (actor.kind === "boss" && usable.length > 0) {
    if (hasStatus(actor, "charged")) {
      // Release the wound-up heavy skill.
      const heavy = usable.filter(isHeavy);
      const sk = heavy.length > 0 ? heavy[Math.floor(nextRand(bs) * heavy.length)] : usable[0];
      actor.statuses = actor.statuses.filter(s => s.id !== "charged");
      const t = sk.target === "all" ? lowest : targets[Math.floor(nextRand(bs) * targets.length)];
      return { actorIndex: 0, kind: "skill", skillId: sk.id, targetIndex: t };
    }
    if (nextRand(bs) < 0.35) {
      const heavy = usable.filter(isHeavy);
      if (heavy.length > 0) {
        // Wind up: weak hit now, heavy release next round (telegraphed).
        return { actorIndex: 0, kind: "charge", targetIndex: lowest };
      }
    }
    const sk = usable[Math.floor(nextRand(bs) * usable.length)];
    const t = sk.target === "all" ? lowest : targets[Math.floor(nextRand(bs) * targets.length)];
    return { actorIndex: 0, kind: "skill", skillId: sk.id, targetIndex: t };
  }

  // Trickster: 30% chance to reposition (swap with a living ally) each round.
  // Reordering the foe row changes which targets the party's AOE/skills reach.
  if (tactic === "trickster" && bs.foes.filter(f => f.hp > 0).length > 1 && nextRand(bs) < 0.3) {
    const living = bs.foes.map((f, i) => ({ f, i })).filter(x => x.f.hp > 0 && x.i !== bs.foes.indexOf(actor));
    if (living.length > 0) {
      const other = living[Math.floor(nextRand(bs) * living.length)];
      const ai = bs.foes.indexOf(actor);
      const tmp = bs.foes[ai]; bs.foes[ai] = bs.foes[other.i]; bs.foes[other.i] = tmp;
      // Keep focusIndex pointing at the same foe after the swap.
      if (bs.focusIndex === ai) bs.focusIndex = other.i;
      else if (bs.focusIndex === other.i) bs.focusIndex = ai;
    }
  }

  // Guardian: intercept — protect the most-wounded living ally, taking the hit.
  // (Modelled as: the guardian draws fire by body-checking; mechanically the
  // party's damage to the protected ally is reduced while the guardian lives.)
  if (tactic === "guardian") {
    const wounded = bs.foes
      .map((f, i) => ({ f, i }))
      .filter(x => x.f.hp > 0 && x.f !== actor)
      .sort((a, b) => a.f.hp / a.f.maxHp - b.f.hp / b.f.maxHp)[0];
    if (wounded) {
      // Mark the protected foe; damageCalc reduces hits on it while guardian lives.
      bs.guardedIndex = wounded.i;
    }
  }

  if (usable.length > 0 && nextRand(bs) < 0.35) {
    const sk = usable[Math.floor(nextRand(bs) * usable.length)];
    return { actorIndex: 0, kind: "skill", skillId: sk.id, targetIndex: lowest };
  }
  return { actorIndex: 0, kind: "attack", targetIndex: lowest };
}

export function groupFor(chapter: number, tier = 0): string[] {
  const g = GROUPS[`ch${chapter}_trash`] ?? GROUPS.ch1_fields;
  // pick 1-2 enemies
  const n = tier === 0 ? 1 : 2;
  const out: string[] = [];
  for (let i = 0; i < n; i++) out.push(g[(chapter + i) % g.length]);
  return out;
}