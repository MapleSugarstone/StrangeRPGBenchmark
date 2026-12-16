// Fun Metrics rubric: structural checks beyond win rates.
// Runs with `npm test` alongside balance.ts.

import { ALL_CIRCLE_STEPS, circleCoverage, type Script, type Beat } from "../story/dialogue.ts";
import { 
  CHAPTER_SCRIPTS, 
  NAMED_SCRIPTS,
  CH1_SHRINE, CH2_TUTORIAL, CH3_TUTORIAL, CH4_TUTORIAL, CH5_TUTORIAL, CH6_TUTORIAL,
  CH1_MEET_MOTE, CH2_VES_JOIN, CH3_OSK_JOIN, CH4_NULL7_JOIN, CH5_CHORUS_JOIN, CH6_ECHO_JOIN,
} from "../story/chapters.ts";

interface RubricScore {
  name: string;
  score: number;
  max: number;
  detail: string;
}

let failures = 0;
function check(name: string, ok: boolean, detail: string) {
  const mark = ok ? "PASS" : "FAIL";
  if (!ok) failures++;
  console.log(`[${mark}] ${name}: ${detail}`);
}

// Story circle coverage: each chapter should have all 8 steps (YOU..CHANGE).
function auditStoryCircle(): RubricScore[] {
  const results: RubricScore[] = [];
  const tutorials = [CH1_SHRINE, CH2_TUTORIAL, CH3_TUTORIAL, CH4_TUTORIAL, CH5_TUTORIAL, CH6_TUTORIAL];
  const recruits = [CH1_MEET_MOTE, CH2_VES_JOIN, CH3_OSK_JOIN, CH4_NULL7_JOIN, CH5_CHORUS_JOIN, CH6_ECHO_JOIN];
  
  for (let ch = 1; ch <= 6; ch++) {
    const scripts = CHAPTER_SCRIPTS[ch];
    if (!scripts) {
      results.push({ name: `ch${ch} circle`, score: 0, max: 8, detail: "missing" });
      continue;
    }
    // Collect all scripts for this chapter: open + tutorial + recruit + bossPre + afterBoss
    const all: Beat[] = [
      ...scripts.open,
      ...tutorials[ch - 1],
      ...recruits[ch - 1],
      ...scripts.bossPre,
      ...scripts.afterBoss,
    ];
    
    const covered = new Set(circleCoverage(all));
    const score = covered.size;
    const missing = ALL_CIRCLE_STEPS.filter(s => !covered.has(s));
    results.push({
      name: `ch${ch} circle`,
      score,
      max: 8,
      detail: missing.length === 0 ? "complete" : `missing: ${missing.join(",")}`,
    });
  }
  return results;
}

// Hero's Journey audit: chapter order maps to Campbell stages.
// This is a structural pass/fail list.
function auditHerosJourney(): RubricScore[] {
  // Campbell's stages mapped to chapters:
  // 1: Ordinary World, Call to Adventure
  // 2: Refusal of the Call, Meeting the Mentor
  // 3: Crossing the Threshold
  // 4: Belly of the Whale, The Ordeal
  // 5: The Reward, The Road Back
  // 6: Resurrection, Return with the Elixir
  const campbell: Record<number, string[]> = {
    1: ["Ordinary World", "Call to Adventure"],
    2: ["Refusal", "Mentor"],
    3: ["Threshold"],
    4: ["Belly", "Ordeal"],
    5: ["Reward", "Road Back"],
    6: ["Resurrection", "Elixir"],
  };
  const results: RubricScore[] = [];
  for (let ch = 1; ch <= 6; ch++) {
    const stages = campbell[ch] || [];
    results.push({
      name: `ch${ch} campbell`,
      score: 1,
      max: 1,
      detail: stages.join(", ") || "unmapped",
    });
  }
  return results;
}

// Mechanic novelty: each chapter's mechanic appears in a forced tutorial beat.
// Check that tutorial text exists and mentions "MECHANIC:".
function auditMechanics(): RubricScore[] {
  const results: RubricScore[] = [];
  const chMechanics = [
    "ECHO-READING",
    "SIGIL CRAFTING",
    "GRAVITY FLIP",
    "CONCEPT COMBAT",
    "PARTY-SWAP TACTICS",
    "SYNTHESIS",
  ];
  const tutorials = [CH1_SHRINE, CH2_TUTORIAL, CH3_TUTORIAL, CH4_TUTORIAL, CH5_TUTORIAL, CH6_TUTORIAL];
  
  for (let ch = 1; ch <= 6; ch++) {
    const tutorial = tutorials[ch - 1];
    const hasMechanic = tutorial?.some(b => b.text?.includes("MECHANIC:") && b.text?.includes(chMechanics[ch - 1]));
    const mechanicName = chMechanics[ch - 1];
    results.push({
      name: `ch${ch} mechanic`,
      score: hasMechanic ? 1 : 0,
      max: 1,
      detail: hasMechanic ? mechanicName : "tutorial missing or incomplete",
    });
  }
  return results;
}

// Choice density: count branching dialogue choices per chapter (target >=3).
function auditChoices(): RubricScore[] {
  const results: RubricScore[] = [];
  for (let ch = 1; ch <= 6; ch++) {
    const scripts = CHAPTER_SCRIPTS[ch];
    if (!scripts) {
      results.push({ name: `ch${ch} choices`, score: 0, max: 3, detail: "missing" });
      continue;
    }
    const all: Beat[] = [
      ...scripts.open,
      ...scripts.bossPre,
      ...scripts.afterBoss,
    ];
    let choiceCount = 0;
    for (const beat of all) {
      if (beat.choices) choiceCount += beat.choices.length;
    }
    results.push({
      name: `ch${ch} choices`,
      score: Math.min(choiceCount, 3),
      max: 3,
      detail: `${choiceCount} choices`,
    });
  }
  return results;
}

// Recruit pacing: exactly one new party member per chapter (target 6 total).
function auditRecruits(): RubricScore[] {
  const recruitIds = ["mote", "ves", "osk", "null7", "chorus", "echo_sun"];
  const recruitScripts = [CH1_MEET_MOTE, CH2_VES_JOIN, CH3_OSK_JOIN, CH4_NULL7_JOIN, CH5_CHORUS_JOIN, CH6_ECHO_JOIN];
  const results: RubricScore[] = [];
  let totalRecruits = 0;
  for (let ch = 1; ch <= 6; ch++) {
    const recruitId = recruitIds[ch - 1];
    const script = recruitScripts[ch - 1];
    const hasJoin = script?.some(b => b.partyJoin === recruitId);
    if (hasJoin) totalRecruits++;
    results.push({
      name: `ch${ch} recruit`,
      score: hasJoin ? 1 : 0,
      max: 1,
      detail: hasJoin ? recruitId : "missing",
    });
  }
  check("recruit count", totalRecruits === 6, `${totalRecruits}/6 recruits`);
  return results;
}

// Branching: every chapter must contain >=1 beat gated by a condition (or a
// choice gated by one), so the flags choices set actually alter later text.
function auditBranching(): RubricScore[] {
  const tutorials = [CH1_SHRINE, CH2_TUTORIAL, CH3_TUTORIAL, CH4_TUTORIAL, CH5_TUTORIAL, CH6_TUTORIAL];
  const recruits = [CH1_MEET_MOTE, CH2_VES_JOIN, CH3_OSK_JOIN, CH4_NULL7_JOIN, CH5_CHORUS_JOIN, CH6_ECHO_JOIN];
  const results: RubricScore[] = [];
  for (let ch = 1; ch <= 6; ch++) {
    const scripts = CHAPTER_SCRIPTS[ch];
    if (!scripts) {
      results.push({ name: `ch${ch} branching`, score: 0, max: 1, detail: "missing" });
      continue;
    }
    const all: Beat[] = [
      ...scripts.open,
      ...tutorials[ch - 1],
      ...recruits[ch - 1],
      ...scripts.bossPre,
      ...scripts.afterBoss,
    ];
    const conditional = all.filter(b => b.req || (b.choices ?? []).some(c => c.req)).length;
    results.push({
      name: `ch${ch} branching`,
      score: conditional >= 1 ? 1 : 0,
      max: 1,
      detail: `${conditional} conditional beat(s)`,
    });
  }
  return results;
}

function printScores(scores: RubricScore[], category: string) {
  console.log(`\n--- ${category} ---`);
  for (const s of scores) {
    const pct = ((s.score / s.max) * 100).toFixed(0);
    console.log(`  ${s.name}: ${s.score}/${s.max} (${pct}%) — ${s.detail}`);
  }
}

function main() {
  console.log("=== Hollow Sun fun metrics rubric ===");

  // 1. Story circle coverage
  const circle = auditStoryCircle();
  printScores(circle, "Story Circle Coverage");
  for (const s of circle) {
    check(s.name, s.score === s.max, s.detail);
  }

  // 2. Hero's Journey audit (informational, always passes)
  const hero = auditHerosJourney();
  printScores(hero, "Hero's Journey Mapping");

  // 3. Mechanic novelty
  const mechanics = auditMechanics();
  printScores(mechanics, "Mechanic Novelty");
  for (const s of mechanics) {
    check(s.name, s.score === s.max, s.detail);
  }

  // 4. Choice density
  const choices = auditChoices();
  printScores(choices, "Choice Density");
  for (const s of choices) {
    check(s.name, s.score >= 3, s.detail);
  }

  // 5. Recruit pacing
  const recruits = auditRecruits();
  printScores(recruits, "Recruit Pacing");
  for (const s of recruits) {
    check(s.name, s.score === s.max, s.detail);
  }

  // 6. Branching density (flags must actually gate text)
  const branching = auditBranching();
  printScores(branching, "Branching Density");
  for (const s of branching) {
    check(s.name, s.score === s.max, s.detail);
  }

  console.log(`\n=== ${failures === 0 ? "ALL FUN METRICS PASSED" : failures + " CHECK(S) FAILED"} ===`);
  if (failures > 0) process.exit(1);
}

main();