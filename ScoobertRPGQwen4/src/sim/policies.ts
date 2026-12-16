// AI policies for headless battle simulation.
import {
  livingFoes, livingParty, nextRand, type BattleState, type Combatant, type BattleAction, type PolicyFn,
} from "../battle/engine.ts";
import { SKILLS } from "../battle/data.ts";

// Simple: attack the lowest-HP foe; use a skill if free (MP >= 2*cost) and 50% of the time.
// Uses the battle's seeded RNG (not Math.random) so simulations are reproducible.
// Timing: sims model a competent-but-not-flawless player — "good" grade.
export const simple: PolicyFn = (bs: BattleState, actor: Combatant): BattleAction => {
  const foes = livingFoes(bs);
  if (foes.length === 0) return { actorIndex: 0, kind: "guard" };
  const lowest = foes.reduce((a, b) => (bs.foes[a].hp <= bs.foes[b].hp ? a : b));
  const usable = actor.skills.map(id => SKILLS[id]).filter(s => s && actor.mp >= s.mp * 2);
  if (usable.length > 0 && nextRand(bs) < 0.5) {
    const sk = usable[Math.floor(nextRand(bs) * usable.length)];
    const t = sk.target === "all" ? lowest : foes[Math.floor(nextRand(bs) * foes.length)];
    return { actorIndex: 0, kind: "skill", skillId: sk.id, targetIndex: t, timing: "good" };
  }
  return { actorIndex: 0, kind: "attack", targetIndex: lowest, timing: "good" };
};

// Focus: mark the biggest foe and bear down on it (+20% via the engine's
// Focus mechanic), skills when affordable.
export const focus: PolicyFn = (bs: BattleState, actor: Combatant): BattleAction => {
  const foes = livingFoes(bs);
  if (foes.length === 0) return { actorIndex: 0, kind: "guard" };
  const biggest = foes.reduce((a, b) => (bs.foes[a].hp >= bs.foes[b].hp ? a : b));
  if (bs.focusIndex === null || bs.foes[bs.focusIndex]?.hp <= 0) bs.focusIndex = biggest;
  const usable = actor.skills.map(id => SKILLS[id]).filter(s => s && actor.mp >= s.mp);
  if (usable.length > 0) {
    const sk = usable[Math.floor(nextRand(bs) * usable.length)];
    return { actorIndex: 0, kind: "skill", skillId: sk.id, targetIndex: biggest, timing: "good" };
  }
  return { actorIndex: 0, kind: "attack", targetIndex: biggest, timing: "good" };
};

// Healer-ish: use damaging skills only when MP > 50%, else basic attack lowest.
export const healer: PolicyFn = (bs: BattleState, actor: Combatant): BattleAction => {
  const foes = livingFoes(bs);
  if (foes.length === 0) return { actorIndex: 0, kind: "guard" };
  const lowest = foes.reduce((a, b) => (bs.foes[a].hp <= bs.foes[b].hp ? a : b));
  if (actor.mp > actor.maxMp * 0.5) {
    const usable = actor.skills.map(id => SKILLS[id]).filter(s => s && actor.mp >= s.mp);
    if (usable.length > 0) {
      const sk = usable[Math.floor(nextRand(bs) * usable.length)];
      return { actorIndex: 0, kind: "skill", skillId: sk.id, targetIndex: lowest, timing: "good" };
    }
  }
  // top party member hurt? use tonic occasionally
  const hurt = livingParty(bs).find(i => bs.party[i].hp < bs.party[i].maxHp * 0.4);
  if (hurt !== undefined && (bs.items["tonic"] ?? 0) > 0 && nextRand(bs) < 0.5) {
    return { actorIndex: 0, kind: "item", itemId: "tonic", targetIndex: hurt };
  }
  return { actorIndex: 0, kind: "attack", targetIndex: lowest, timing: "good" };
};

export const POLICIES = { simple, focus, healer };
export type PolicyName = keyof typeof POLICIES;