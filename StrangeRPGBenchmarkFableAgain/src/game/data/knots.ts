/** A knot on the party's line. Each one changes a rule of every fight while it is tied. */
export interface KnotDef {
  id: string;
  name: string;
  /** The rule, in plain words. */
  desc: string;
  /** Who tied it. */
  by: string;
  /** Dram rates every knot she sees, out of ten. */
  rate: number;
}

const K = (id: string, name: string, by: string, rate: number, desc: string): KnotDef => ({ id, name, by, rate, desc });

export const KNOTS: Record<string, KnotDef> = {
  reef: K('reef', 'Reef Knot', 'Gram', 7, 'Brace also heals 6% of health.'),
  fist: K('fist', "Monkey's Fist", 'Dreg', 6, 'Heavy hits land a fifth harder. Your Brace stops a third, not half.'),
  anchor: K('anchor', 'Anchor Bend', 'Killick', 9, 'A hit aimed at your lightest lands on your heaviest, a fifth harder. The weight it brings does not move.'),
  sheep: K('sheep', 'Sheepshank', 'Dram', 8, 'A rope carries the whole hit to its other end. Yours and theirs.'),
  catspaw: K('catspaw', "Cat's Paw", 'Ounce', 3, 'A member at 3 weight or less acts sooner. At 12 or more, later.'),
  trapper: K('trapper', "Trapper's Hitch", 'the trapper', 6, 'Each fight starts with the two lightest enemies roped together.'),
  roundturn: K('roundturn', 'Round Turn', 'Hundredweight', 5, 'A pinned unit loses two turns. Yours and theirs. Not bosses.'),
  bitter: K('bitter', 'Bitter End', 'nobody', 4, 'A member who knocks out an enemy acts again much sooner.'),
  bowline: K('bowline', 'Bowline', "Loft's aunt", 9, 'Three times a fight, it stops an enemy bringing a member below 2 weight.'),
  cowhitch: K('cowhitch', 'Cow Hitch', 'a farmer', 5, 'The party recovers more health after each fight.'),
  slip: K('slip', 'Slip Knot', 'Grain', 7, 'Once a fight, a member who would go down drops all weight and stays up.'),
  kite: K('kite', 'Kite Hitch', 'Loft', 8, 'An enemy at 0 weight drifts off a turn sooner, and leaves its grains.'),
  tally: K('tally', 'Tally Knot', 'a clerk', 6, 'Every fourth action your side takes is quick.'),
  debtor: K('debtor', "Debtor's Hitch", 'a debtor', 7, 'Every debt falls due a turn sooner and hurts more unpaid. Both sides.'),
  granny: K('granny', 'Granny Knot', 'Gram', 1, 'Healing heals a quarter more.'),
  looseend: K('looseend', 'Loose End', 'nobody', 2, 'Tare acts sooner. Everyone else acts a little later.'),
  stopper: K('stopper', 'Stopper Knot', 'Poise', 10, 'The first move an enemy winds up each fight lands a turn late.'),
  splice: K('splice', 'Short Splice', 'Tare', 6, "Tare's moves carry 2 more weight. Tare acts a little later."),
  zeppelin: K('zeppelin', 'Zeppelin Bend', 'Nought', 8, 'A member who holds no weight takes a third less from every hit.'),
  fisherman: K('fisherman', "Double Fisherman's", 'Sixteen', 9, 'Two weights within 1 of each other count as par. Both sides.'),
  thief: K('thief', 'Thief Knot', 'nobody', 5, 'A unit over its capacity takes a quarter more from hits. Both sides.'),
  butterfly: K('butterfly', 'Alpine Butterfly', 'the plumb', 7, 'Using an item takes half the time.'),
};

/** How many knots the line holds: two at first, three from chapter 3, four from chapter 5, five on the far side. */
export function knotSlots(ch: number): number {
  return ch >= 7 ? 5 : ch >= 5 ? 4 : ch >= 3 ? 3 : 2;
}
