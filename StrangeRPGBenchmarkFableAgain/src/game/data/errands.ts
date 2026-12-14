/** A side errand. The menu lists it once its start condition holds, and marks it done when its done condition holds. */
export interface Errand {
  id: string;
  ch: number;
  name: string;
  start: string;
  done: string;
  /** What is known so far. */
  text: string;
  /** What came of it. */
  after: string;
}

const E = (id: string, ch: number, name: string, start: string, done: string, text: string, after: string): Errand => ({ id, ch, name, start, done, text, after });

export const ERRANDS: Errand[] = [
  E('dreg', 1, "Dreg's two-stone", 'dreg_ask', 'knot.fist',
    "Dreg's shop weight went down the well with the bucket rope. He says things roll east in the Sounding.",
    "Returned. Dreg tied a monkey's fist on the line."),
  E('twelve', 1, 'The twelfth house', 'old12', 'knot.anchor',
    'The old man says a twelfth house stood past the west post. Four rings are still in the grass. Killick has sat within sight of them for forty years.',
    'They paid, and then they cut their own ropes. Killick tied an anchor bend.'),
  E('splice', 2, 'The Locker bet', 'bet_ask', 'bet_done',
    'A bet on the notice board in Knot says nobody walks out to line nine. Nine is in the Fray, past a line that takes empty hands only.',
    "Dram's knot held. The rope went, a hand past it. Splice paid the forty."),
  E('trap', 2, "The trapper's net", 'trap_seen', 'trap_done',
    "A net in the Fray had a snow cat in it. The net is a trapper's living. He stands by the east nets in Knot.",
    'Settled with the trapper.'),
  E('kite', 3, "The aunt's storm kite", 'kite_ask', 'knot.bowline',
    "Loft's aunt lost her storm kite in the Gyre. It is red, and it bites.",
    'Brought back. She tied a bowline.'),
  E('cow', 3, 'One cow', 'cow_ask', 'knot.cowhitch',
    'A farmer in Flotsam has a cow out in the Gyre on a long line. He has nothing to pull with.',
    'The cow walked home along her own line. The farmer tied a cow hitch.'),
  E('window', 4, 'Window nine', 'queue_1', 'complaint',
    'Complaints go to window nine. The clerks say there is no window nine. Three of them are queueing at it.',
    'A blank complaint, stamped. Sums under complaint are not collected.'),
  E('tally', 4, 'The miscount', 'tally_ask', 'knot.tally',
    'A clerk in the hall is one word over for the day and cannot ask for help. Three aisle slates in the Stacks need adding up.',
    'Balanced. The clerk tied a tally knot.'),
  E('debtor', 4, 'Volume nine', 'debtor_ask', 'knot.debtor',
    'A man in the deep Stacks cannot read the last line of his own page. He wants it read out to him.',
    "Paid in full, eleven years ago. He is staying where he is. He tied a debtor's hitch."),
  E('poise', 5, 'Calibration', 'cal_ask', 'knot.stopper',
    'Three reference weights are off their marks in the garden on the skin of the Lender. Each mark wants its own weight, all three at once.',
    'Calibrated. Poise tied a stopper knot.'),
  E('fathom', 2, 'Four shafts', 'snd_ask', 'snd_knot>=3&snd_gyre>=3&snd_stacks>=3&snd_works>=3',
    "Killick's plumb goes down more than one well. Knot has a slack well. So has the Gyre, the Stacks, and the works. Each has three marks.",
    'All four sounded to the bottom.'),
  E('deep', 7, 'The bottom of things', 'chute_ask', 'snd_chute>=3&snd_well>=3&snd_founding>=3',
    'The far side has three shafts of its own: the chute, a well under a village, and whatever is under the well.',
    'All three sounded to the bottom.'),
  E('pot', 8, 'One pot', 'pot_seen', 'pot_done',
    'A pot in the Settlement is being stirred with no ladle. It has a 3 on it.',
    'Stirred with the right ladle. Two bowls.'),
  E('bell', 8, 'One bell', 'bell_seen', 'bell_done',
    'A bell in the Settlement has no tower and no rope. A 5 is cast into the rim.',
    'Rung. Twelve doors opened.'),
  E('cow2', 8, 'One cow, again', 'cow2_seen', 'cow2_done',
    'A cow lies south of the Settlement, chewing. She looks up for nobody.',
    "She knew the farmer's hitch."),
  E('shelf', 5, 'Seven stone, one grain', 'shelf_ask', 'shelf_done',
    "A stone on a shelf in the vault is tagged with Loft's name. She says to leave it.",
    'It is in the pack, with the bread.'),
];
