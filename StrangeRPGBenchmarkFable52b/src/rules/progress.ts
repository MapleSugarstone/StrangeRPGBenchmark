// Levels, and what the story has handed the Stone by the time each fight starts.
import { legendFor, MAX_LV } from './tuning';
import { FIGHTS } from './fights';

export function levelFor(legend: number): { lv: number; into: number; need: number } {
  let lv = 1;
  let left = legend;
  while (lv < MAX_LV && left >= legendFor(lv)) { left -= legendFor(lv); lv++; }
  return { lv, into: left, need: legendFor(lv) };
}

export interface StoryState {
  keeper: boolean; us: boolean; count: boolean; again: boolean; quicken: boolean;
  carvings: string[]; passives: string[]; names: string[]; loot: string[]; slots: number;
  /** True when the Keepers can rest the Stone to full between fights. */
  camp: boolean;
}

export interface Choices { council: 'grandmother' | 'mark'; carve2: 'spiral' | 'row' }

/** The story state on entering a fight, in the order the story gives things. */
export function storyAt(fightId: string, c: Choices): StoryState {
  const i = FIGHTS.findIndex((f) => f.id === fightId);
  const after = (id: string): boolean => i > FIGHTS.findIndex((f) => f.id === id);
  const at = (id: string): boolean => i >= FIGHTS.findIndex((f) => f.id === id);
  const s: StoryState = { keeper: false, us: false, count: false, again: false, quicken: at('guards'), carvings: [], passives: [], names: [], loot: [], slots: 3, camp: false };
  if (after('flakers')) { s.keeper = true; s.camp = true; s.carvings.push('ring', 'cup'); s.names.push('warm'); }
  if (after('flood')) { s.loot.push('milk'); s.us = true; s.carvings.push(c.carve2); s.names.push(c.council); }
  if (after('topplers')) s.loot.push('bands');
  if (at('brace')) { s.carvings.push('law'); s.passives.push('oath'); }
  if (after('brace')) { s.loot.push('pin'); s.carvings.push('steps'); s.slots = 4; }
  if (after('walkers')) s.again = true;
  if (after('frost2')) s.loot.push('antenna');
  if (after('foundation')) { s.keeper = false; s.camp = false; s.loot.push('collar'); s.names.push('refuser'); }
  if (at('rust')) { s.carvings.push('tag'); s.names.push('erratic'); }
  if (after('rust')) { s.count = true; s.carvings.push('thorn'); s.passives.push('own'); s.names.push('marker', 'quick'); s.slots = 5; }
  if (at('carrier')) { s.keeper = true; }
  return s;
}
