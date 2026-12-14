import type { Fx } from '../types.ts';

/** Terms a boss offers once, partway through its fight. The fight waits while the party signs or refuses. */
export interface OfferDef {
  id: string;
  title: string;
  /** What the boss says, in its own voice. */
  lines: string[];
  /** What each answer does, in plain words. */
  yes: Fx[];
  no: Fx[];
  yesLabel: string;
  noLabel: string;
  yesNote: string;
  noNote: string;
  sayYes?: string;
  sayNo?: string;
  /** Who says the answer lines, when it is not the boss itself. */
  voice?: string;
}

export const OFFERS: Record<string, OfferDef> = {
  // Chapter 2. Giving up weight buys two quiet turns from a boss who hits harder the more he holds.
  surrender: {
    id: 'surrender', title: 'TERMS OF SURRENDER',
    lines: ['Surrender the belt and this office STAYS ITS HAND!!', 'By the Second Schedule of Mercy!!'],
    yesLabel: 'Hand it over', noLabel: 'Keep it',
    yesNote: 'He takes 6 weight from each of you. He waits out two turns.',
    noNote: 'Nothing changes hands. He acts sooner for two turns.',
    yes: [{ t: 'take', n: 6, to: 'foes' }, { t: 'delay', n: 76, to: 'self' }],
    no: [{ t: 'st', id: 'quick', n: 2, to: 'self' }],
    sayYes: 'Received!! In good order!!', sayNo: 'Then this office PROCEEDS!!',
  },
  // Chapter 3. Ballast buys a pause, and brings the Dredge nearer to the load it dumps at 34.
  salvage: {
    id: 'salvage', title: 'SALVAGE',
    lines: ['Ballast for passage.', 'Six stone a head. The hooks stand down.'],
    yesLabel: 'Pay in ballast', noLabel: 'Keep it',
    yesNote: 'It takes 6 weight from each of you. The Dredge and its hooks wait out two turns.',
    noNote: 'Nothing changes hands. The Dredge acts sooner for two turns.',
    yes: [{ t: 'take', n: 6, to: 'foes' }, { t: 'delay', n: 80, to: 'friends' }],
    no: [{ t: 'st', id: 'quick', n: 2, to: 'self' }],
    sayYes: 'Weighed. Stand down.', sayNo: 'Rake.',
  },
  // Chapter 4. One big debt is easy to clear with the right tool and deadly without one.
  consolidate: {
    id: 'consolidate', title: 'CONSOLIDATION',
    lines: ['All debts. One name.', 'Longer term. Small fee.'],
    yesLabel: 'Sign', noLabel: 'Refuse',
    yesNote: 'Every debt moves to your heaviest member, grows by 3, and is due in 6 turns.',
    noNote: 'Every debt grows by 2 and stays where it is.',
    yes: [{ t: 'merge', add: 3, due: 6 }],
    no: [{ t: 'interest', n: 2 }],
    sayYes: 'Entered.', sayNo: 'Rate adjusted.',
  },
  // Chapter 5. He can hold 86. Signing feeds him toward that at the price of the party's own weight.
  settlement: {
    id: 'settlement', title: 'SETTLEMENT',
    lines: ['Item: settlement, offered once.', 'Entry: each holder, six. No further calls.'],
    yesLabel: 'Settle', noLabel: 'Decline',
    yesNote: 'He takes 6 weight from each of you now. He does not use Call again.',
    noNote: 'He goes on calling 2 from each of you.',
    yes: [{ t: 'take', n: 6, to: 'foes' }, { t: 'flag', id: 'nocall', n: 1 }],
    no: [],
    sayYes: 'Entry: settled.', sayNo: 'Entry: declined. Carried forward.',
  },
  // Chapter 7. A deposit empties the party, which is relief under Burden and costs Tare the load Heft needs.
  // A party that carries enough overfills the window by depositing.
  deposit: {
    id: 'deposit', title: 'DEPOSIT',
    lines: ['Paid: nothing yet. From: bearer. Payee: this window.', 'Deposit what you hold. The window holds it.'],
    yesLabel: 'Deposit', noLabel: 'Hold it',
    yesNote: 'It takes all the weight each of you carries. It heals a tenth of its health.',
    noNote: 'Nothing changes hands. It acts sooner for two turns.',
    yes: [{ t: 'take', n: 99, to: 'foes' }, { t: 'heal', pct: 0.1, to: 'self' }],
    no: [{ t: 'st', id: 'quick', n: 2, to: 'self' }],
    sayYes: 'Received: all. Payee: the Estate.', sayNo: 'Paid: more.',
  },
  // Chapter 8. Taking back what the office seized loads the party and leaves the boss at a weight that stays put.
  receipt: {
    id: 'receipt', title: 'RECEIPT',
    lines: ['!!', '!!'],
    yesLabel: 'Take it back', noLabel: 'Leave it',
    yesNote: 'It gives 4 weight to each of you, loses 12 itself, and stops seizing.',
    noNote: 'It goes on seizing weight.',
    yes: [{ t: 'wt', n: 4, to: 'foes' }, { t: 'wt', n: -12, to: 'self' }, { t: 'flag', id: 'noseize', n: 1 }],
    no: [],
    sayYes: '!!', sayNo: '!!',
  },
  // Chapter 9. A part of the estate is a sixth of the Sum's health, paid for in weight on every member.
  estate: {
    id: 'estate', title: 'CLAUSE 9',
    lines: ['Clause 9. The heir may take the estate in part.', 'Clause 9, further. A part taken is a part held.'],
    yesLabel: 'Take a part', noLabel: 'Take none',
    yesNote: 'The Sum loses a sixth of its health. Each of you gains 6 weight.',
    noNote: 'Nothing changes.',
    yes: [{ t: 'dmgpct', pct: 0.16, to: 'self' }, { t: 'wt', n: 6, to: 'foes' }],
    no: [],
    sayYes: 'Clause 9. Taken.', sayNo: 'Clause 12. Silence is neither.', voice: 'The Underwriter',
  },
  // Chapter 6. Paying early spares the party three landings' worth of hauling and costs Tare everything at once.
  collection: {
    id: 'collection', title: 'COLLECTION',
    lines: ['Item One is called.', 'Present the item and the rest are not hauled.'],
    yesLabel: 'Step up', noLabel: 'Stay roped',
    yesNote: 'It takes all of Tare\'s weight now. It does not use Haul In or Summons again.',
    noNote: 'It goes on hauling weight from everyone.',
    yes: [{ t: 'flag', id: 'nohaul', n: 1 }, { t: 'flag', id: 'collectnow', n: 1 }],
    no: [],
    sayYes: 'Item One. Presented.', sayNo: 'Item One is called.',
  },
};
