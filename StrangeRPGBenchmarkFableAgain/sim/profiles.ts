// The three scripted players and the list of moves that make up each chapter's new mechanic.
import type { Profile } from './campaign.ts';
import { competent, expert, novice } from './policy.ts';

export const PROFILES: Profile[] = [
  { name: 'novice', policy: novice, mode: 'novice', knots: ['reef', 'catspaw', 'kite', 'zeppelin', 'splice'], party: Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8, 9].map((c) => [c, ['gram', 'dram', 'loft', 'gram2', 'scruple', 'poise']])) },
  { name: 'competent', policy: competent, mode: 'competent', knots: ['reef', 'slip', 'granny', 'anchor', 'kite', 'bowline', 'stopper', 'tally', 'sheep'], party: { 1: ['gram'], 2: ['dram', 'ounce'], 3: ['gram2', 'loft', 'dram'], 4: ['scruple', 'gram2'], 5: ['poise', 'gram2'], 6: ['hundredweight', 'gram2', 'poise'] } },
  { name: 'expert', policy: expert, mode: 'expert', knots: ['stopper', 'tally', 'kite', 'sheep', 'anchor', 'slip', 'catspaw', 'reef', 'granny'], party: { 1: ['gram'], 2: ['dram', 'ounce'], 3: ['dram', 'gram2', 'loft'], 4: ['scruple', 'gram2'], 5: ['poise', 'dram'], 6: ['poise', 'gram2'] } },
];

/** Banning a chapter's list is the lesson check: the boss should go worse without it. */
export const MECH: Record<number, { name: string; ban: string[] }> = {
  1: { name: 'weight moves', ban: ['shoulder', 'unload', 'heft', 'buckle', 'item:sandbag'] },
  2: { name: 'ropes', ban: ['lash', 'cut', 'trip', 'snare', 'item:knife'] },
  3: { name: 'float control', ban: ['gust', 'lift', 'knock', 'item:bladder', 'item:sandbag', 'lash', 'shoulder', 'unload', 'handoff'] },
  4: { name: 'debt moves', ban: ['borrow', 'sign', 'paidup', 'fineprint', 'item:receipt', 'item:iou', 'calibrate'] },
  5: { name: 'weight and rope moves', ban: ['shoulder', 'unload', 'handoff', 'takeall', 'dropit', 'even', 'tip', 'zero', 'lash', 'snare', 'borrow', 'fineprint', 'knock', 'item:sandbag', 'item:bladder'] },
  6: { name: 'weight moves', ban: ['shoulder', 'unload', 'handoff', 'takeall', 'dropit', 'even', 'tip', 'seize', 'letgo', 'item:sandbag', 'item:bladder'] },
  7: { name: 'burden moves', ban: ['shoulder', 'unload', 'handoff', 'takeall', 'takelot', 'dropit', 'setdown', 'sixfingers', 'none', 'item:sandbag', 'item:bladder'] },
  8: { name: 'par moves', ban: ['weighin', 'yr12', 'yr9', 'sixfingers', 'none', 'shoulder', 'unload', 'handoff', 'takeall', 'takelot', 'item:sandbag', 'item:bladder'] },
  9: { name: 'weighing in', ban: ['weighin'] },
};
