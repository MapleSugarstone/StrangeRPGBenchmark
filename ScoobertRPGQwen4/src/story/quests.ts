// Side Quests: optional chains with build-affecting rewards. Quest state lives
// entirely in GameState.flags (no new save fields): `quest_<id>_started`,
// `quest_<id>_done`, and one `qfrag_<id>_<map>_<x>_<y>` flag per collectible.
// See [[Side Quests]].

export interface QuestDef {
  id: string;
  name: string;
  objective: string;   // one-line objective shown in the log while active
  total: number;       // how many fragments complete it
}

export const QUESTS: QuestDef[] = [
  {
    id: "broadcast",
    name: "The Lost Broadcast",
    objective: "Recover Vesper's signal fragments.",
    total: 3,
  },
];

// Fragment count per quest (kept here so the overworld can check completion).
export const FRAGMENT_TOTALS: Record<string, number> = Object.fromEntries(
  QUESTS.map(q => [q.id, q.total]),
);

// Count how many fragments of a quest have been collected (from state flags).
export function fragmentsFound(flags: Record<string, boolean>, quest: string): number {
  const prefix = `qfrag_${quest}_`;
  let n = 0;
  for (const key of Object.keys(flags)) if (key.startsWith(prefix)) n++;
  return n;
}

// Quest status for the log tab: "done" | "active" | "locked".
export function questStatus(flags: Record<string, boolean>, q: QuestDef): "done" | "active" | "locked" {
  if (flags[`quest_${q.id}_done`]) return "done";
  if (flags[`quest_${q.id}_started`]) return "active";
  return "locked";
}