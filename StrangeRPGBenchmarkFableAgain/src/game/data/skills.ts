import type { Fx, Kind, Skill, Tgt } from '../types.ts';

const dmg = (k: Kind, m: number, x: Partial<Extract<Fx, { t: 'dmg' }>> = {}): Fx => ({ t: 'dmg', k, m, ...x });
const st = (id: string, n: number, to?: 'self' | 'foes' | 'friends' | 'partner'): Fx => ({ t: 'st', id, n, to });

export const SKILLS: Record<string, Skill> = {};

function add(id: string, name: string, tg: Tgt, desc: string, fx: Fx[], x: Partial<Skill> = {}): void {
  SKILLS[id] = { id, name, tg, desc, fx, ...x };
}

// Everyone
add('strike', 'Strike', 'enemy', 'Hit one enemy with your load.', [dmg('plain', 1)]);
add('brace', 'Brace', 'self', 'Take half damage until your next turn. Enemies cannot move your weight.', []);

// Tare, carrier
add('shoulder', 'Shoulder', 'other', 'Take 3 weight from anyone onto Tare. Quick.', [{ t: 'take', n: 3 }], { sp: 0.5 });
add('unload', 'Unload', 'other', "Give 3 of Tare's weight to anyone. Quick.", [{ t: 'give', n: 3 }], { sp: 0.5 });
add('heft', 'Heft', 'enemy', 'Heavy hit. Stronger the more Tare carries.', [dmg('heavy', 1.6)], { kind: 'heavy' });
add('handoff', 'Hand Off', 'pair2', 'Move 4 weight from the first unit to the second.', [{ t: 'move', n: 4 }], { sp: 0.6 });
add('dropit', 'Drop It', 'enemy', 'Heavy hit. Then the enemy gets everything Tare carries.', [dmg('heavy', 1.4), { t: 'drop' }], { kind: 'heavy' });
add('takeall', 'Take It All', 'other', 'Take 8 weight from anyone onto Tare.', [{ t: 'take', n: 8 }], { sp: 0.8 });
add('carry', 'Carry', 'ally', "Until Tare's next turn, hits aimed at one ally land on Tare.", [{ t: 'cover' }], { sp: 0.5 });
add('ownweight', 'Own Weight', 'enemy', 'Heavy hit that ignores guard.', [dmg('heavy', 1.5, { pierce: true })], { kind: 'heavy' });
add('plumbline', 'Plumb Line', 'enemy', 'A straight hit that ignores guard.', [dmg('plain', 1.25, { pierce: true })]);

add('takelot', 'Take the Lot', 'allies', 'Take 4 weight from every ally onto Tare.', [{ t: 'take', n: 4, to: 'friends' }], { sp: 0.7 });
add('setdown', 'Set Down', 'enemy', 'Put everything Tare carries on one enemy. Quick.', [{ t: 'drop' }], { sp: 0.5 });
add('weighin', 'Weigh In', 'other', 'Tare picks up or sets down weight to weigh what one unit weighs. Quick.', [{ t: 'match' }], { sp: 0.5 });

// Nought, the first security
add('sixfingers', 'Six Fingers', 'other', 'Nought takes weight from anyone, up to the 6 Nought can hold. Quick.', [{ t: 'take', n: 6, fill: true }], { sp: 0.6 });
add('none', 'None', 'any', 'One unit lets go of all it carries over its own weight.', [{ t: 'shed' }], { sp: 0.7, cd: 3 });
add('nothingdoing', 'Nothing Doing', 'enemy', 'Light hit. Stops a move the enemy is winding up.', [{ t: 'unwind' }, dmg('light', 1.1)], { kind: 'light' });
add('nevermind', 'Never Mind', 'ally', "Heal one ally and clear its debt, lien, seal, and leak.", [{ t: 'heal', pct: 0.3 }, { t: 'clear' }]);
add('notyet', 'Not Yet', 'enemy', 'One enemy acts later. Quick.', [{ t: 'delay', n: 9 }], { sp: 0.6, cd: 2 });

// Sixteen, the belt. Each move is a year and what Gram said when she buckled that stone on.
add('yr1', 'One', 'ally', 'Year one: "Eat." Heal one ally.', [{ t: 'heal', pct: 0.35 }]);
add('yr9', 'Nine', 'ally', 'Year nine: "Hold still." An ally gains 2 weight and braces. Quick.', [{ t: 'wt', n: 2 }, st('braced', 1)], { sp: 0.6 });
add('yr12', 'Twelve', 'enemy', 'Year twelve: "You\'ll grow into it." One enemy gains 4 weight. Quick.', [{ t: 'wt', n: 4 }], { sp: 0.6 });
add('yr16', 'Sixteen', 'enemies', 'Year sixteen: "That\'s the last one." Heavy hit on every enemy. Slow.', [dmg('heavy', 0.9)], { kind: 'heavy', sp: 1.3 });

// Gram, rope-warden, later one of the Paid
add('soup', 'Soup', 'ally', 'Heal one ally.', [{ t: 'heal', pct: 0.35 }]);
add('scold', 'Scold', 'enemy', 'One enemy hits weaker for 3 turns. Quick.', [st('rattled', 3)], { sp: 0.6 });
add('buckle', 'Buckle', 'ally', 'One ally gains 2 weight and braces. Quick.', [{ t: 'wt', n: 2 }, st('braced', 1)], { sp: 0.6 });
add('paidup', 'Paid Up', 'ally', "Clear one ally's debt, lien, seal, and leak. Quick.", [{ t: 'clear' }], { sp: 0.5 });
add('ladle', 'Ladle', 'enemy', 'Light hit. Gram weighs nothing, so it stings.', [dmg('light', 1.35)], { kind: 'light' });
add('bigpot', 'Big Pot', 'allies', 'Heal every ally a little.', [{ t: 'heal', pct: 0.22 }]);
add('letgo', 'Let Go', 'ally', 'An ally drops all its weight and acts at once.', [{ t: 'wt', n: -99 }, { t: 'now' }], { sp: 0.6 });

// Dram, rigger
add('lash', 'Lash', 'pair', 'Rope two units. A hit on one hurts the other for half. Quick.', [{ t: 'rope' }], { sp: 0.6 });
add('cut', 'Cut', 'any', 'Cut a rope. Enemies on it take the snapback. Quick.', [{ t: 'cut', m: 0.9 }], { sp: 0.5 });
add('whip', 'Whipcrack', 'enemy', 'Light hit.', [dmg('light', 1.35)], { kind: 'light' });
add('trip', 'Tripline', 'enemy', 'One enemy and its rope partner act later.', [{ t: 'delay', n: 10 }, { t: 'delay', n: 10, to: 'partner' }], { sp: 0.7 });
add('snare', 'Snare', 'enemies', 'Rope every enemy to the next one.', [{ t: 'rope' }], { sp: 0.9 });

// Ounce, a cat
add('pounce', 'Pounce', 'enemy', 'Light hit. Stronger the more the enemy outweighs Ounce.', [dmg('light', 0.9, { per: 'diff' })], { kind: 'light' });
add('knock', 'Knock Off', 'enemy', 'Knock 2 weight off one enemy. It is gone. Quick.', [{ t: 'wt', n: -2 }], { sp: 0.5 });
add('purr', 'Purr', 'allies', 'Heal every ally a little.', [{ t: 'heal', pct: 0.13 }], { sp: 0.8 });
add('zoom', 'Zoomies', 'self', 'Ounce acts much faster for 3 turns.', [st('quick', 3)], { sp: 0.4, cd: 5 });

// Loft, kiter
add('gust', 'Gust', 'enemies', 'Every enemy loses 1 weight.', [{ t: 'wt', n: -1 }], { sp: 0.7 });
add('tailwind', 'Tailwind', 'ally', 'One ally acts sooner. Quick.', [{ t: 'delay', n: -9 }], { sp: 0.5 });
add('squall', 'Squall', 'enemies', 'Hit every enemy. Light ones are thrown about.', [dmg('plain', 0.7, { per: 'light' })]);
add('lift', 'Lift', 'enemy', 'One enemy loses 4 weight.', [{ t: 'wt', n: -4 }], { sp: 0.7 });
add('downdraft', 'Downdraft', 'enemies', 'Every enemy gains 3 weight.', [{ t: 'wt', n: 3 }]);

// Scruple, notary
add('borrow', 'Borrow', 'ally', 'An ally gains 5 weight now and owes 7 in 3 turns. Quick.', [{ t: 'debt', n: 5, owe: 7, due: 3 }], { sp: 0.5 });
add('sign', 'Countersign', 'pair2', "Move the first unit's debt onto the second. Quick.", [{ t: 'sign' }], { sp: 0.5 });
add('writ', 'Writ', 'enemy', 'Hit one enemy. For 3 turns its healing goes to your side.', [dmg('plain', 1.1), st('lien', 3)]);
add('audit', 'Audit', 'enemy', 'Hurt an enemy for each point off its usual weight, then reset it.', [{ t: 'audit', m: 0.3 }]);
add('stay', 'Stay', 'enemy', 'Stop a move an enemy is winding up, and make it wait.', [{ t: 'unwind' }, { t: 'delay', n: 6 }], { sp: 0.6 });
add('fineprint', 'Fine Print', 'enemies', 'Every enemy gains 3 weight and owes 6 in 2 turns.', [{ t: 'debt', n: 3, owe: 6, due: 2 }]);

// Poise, balance
add('even', 'Even Out', 'pair', 'Two units share their weight equally. Quick.', [{ t: 'even' }], { sp: 0.6 });
add('calibrate', 'Calibrate', 'allies', 'Heal every ally and clear debts, liens, and seals.', [{ t: 'heal', pct: 0.25 }, { t: 'clear', to: 'friends' }]);
add('zero', 'Zero', 'any', 'Reset a unit to its usual weight. Clears its rope and debt.', [{ t: 'reset' }], { sp: 0.7 });
add('tip', 'Tip the Scale', 'pair', 'The heavier of two units gives the other up to 8 weight.', [{ t: 'swap', n: 8 }]);
add('trueweight', 'True Weight', 'enemy', 'A hit that ignores guard and weight.', [dmg('plain', 1.5, { pierce: true, flat: true })]);

// Hundredweight, bailiff
add('seize', 'Seize', 'enemy', 'Take 5 weight from one enemy.', [{ t: 'take', n: 5 }], { sp: 0.7 });
add('notice', 'Serve Notice', 'self', 'Brace. Until his next turn, aimed attacks land on him.', [st('taunt', 1), st('braced', 1)], { sp: 0.5 });
add('comedown', 'Come Down', 'enemy', 'A slow, very heavy hit.', [dmg('heavy', 2)], { kind: 'heavy', sp: 1.4 });
add('schedule', 'The Schedule', 'enemies', 'Every enemy acts later.', [{ t: 'delay', n: 7 }]);

// Killick, anchorite
add('stand', 'Stand', 'allies', 'Every ally braces. Quick.', [st('braced', 1)], { sp: 0.6 });
add('holdfast', 'Hold Fast', 'enemies', 'Heavy hit on every enemy. Slow.', [dmg('heavy', 1)], { kind: 'heavy', sp: 1.3 });

// Enemy moves
const e = (id: string, name: string, tg: Tgt, fx: Fx[], x: Partial<Skill> = {}): void => add(id, name, tg, '', fx, x);

e('e_flit', 'Flit', 'enemy', [dmg('light', 0.9)], { kind: 'light' });
e('e_slam', 'Slam', 'enemy', [dmg('heavy', 1.2)], { kind: 'heavy' });
e('e_digin', 'Dig In', 'self', [{ t: 'wt', n: 2 }, st('braced', 1)]);
e('e_crust', 'Lime Crust', 'enemy', [dmg('plain', 0.6), { t: 'wt', n: 2 }]);
e('e_drip', 'Drip', 'enemy', [dmg('plain', 0.9)]);
e('e_ping', 'Ping', 'enemy', [dmg('light', 1)], { kind: 'light' });
e('e_sound', 'Sound', 'enemy', [st('marked', 3)], { sp: 0.6 });
e('e_reel', 'Reel In', 'self', [{ t: 'wt', n: 3 }], { say: 'Depth: 212.', sp: 0.6 });
e('e_drop', 'Drop', 'enemy', [dmg('heavy', 1.5)], { kind: 'heavy', wind: true, say: 'Depth: 0.', aim: 'rand' });
e('e_swing', 'Swing', 'enemies', [dmg('heavy', 0.5)], { kind: 'heavy', say: 'Depth: 40.' });

e('e_gnaw', 'Gnaw', 'enemy', [dmg('light', 1), { t: 'cut', m: 0 }], { kind: 'light' });
e('e_webline', 'Web Line', 'enemy', [{ t: 'rope' }], { aim: 'norope', sp: 0.6 });
e('e_bite', 'Bite', 'enemy', [dmg('plain', 1.1)]);
e('e_peck', 'Peck', 'enemy', [dmg('light', 0.9)], { kind: 'light' });
e('e_snatch', 'Snatch', 'enemy', [{ t: 'take', n: 2 }], { aim: 'weighty', sp: 0.7 });
e('e_track', 'Track', 'enemy', [st('marked', 3)], { sp: 0.6 });
e('e_cwdrop', 'Counter Drop', 'enemy', [dmg('heavy', 1.4)], { kind: 'heavy' });
e('e_settle', 'Settle', 'self', [{ t: 'wt', n: 3 }], { sp: 0.7 });
e('e_notice', 'Serve Notice', 'enemy', [st('lien', 3), dmg('plain', 0.6)], { say: 'By the Fourth Schedule of Recovery!!' });
e('e_seize', 'Seize', 'enemy', [{ t: 'take', n: 3 }], { aim: 'weighty', say: 'Seized!!', sp: 0.7 });
e('e_comedown', 'Come Down', 'enemy', [dmg('heavy', 1.3)], { kind: 'heavy', wind: true, say: 'This office DESCENDS!!' });
e('e_mace', 'Lead Mace', 'enemy', [dmg('heavy', 0.6)], { kind: 'heavy' });
e('e_rattle', 'Rattle', 'enemies', [dmg('plain', 0.6)]);
e('e_attach', 'Attach', 'enemy', [{ t: 'rope' }], { aim: 'tare', sp: 0.6, say: 'The item is ATTACHED!!' });

e('e_sting', 'Sting', 'enemy', [dmg('light', 0.9), st('leak', 3)], { kind: 'light' });
e('e_doors', 'Slam Doors', 'enemy', [dmg('heavy', 1.3)], { kind: 'heavy' });
e('e_swallow', 'Swallow', 'enemy', [st('seal', 2), dmg('plain', 0.5)]);
e('e_hook', 'Hook', 'enemy', [{ t: 'take', n: 3 }], { aim: 'weighty', sp: 0.7 });
e('e_cutballast', 'Cut Ballast', 'enemy', [dmg('plain', 0.6), { t: 'wt', n: -2 }], { aim: 'weighty' });
e('e_stab', 'Stab', 'enemy', [dmg('light', 1)], { kind: 'light' });
e('e_scrape', 'Scrape', 'enemies', [{ t: 'take', n: 1 }, dmg('plain', 0.4)]);
e('e_ram', 'Ram', 'enemy', [dmg('heavy', 1.2)], { kind: 'heavy' });
e('e_updraft', 'Updraft', 'all', [{ t: 'wt', n: -1, to: 'others' }], { sp: 0.7 });
e('e_raylash', 'Tail Lash', 'enemy', [dmg('light', 1)], { kind: 'light' });
e('e_graze', 'Graze', 'self', [{ t: 'heal', pct: 0.03 }]);
e('e_kick', 'Kick', 'enemy', [dmg('heavy', 1.5)], { kind: 'heavy' });
e('e_rake', 'Rake', 'enemies', [{ t: 'take', n: 3 }, dmg('plain', 0.45)]);
e('e_dump', 'Dump', 'enemies', [dmg('heavy', 0.7), { t: 'wt', n: -12, to: 'self' }], { kind: 'heavy', wind: true });
e('e_grab', 'Grab', 'enemy', [dmg('plain', 1.2)]);
e('e_skim', 'Skim', 'enemies', [dmg('plain', 1.6)]);
e('e_belt', 'Rake the Belt', 'enemy', [{ t: 'take', n: 99 }], { aim: 'tare', cd: 999, sp: 0.6, say: 'Sixteen stones. Scraped.' });
e('e_snag', 'Snag', 'enemy', [dmg('plain', 0.8), { t: 'delay', n: 6 }]);
e('e_hookon', 'Hook On', 'enemy', [{ t: 'rope' }], { aim: 'norope', sp: 0.6 });

e('e_serve', 'Serve', 'enemy', [{ t: 'debt', n: 4, owe: 6, due: 2 }], { aim: 'nodebt', sp: 0.7 });
e('e_papercut', 'Paper Cut', 'enemy', [dmg('light', 0.85)], { kind: 'light' });
e('e_stamp', 'Stamp', 'enemy', [dmg('plain', 1.1)]);
e('e_itemize', 'Itemize', 'enemy', [st('lien', 3), dmg('plain', 0.5)]);
e('e_blot', 'Blot', 'enemy', [{ t: 'wt', n: 3 }, st('rattled', 2)], { sp: 0.8 });
e('e_splash', 'Splash', 'enemies', [dmg('plain', 0.7)]);
e('e_compound', 'Compound', 'all', [{ t: 'interest', n: 2 }], { sp: 0.6, say: 'Compounding.' });
e('e_carry', 'Carry the One', 'enemy', [dmg('heavy', 1.4)], { kind: 'heavy' });
e('e_collect', 'Collect', 'enemy', [{ t: 'take', n: 4 }, dmg('plain', 0.5)], { aim: 'weighty' });
e('e_truncheon', 'Truncheon', 'enemy', [dmg('heavy', 1.3)], { kind: 'heavy' });
e('e_seal', 'Seal', 'enemy', [st('seal', 2)], { sp: 0.7 });
e('e_press', 'Press', 'enemy', [dmg('heavy', 1.1)], { kind: 'heavy' });
e('e_loanall', 'General Loan', 'enemies', [{ t: 'debt', n: 4, owe: 6, due: 9 }], { say: 'Advance. All parties.' });
e('e_foreclose', 'Foreclose', 'all', [{ t: 'foreclose', m: 0.48 }], { wind: true, say: 'Accounts due.' });
e('e_interest', 'Interest', 'enemies', [{ t: 'interest', n: 2 }, dmg('plain', 0.6)]);
e('e_bigstamp', 'Great Stamp', 'enemy', [dmg('plain', 1.6)]);
e('e_advance', 'Advance', 'ally', [{ t: 'heal', pct: 0.05 }], { aim: 'boss' });
e('e_drawer', 'Drawer', 'enemy', [dmg('plain', 0.9)]);

e('e_spinup', 'Spin Up', 'self', [{ t: 'wt', n: 4 }], { sp: 0.6 });
e('e_fling', 'Fling', 'enemy', [dmg('heavy', 1.4)], { kind: 'heavy' });
e('e_loom', 'Loom', 'enemy', [dmg('plain', 0.8)]);
e('e_comedue', 'Come Due', 'enemies', [dmg('heavy', 1.5), { t: 'dmgpct', pct: 1, to: 'self' }], { kind: 'heavy' });
e('e_momentum', 'Momentum', 'self', [st('quick', 3)], { sp: 0.5 });
e('e_grind', 'Grind', 'enemy', [dmg('heavy', 1.2)], { kind: 'heavy' });
e('e_match', 'Match', 'enemy', [dmg('plain', 1.2)]);
e('e_sling', 'Sling', 'enemy', [dmg('light', 1.2)], { kind: 'light' });
e('e_reassess', 'Reassess', 'enemy', [{ t: 'take', n: 4 }], { aim: 'heavy', sp: 0.7 });
e('e_rule', 'Rule', 'enemy', [dmg('plain', 1.2)]);
e('e_call', 'Call', 'enemies', [{ t: 'take', n: 2 }], { say: 'Entry: all holders, two each.' });
e('e_balance', 'Balance', 'enemies', [dmg('heavy', 0.75)], { kind: 'heavy', wind: true, say: 'Balance: due.' });
e('e_entry', 'Entry', 'enemy', [dmg('plain', 1.3), st('rattled', 2)], { say: 'Item: one blow. Delivered.' });
e('e_file', 'File', 'ally', [{ t: 'heal', pct: 0.025 }], { aim: 'boss' });

e('e_terms2', 'Offer Terms', 'self', [{ t: 'offer', id: 'surrender' }], { sp: 0.3 });
e('e_terms3', 'Offer Terms', 'self', [{ t: 'offer', id: 'salvage' }], { sp: 0.3 });
e('e_terms4', 'Offer Terms', 'self', [{ t: 'offer', id: 'consolidate' }], { sp: 0.3 });
e('e_terms5', 'Offer Terms', 'self', [{ t: 'offer', id: 'settlement' }], { sp: 0.3 });
e('e_terms6', 'Offer Terms', 'self', [{ t: 'offer', id: 'collection' }], { sp: 0.3 });

// Volume two
e('e_lodge', 'Lodge', 'enemy', [{ t: 'wt', n: 3 }], { sp: 0.7 });
e('e_nip', 'Nip', 'enemy', [dmg('light', 0.9)], { kind: 'light' });
e('e_thump', 'Thump', 'enemy', [dmg('heavy', 1.15)], { kind: 'heavy' });
e('e_loadall', 'Fall Due', 'enemies', [{ t: 'wt', n: 2 }]);
e('e_lean', 'Lean', 'enemy', [dmg('heavy', 1.1)], { kind: 'heavy' });
e('e_chit', 'File', 'enemy', [{ t: 'wt', n: 2 }], { aim: 'full', sp: 0.6 });
e('e_payout', 'Pay Out', 'enemy', [{ t: 'wt', n: 16 }, dmg('plain', 0.9)], { aim: 'tare', say: 'Paid: one roof. Payee: bearer.' });
e('e_payout2', 'Pay Out', 'enemy', [{ t: 'wt', n: 10 }, dmg('plain', 0.8)], { aim: 'light', say: 'Paid: forty nets. Payee: bearer.' });
e('e_received', 'Stamp', 'enemy', [dmg('plain', 1.3)], { say: 'Received.' });
e('e_close', 'Close of Business', 'enemies', [dmg('plain', 0.5, { per: 'load', flat: true })], { wind: true, ws: 1.0, say: 'Paid: in full. From: all holders.' });
e('e_terms7', 'Offer Terms', 'self', [{ t: 'offer', id: 'deposit' }], { sp: 0.3 });
e('e_weigh', 'Weigh', 'enemy', [{ t: 'match' }], { sp: 0.6 });
e('e_claim', 'Claim', 'enemy', [dmg('plain', 0.95)]);
e('e_cmatch', 'Counter', 'enemy', [dmg('plain', 1.1)], { aim: 'heavy' });
e('e_oddgrain', 'Round Up', 'enemy', [{ t: 'wt', n: 1 }, dmg('light', 0.45)], { kind: 'light' });
e('e_netseize', 'Seize', 'enemy', [{ t: 'seize', n: 4 }, dmg('plain', 0.7)], { aim: 'heavy', say: '!!', sp: 0.7 });
e('e_netmace', 'Mace', 'enemy', [dmg('heavy', 0.65)], { kind: 'heavy' });
e('e_netlevel', 'Weigh', 'enemy', [{ t: 'match', keep: true }], { sp: 0.6, say: '!!' });
e('e_netdown', 'Come Down', 'enemy', [dmg('heavy', 1.0), { t: 'own' }], { kind: 'heavy', wind: true, ws: 1.3, say: '!!' });
e('e_terms8', 'Offer Terms', 'self', [{ t: 'offer', id: 'receipt' }], { sp: 0.3 });
e('e_bind', 'Bind', 'enemy', [st('seal', 2), dmg('plain', 0.5)]);
e('e_cite', 'Cite', 'enemy', [dmg('plain', 1.1)]);
e('e_flourish', 'Flourish', 'enemies', [dmg('light', 0.55, { hits: 2 })], { kind: 'light' });
e('e_carryfwd', 'Carried Forward', 'enemies', [{ t: 'wt', n: 3 }]);
e('e_sumentry', 'Entry', 'enemy', [dmg('plain', 1.0)]);
e('e_total', 'Total', 'enemies', [dmg('plain', 0.7)], { wind: true, ws: 1.0 });
e('e_reckon16', 'Reckon', 'self', [{ t: 'setwt', n: 16 }], { sp: 0.3 });
e('e_reckon0', 'Reckon', 'self', [{ t: 'setwt', n: 0 }], { sp: 0.3 });
e('e_terms9', 'Offer Terms', 'self', [{ t: 'offer', id: 'estate' }], { sp: 0.3 });

e('e_pelt', 'Pelt', 'enemy', [dmg('plain', 1)]);
e('e_toll', 'Toll', 'enemies', [dmg('heavy', 0.9)], { kind: 'heavy' });
e('e_flurry', 'Flurry', 'enemies', [dmg('light', 0.6, { hits: 3 })], { kind: 'light' });
e('e_haul', 'Haul', 'enemy', [{ t: 'wt', n: -3 }, { t: 'delay', n: 6 }], { aim: 'weighty' });
e('e_gaff', 'Gaff', 'enemy', [dmg('heavy', 1.3)], { kind: 'heavy' });
e('e_tangle', 'Tangle', 'pair', [{ t: 'rope' }], { sp: 0.7 });
e('e_linewhip', 'Whip', 'enemy', [dmg('light', 1)], { kind: 'light' });
e('e_callhaul', 'Haul In', 'enemy', [{ t: 'take', n: 4 }, dmg('plain', 0.5)], { aim: 'weighty' });
e('e_collectitem', 'Collect', 'enemy', [{ t: 'take', n: 99 }], { aim: 'tare', say: 'Item One is called.', sp: 0.7 });
e('e_summons', 'Summons', 'enemies', [{ t: 'delay', n: 8 }, dmg('plain', 0.6)]);
e('e_finalcall', 'Final Call', 'enemies', [dmg('heavy', 0.75)], { kind: 'heavy', wind: true, say: 'Final call.' });
e('e_bighook', 'Hook', 'enemy', [dmg('heavy', 0.55)], { kind: 'heavy' });
