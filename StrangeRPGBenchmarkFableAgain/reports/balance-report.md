# TARE balance and fun report

`node sim/run.ts` wrote this report from 24 full story runs for each of three scripted players. The runs use the game's own battle rules, enemy scripts, shops, and level curve.

## Scripted players

The three players have the same stats and differ only in behavior.

- The novice hits the first enemy with its strongest direct move, heals a member who drops under 45%, and braces for most wind-ups and landings. It moves weight, cuts a rope, or uses a sandbag only when the fight forces it. It skips the optional party member.
- The competent player tries every sensible action, plays one exchange ahead, and makes small mistakes.
- The expert plays two rounds ahead and makes none.

All three tie knots as the story hands them out and answer the terms that eight bosses offer. The novice ties the first knots it gets, signs half the offers, and skips every errand. The other two choose knots from a list, do the errands, and play both answers to an offer ahead.

## Fun measures

A simulator cannot measure fun. It can measure things that a fun fight usually has. Each row has a target and the result.

| Measure | Stands for | Target | Result |
|---|---|---|---|
| Novice wins a boss on the first try | Fairness | 80% or more | 92% to 100% |
| Competent and expert win a boss | Fairness | near 100% | 100% |
| Closest call on a boss, competent | Tension | 10% to 45% | 34% to 63% |
| Damage taken on a boss, competent | Tension | 60% to 220% of party health | 36% to 89% |
| Boss length, competent | Pacing | 8 to 20 rounds | 9.1 to 19.5 |
| Extra damage the novice takes on a boss, compared with the expert | Room for skill | 15 points or more | 31 points to 389 points |
| Lead changes in a boss fight, competent | Comebacks | 1 or more | 0.0 to 1.4 |
| Regular fight wins, novice | Fairness | 95% or more | 98% to 100% |
| Regular fight length, competent | Pacing | 6 rounds or fewer | 1.5 to 5.9 |
| Damage taken in a regular fight, competent | Tension | 8% to 60% | 2% to 71% |
| Lesson checks passed | Each chapter mechanic matters | all 9 | 9 of 9 |
| Bosses a strike-only player wins | Skills matter | under 50% | 46% |
| Expert turns with a close choice between two different moves | Real decisions | 25% or more | 38% to 69% by chapter |
| Expert turns with one clearly best move | Forced play | under 40% | 13% to 28% by chapter |
| Share of turns taken by the most used action | No dominant move | under 50% | 33% to 49% by chapter |
| Share of turns that use the chapter's new mechanic | New rules get used | 10% or more | 4% to 32% by chapter |
| Companion pairs that win a boss 80% of the time | Party choice | most pairs | 50 of 52 |
| Ways to play that win a boss 80% of the time | Many strategies work | all | 72 of 72 |
| Longest boss for the slowest way, against the fastest way | Ways differ in pace | reported | 109% longer |
| Largest gap in boss length between a heavy, plain, and light Tare | Build choice is taste | under 30% | 46% |
| Fights for each new skill, member, keepsake, or piece of gear | Reward cadence | under 2 | 0.5 |

The fun index in the next table scores each fight from 0 to 100: tension 25%, length 20%, fairness 25%, variety 15%, and skill gap 15%, each measured against the targets above. The average over all fights is 93. The lowest are c7_solo1 (54), c8_tut (74), c1_tut1 (75).

## Fights in story order

Each cell lists the novice, the competent player, and the expert. Rounds are party actions divided by party size. Closest call is the lowest health any one member reached, and 0% means a member went down or drifted off. Damage taken counts all damage to the party in units of its total health. At 150% the party lost one and a half times its health and healed the difference. Closest call and damage taken come from fights that were won.

| Ch | Fight | Kind | Wins | Rounds | Closest call | Damage taken | Fun |
|---|---|---|---|---|---|---|---|
| 1 | c1_tut1 | story | 100% / 100% / 100% | 1.8 / 2.1 / 1.8 | 79% / 86% / 88% | 12% / 8% / 6% | 75 |
| 1 | c1_tut2 | story | 100% / 100% / 100% | 3.7 / 5.9 / 5.2 | 51% / 73% / 75% | 33% / 22% / 19% | 98 |
| 1 | sounding1 | area | 100% / 100% / 100% | 3.0 / 4.3 / 3.7 | 55% / 70% / 73% | 19% / 18% / 15% | 86 |
| 1 | sounding2 | area | 100% / 100% / 100% | 3.9 / 4.1 / 4.7 | 43% / 67% / 66% | 32% / 18% / 20% | 97 |
| 1 | Sounding Lead | boss | 100% / 100% / 100% | 9.6 / 9.7 / 10.3 | 18% / 63% / 46% | 98% / 43% / 60% | 86 |
| 2 | c2_tut | story | 100% / 100% / 100% | 1.9 / 1.9 / 2.0 | 70% / 83% / 82% | 18% / 9% / 11% | 83 |
| 2 | fray1 | area | 100% / 100% / 100% | 2.1 / 2.4 / 2.5 | 62% / 76% / 75% | 22% / 15% / 16% | 90 |
| 2 | fray2 | area | 100% / 100% / 100% | 2.4 / 2.7 / 2.1 | 50% / 72% / 76% | 21% / 12% / 10% | 96 |
| 2 | Hundredweight | boss | 100% / 100% / 100% | 11.1 / 9.1 / 7.6 | 22% / 42% / 51% | 78% / 36% / 28% | 92 |
| 3 | c3_tut | story | 100% / 100% / 100% | 1.9 / 2.3 / 2.2 | 62% / 68% / 75% | 16% / 14% / 12% | 89 |
| 3 | drift | area | 100% / 100% / 100% | 2.4 / 3.4 / 2.4 | 43% / 67% / 77% | 26% / 17% / 11% | 100 |
| 3 | c3_grain | story | 100% / 100% / 100% | 4.1 / 4.8 / 3.0 | 39% / 76% / 85% | 25% / 10% / 5% | 97 |
| 3 | gyre | area | 100% / 100% / 100% | 3.2 / 4.3 / 2.7 | 35% / 79% / 82% | 29% / 9% / 6% | 97 |
| 3 | The Dredge | boss | 100% / 100% / 100% | 12.3 / 19.2 / 11.0 | 15% / 34% / 55% | 108% / 83% / 40% | 100 |
| 4 | c4_tut | story | 100% / 100% / 100% | 2.7 / 3.1 / 2.5 | 56% / 72% / 78% | 20% / 10% / 8% | 96 |
| 4 | stacks1 | area | 100% / 100% / 100% | 2.6 / 2.8 / 2.3 | 56% / 81% / 86% | 17% / 7% / 5% | 91 |
| 4 | stacks2 | area | 98% / 100% / 100% | 4.4 / 5.2 / 4.4 | 33% / 71% / 76% | 33% / 17% / 12% | 100 |
| 4 | The Registrar | boss | 92% / 100% / 100% | 21.1 / 13.8 / 14.2 | 3% / 57% / 30% | 117% / 43% / 59% | 92 |
| 5 | c5_tut | story | 100% / 100% / 100% | 2.3 / 5.1 / 2.3 | 59% / 71% / 82% | 17% / 14% / 8% | 94 |
| 5 | works1 | area | 100% / 100% / 100% | 2.6 / 4.4 / 3.7 | 50% / 55% / 59% | 20% / 22% / 21% | 85 |
| 5 | works2 | area | 100% / 100% / 100% | 3.7 / 5.9 / 3.1 | 46% / 67% / 78% | 26% / 16% / 8% | 100 |
| 5 | The Auditor | boss | 92% / 100% / 100% | 23.3 / 17.7 / 13.3 | 13% / 52% / 24% | 194% / 62% / 82% | 98 |
| 6 | c6_tut | story | 100% / 100% / 100% | 1.6 / 2.8 / 2.2 | 72% / 82% / 79% | 15% / 11% / 10% | 88 |
| 6 | fall1 | area | 100% / 100% / 100% | 3.2 / 3.7 / 3.2 | 35% / 71% / 62% | 48% / 18% / 20% | 100 |
| 6 | fall2 | area | 98% / 100% / 100% | 4.2 / 4.3 / 4.1 | 27% / 58% / 54% | 63% / 30% / 30% | 100 |
| 6 | The Call | boss | 100% / 100% / 100% | 10.6 / 19.5 / 12.6 | 11% / 37% / 16% | 133% / 73% / 78% | 100 |
| 7 | c7_solo1 | story | 100% / 100% / 100% | 1.5 / 1.5 / 1.3 | 92% / 97% / 96% | 8% / 3% / 4% | 54 |
| 7 | c7_solo2 | story | 100% / 100% / 100% | 6.8 / 4.3 / 5.4 | 30% / 44% / 61% | 154% / 71% / 68% | 98 |
| 7 | verso1 | area | 100% / 100% / 100% | 6.8 / 3.3 / 3.5 | 39% / 70% / 79% | 152% / 39% / 33% | 97 |
| 7 | c7_tut | story | 100% / 100% / 100% | 5.1 / 5.2 / 4.8 | 39% / 72% / 75% | 43% / 20% / 18% | 100 |
| 7 | verso2 | area | 100% / 100% / 100% | 4.9 / 5.0 / 5.0 | 34% / 58% / 60% | 47% / 33% / 30% | 100 |
| 7 | The Teller | boss | 96% / 100% / 100% | 14.9 / 12.9 / 13.2 | 19% / 43% / 41% | 108% / 89% / 77% | 94 |
| 8 | c8_tut | story | 100% / 100% / 100% | 1.9 / 3.3 / 2.2 | 72% / 96% / 83% | 13% / 2% / 2% | 74 |
| 8 | heap1 | area | 100% / 100% / 100% | 2.7 / 4.2 / 3.6 | 51% / 71% / 76% | 29% / 20% / 15% | 99 |
| 8 | heap2 | area | 100% / 100% / 100% | 3.1 / 4.4 / 3.6 | 40% / 65% / 73% | 27% / 19% / 12% | 100 |
| 8 | Hundredweight, net | boss | 96% / 100% / 100% | 16.8 / 14.1 / 13.4 | 10% / 44% / 56% | 117% / 60% / 38% | 100 |
| 9 | c9_tut | story | 100% / 100% / 100% | 1.8 / 2.6 / 2.1 | 82% / 88% / 91% | 9% / 5% / 4% | 76 |
| 9 | c9_hall | story | 100% / 100% / 100% | 5.4 / 5.7 / 6.0 | 19% / 43% / 44% | 54% / 41% / 41% | 99 |
| 9 | founding | area | 100% / 100% / 100% | 3.2 / 4.3 / 3.7 | 40% / 60% / 69% | 28% / 21% / 17% | 95 |
| 9 | The Sum | boss | 100% / 100% / 100% | 24.7 / 14.4 / 12.8 | 6% / 47% / 54% | 436% / 70% / 48% | 99 |

## Lesson checks

Three players replay each boss 16 times from the same saved party: one who only strikes and drinks broth, the expert, and the expert with the chapter's new mechanic banned. A cell shows win rate, rounds, damage taken in the fights it won, and members lost (down or drifted off). A mechanic matters when banning it costs the expert wins, members, health, or time.

| Boss | Strike only | Expert | Expert without the mechanic | Mechanic banned | Matters |
|---|---|---|---|---|---|
| Sounding Lead | 13%, 7.4 rounds, 122% taken, 1.9 lost | 100%, 10.7 rounds, 57% taken, 0.0 lost | 100%, 14.6 rounds, 135% taken, 0.0 lost | weight moves | yes: health |
| Hundredweight | 94%, 9.8 rounds, 153% taken, 1.6 lost | 100%, 7.2 rounds, 27% taken, 0.1 lost | 81%, 8.3 rounds, 70% taken, 1.1 lost | ropes | yes: wins |
| The Dredge | 63%, 12.8 rounds, 184% taken, 2.4 lost | 100%, 11.9 rounds, 44% taken, 0.0 lost | 100%, 12.1 rounds, 95% taken, 2.0 lost | float control | yes: members |
| The Registrar | loses every fight | 100%, 15.3 rounds, 52% taken, 0.0 lost | 100%, 17.1 rounds, 78% taken, 0.1 lost | debt moves | yes: health |
| The Auditor | 13%, 10.4 rounds, 210% taken, 2.7 lost | 100%, 14.1 rounds, 82% taken, 0.0 lost | 100%, 17.1 rounds, 112% taken, 0.0 lost | weight and rope moves | yes: health |
| The Call | 88%, 8.8 rounds, 162% taken, 2.1 lost | 100%, 12.9 rounds, 80% taken, 0.1 lost | 100%, 9.6 rounds, 102% taken, 0.1 lost | weight moves | yes: health |
| The Teller | loses every fight | 100%, 13.7 rounds, 82% taken, 0.0 lost | 25%, 8.7 rounds, 134% taken, 1.6 lost | burden moves | yes: wins |
| Hundredweight, net | 50%, 22.9 rounds, 158% taken, 2.0 lost | 100%, 13.1 rounds, 41% taken, 0.0 lost | 100%, 16.8 rounds, 69% taken, 0.0 lost | par moves | yes: health |
| The Sum | 94%, 30.3 rounds, 342% taken, 1.6 lost | 100%, 12.4 rounds, 43% taken, 0.0 lost | 100%, 21.2 rounds, 61% taken, 0.0 lost | weighing in | yes: health |

## Decisions and variety

The expert scores every sensible action before it picks one. A turn has a close choice when two different moves score within 4 points of each other, which is about 1.3% of a boss's health. A turn is forced when the best move leads by 20 points or more. Entropy is the number of bits in the expert's mix of actions, and more bits means a more even mix.

| Chapter | Close choices | Forced turns | Most used actions | Entropy | New mechanic share |
|---|---|---|---|---|---|
| 1 | 38% | 21% | Strike 45%, Heft 13%, Soup 11%, Scold 9%, Shoulder 9%, Buckle 9% | 2.5 bits over 10 actions | 32% (weight moves) |
| 2 | 57% | 23% | Strike 46%, Whipcrack 8%, Heft 8%, Soup 8%, Pounce 7%, Lash 5% | 2.8 bits over 15 actions | 8% (ropes) |
| 3 | 69% | 13% | Strike 49%, Lash 7%, Whipcrack 7%, Heft 6%, Soup 5%, Tripline 3% | 3.0 bits over 28 actions | 16% (float control) |
| 4 | 60% | 14% | Strike 42%, Scold 9%, Ladle 8%, Heft 8%, Soup 5%, Borrow 4% | 3.2 bits over 26 actions | 10% (debt moves) |
| 5 | 63% | 14% | Strike 40%, Whipcrack 11%, Heft 7%, Lash 6%, Tripline 6%, Soup 4% | 3.4 bits over 27 actions | 24% (weight and rope moves) |
| 6 | 56% | 20% | Strike 33%, True Weight 10%, Let Go 7%, Heft 6%, Ladle 6%, Even Out 5% | 3.7 bits over 29 actions | 21% (weight moves) |
| 7 | 48% | 28% | Strike 39%, Heft 14%, Never Mind 8%, Take It All 6%, Soup 6%, Six Fingers 4% | 3.2 bits over 24 actions | 25% (burden moves) |
| 8 | 56% | 17% | Strike 48%, Heft 8%, Not Yet 8%, Never Mind 5%, Nine 4%, None 3% | 3.1 bits over 28 actions | 18% (par moves) |
| 9 | 47% | 21% | Strike 45%, Not Yet 9%, Heft 8%, Never Mind 6%, Nine 4%, Weigh In 4% | 3.2 bits over 29 actions | 4% (weighing in) |

## Party choice

The competent player fights each boss from chapter 3 on with every pair of companions. Every companion gets gear from the latest shop.

| Boss | Pairs that win 80% or more | Best pair | Pairs under 80% |
|---|---|---|---|
| The Dredge | 6 of 6 | Dram + Loft | none |
| The Registrar | 8 of 10 | Gram + Scruple | Dram + Ounce (75%), Ounce + Loft (50%) |
| The Auditor | 15 of 15 | Gram + Scruple | none |
| The Call | 21 of 21 | Gram + Hundredweight | none |

## Builds

Tare gets the same tier of gear in three weights, and the expert plays each boss.

| Boss | Heavy Tare | Plain Tare | Light Tare |
|---|---|---|---|
| Sounding Lead | 100%, 11.0 rounds, 47% taken | 100%, 11.1 rounds, 79% taken | 100%, 11.1 rounds, 69% taken |
| Hundredweight | 100%, 7.4 rounds, 32% taken | 100%, 8.7 rounds, 38% taken | 100%, 7.6 rounds, 32% taken |
| The Dredge | 100%, 12.6 rounds, 37% taken | 100%, 11.5 rounds, 52% taken | 100%, 10.2 rounds, 48% taken |
| The Registrar | 100%, 15.9 rounds, 57% taken | 100%, 14.5 rounds, 58% taken | 100%, 14.5 rounds, 51% taken |
| The Auditor | 100%, 14.5 rounds, 88% taken | 100%, 14.8 rounds, 93% taken | 100%, 13.2 rounds, 69% taken |
| The Call | 100%, 12.7 rounds, 74% taken | 100%, 13.5 rounds, 62% taken | 100%, 13.7 rounds, 66% taken |
| The Teller | 100%, 13.9 rounds, 90% taken | 100%, 17.2 rounds, 138% taken | 100%, 20.4 rounds, 164% taken |
| Hundredweight, net | 100%, 12.5 rounds, 41% taken | 100%, 13.0 rounds, 48% taken | 100%, 13.1 rounds, 50% taken |
| The Sum | 100%, 12.5 rounds, 44% taken | 100%, 12.5 rounds, 41% taken | 100%, 14.2 rounds, 56% taken |

## Knots

Each knot is tied alone and the competent player fights each boss the knot can reach. A cell gives the change from the same fight on a bare line: rounds, then damage taken in points of party health.

| Knot | Ch 1 | Ch 2 | Ch 3 | Ch 4 | Ch 5 | Ch 6 | Ch 7 | Ch 8 | Ch 9 |
|---|---|---|---|---|---|---|---|---|---|
| Reef Knot | +5%, +2 | +1%, -1 | -1%, -2 | +2%, +2 | -1%, +1 | +1%, +4 | -1%, -4 | +1%, 0 | +62%, -3 |
| Monkey's Fist |  | +3%, +6 | +1%, -6 | +4%, +5 | -11%, -10 | -6%, -9 | -6%, -5 | -20%, -19 | +89%, +153 |
| Anchor Bend | -10%, -16 | +1%, -2 | -3%, -14 | -5%, -1 | +0%, +0 | -2%, -16 | +2%, -30 | -18%, -18 | +3%, +4 |
| Sheepshank |  | -13%, -11 | -12%, -14 | +0%, +0 | -6%, -7 | -4%, -18 | +0%, +0 | +0%, +0 | +0%, +0 |
| Cat's Paw |  | +7%, -3 | +12%, -10 | +4%, +4 | +10%, +9 | +12%, -25 | +9%, -4 | +21%, +9 | +100%, +28 |
| Trapper's Hitch |  | +0%, +0 | -3%, -19 | -12%, +3 | +8%, 0 | -6%, -16 | +2%, -13 | -12%, -3 | +0%, +0 |
| Round Turn |  |  | +0%, +0 | +0%, +0 | +0%, +0 | +0%, +0 | +0%, +0 | +0%, +0 | +0%, +0 |
| Bitter End |  |  | +1%, +3 | +11%, +16 | 0%, -1 | +3%, -12 | +2%, -11 | -3%, -2 | +0%, +0 |
| Bowline |  |  | -10%, -17 | -6%, +1 | -9%, -7 | +1%, -4 | -1%, -4 | +0%, +0 | +0%, +0 |
| Cow Hitch |  |  | +0%, +0 | +0%, +0 | +0%, +0 | +0%, +0 | +0%, +0 | +0%, +0 | +0%, +0 |
| Slip Knot |  |  |  | -3%, +1 | -2%, 0 | -1%, -3 | -2%, -2 | +2%, +2 | +3%, +10 |
| Kite Hitch |  |  | +0%, +0 | +4%, -5 | -5%, -18 | +0%, +0 | +0%, +0 | +0%, +0 | +0%, +0 |
| Tally Knot |  |  |  | +13%, +8 | -3%, -26 | +1%, -26 | 0%, -24 | -6%, -2 | +0%, +1 |
| Debtor's Hitch |  |  |  | +6%, +6 | +0%, +0 | +0%, +0 | +0%, +0 | +0%, +0 | +0%, +0 |
| Granny Knot |  |  |  |  | +3%, -1 | +5%, -1 | +0%, -11 | +5%, +12 | -1%, -1 |
| Loose End |  |  |  |  | +1%, -7 | -3%, -5 | -12%, -21 | -15%, 0 | -13%, -4 |
| Stopper Knot |  |  |  |  | +7%, +12 | +4%, -6 | +5%, -1 | +5%, +2 | +6%, +3 |
| Short Splice |  |  |  |  | -3%, -17 | +6%, 0 | +8%, +11 | +1%, -3 | +73%, +17 |
| Zeppelin Bend |  |  |  |  |  |  | +13%, -3 | -4%, -8 | +7%, +8 |
| Double Fisherman's |  |  |  |  |  |  |  | -20%, -16 | +0%, +2 |
| Thief Knot |  |  |  |  |  |  | +6%, -3 | +1%, +3 | +0%, +0 |
| Alpine Butterfly |  |  |  |  |  |  | -2%, +0 | -2%, +5 | +0%, +0 |

## Ways to play

Eight sets of knots, each with the companions that suit it, played by the competent player with the same tier of gear.

| Boss | Brace and mend | Ropes | Heavy end | Light and quick | Debt | Finisher | Bury | Par |
|---|---|---|---|---|---|---|---|---|
| Sounding Lead | 100%, 9.6 rounds, 49% taken | 100%, 9.6 rounds, 49% taken | 100%, 10.0 rounds, 53% taken | 100%, 9.6 rounds, 49% taken | 100%, 9.6 rounds, 49% taken | 100%, 9.6 rounds, 49% taken | 100%, 10.0 rounds, 53% taken | 100%, 9.6 rounds, 49% taken |
| Hundredweight | 100%, 9.5 rounds, 43% taken | 100%, 8.2 rounds, 33% taken | 100%, 8.8 rounds, 39% taken | 100%, 9.6 rounds, 35% taken | 100%, 9.4 rounds, 44% taken | 100%, 10.1 rounds, 41% taken | 100%, 8.8 rounds, 39% taken | 100%, 10.1 rounds, 41% taken |
| The Dredge | 100%, 11.9 rounds, 22% taken | 100%, 12.0 rounds, 65% taken | 100%, 12.2 rounds, 21% taken | 100%, 15.7 rounds, 108% taken | 100%, 12.8 rounds, 47% taken | 90%, 13.6 rounds, 65% taken | 100%, 12.0 rounds, 65% taken | 100%, 13.3 rounds, 75% taken |
| The Registrar | 100%, 14.5 rounds, 48% taken | 90%, 20.4 rounds, 132% taken | 100%, 20.7 rounds, 50% taken | 80%, 24.6 rounds, 126% taken | 100%, 14.4 rounds, 39% taken | 90%, 21.7 rounds, 98% taken | 100%, 22.4 rounds, 125% taken | 100%, 23.0 rounds, 113% taken |
| The Auditor | 100%, 14.3 rounds, 55% taken | 100%, 12.5 rounds, 27% taken | 100%, 12.8 rounds, 45% taken | 100%, 15.0 rounds, 34% taken | 100%, 12.7 rounds, 16% taken | 100%, 12.3 rounds, 42% taken | 100%, 14.8 rounds, 48% taken | 100%, 12.0 rounds, 29% taken |
| The Call | 100%, 14.2 rounds, 59% taken | 100%, 13.1 rounds, 89% taken | 100%, 8.1 rounds, 118% taken | 100%, 15.5 rounds, 103% taken | 100%, 16.9 rounds, 51% taken | 100%, 11.7 rounds, 81% taken | 100%, 11.5 rounds, 79% taken | 100%, 14.8 rounds, 94% taken |
| The Teller | 100%, 12.9 rounds, 99% taken | 100%, 13.6 rounds, 99% taken | 100%, 11.2 rounds, 66% taken | 100%, 12.6 rounds, 71% taken | 100%, 12.1 rounds, 75% taken | 100%, 14.6 rounds, 78% taken | 100%, 11.2 rounds, 62% taken | 100%, 14.9 rounds, 76% taken |
| Hundredweight, net | 100%, 14.1 rounds, 69% taken | 100%, 14.6 rounds, 63% taken | 100%, 11.0 rounds, 39% taken | 100%, 14.1 rounds, 55% taken | 100%, 15.5 rounds, 67% taken | 100%, 15.9 rounds, 65% taken | 100%, 11.0 rounds, 39% taken | 100%, 16.0 rounds, 61% taken |
| The Sum | 100%, 15.6 rounds, 107% taken | 100%, 13.0 rounds, 61% taken | 100%, 10.4 rounds, 46% taken | 100%, 12.7 rounds, 61% taken | 100%, 12.5 rounds, 59% taken | 90%, 19.5 rounds, 61% taken | 100%, 10.6 rounds, 45% taken | 100%, 16.4 rounds, 69% taken |

The sets: Brace and mend (Reef Knot, Granny Knot, Slip Knot, Bowline). Ropes (Sheepshank, Trapper's Hitch, Round Turn, Tally Knot). Heavy end (Anchor Bend, Monkey's Fist, Bowline, Stopper Knot). Light and quick (Cat's Paw, Kite Hitch, Loose End, Tally Knot). Debt (Debtor's Hitch, Tally Knot, Slip Knot, Stopper Knot). Finisher (Bitter End, Short Splice, Tally Knot, Cat's Paw). Bury (Thief Knot, Anchor Bend, Monkey's Fist, Stopper Knot, Zeppelin Bend). Par (Double Fisherman's, Zeppelin Bend, Tally Knot, Cat's Paw, Alpine Butterfly).

## Levels, money, and rewards

| Boss | Party level (novice / competent / expert) |
|---|---|
| Sounding Lead | 3.8 / 4.0 / 4.0 |
| Hundredweight | 6.4 / 7.0 / 7.0 |
| The Dredge | 10.0 / 10.4 / 10.4 |
| The Registrar | 12.9 / 13.9 / 13.9 |
| The Auditor | 15.1 / 16.8 / 16.8 |
| The Call | 18.1 / 19.1 / 19.1 |
| The Teller | 21.5 / 22.6 / 22.6 |
| Hundredweight, net | 24.0 / 25.3 / 25.3 |
| The Sum | 26.6 / 28.0 / 28.0 |

The next table shows the purse on arrival at each shop and the share of a full kit it buys. A full kit is the best load and rig for three members. A share under 100% means the player has to choose.

| Shop | Grains (novice / competent / expert) | Kit share |
|---|---|---|
| Dreg's Chandlery | 30 / 30 / 30 | 68% / 68% / 68% |
| The Splice Locker | 107 / 122 / 122 | 95% / 100% / 100% |
| Loft's Aunt's Roof | 290 / 289 / 288 | 92% / 92% / 91% |
| Commissary | 300 / 367 / 363 | 65% / 79% / 78% |
| Dispenser | 358 / 640 / 674 | 61% / 100% / 100% |
| Shop, one. Contents. | 1891 / 2109 / 2103 | 100% / 100% / 100% |

The last shop also sells four lots for 1,800 grains together. A lot changes one line of the last scene and nothing in a fight, so the kit share leaves the lots out.

New things are skills, party members, keepsakes, and pieces of gear the competent player meets for the first time.

| Chapter | Fights | New things | Fights for each new thing |
|---|---|---|---|
| 1 | 8.0 | 13.0 | 0.6 |
| 2 | 6.0 | 18.2 | 0.3 |
| 3 | 9.0 | 20.7 | 0.4 |
| 4 | 7.0 | 19.3 | 0.4 |
| 5 | 7.0 | 14.8 | 0.5 |
| 6 | 6.0 | 9.8 | 0.6 |
| 7 | 9.0 | 12.0 | 0.8 |
| 8 | 7.0 | 11.0 | 0.6 |
| 9 | 6.0 | 0.0 | none |

## Flags

A teaching fight shows one new rule and is safe on purpose, so the threat check skips it.

- Sounding Lead: closest call 63% and 43% taken, the boss does not threaten.
- stacks1: no threat, the party takes 7% of its health.
- The Registrar: closest call 57% and 43% taken, the boss does not threaten.
- c7_solo1: no threat, the party takes 3% of its health.
- Way to play: Brace and mend at The Registrar is 32% faster than the middle way and takes 57 points less damage.
- Way to play: Debt at The Registrar is 32% faster than the middle way and takes 66 points less damage.
- Way to play: Heavy end at Hundredweight, net is 24% faster than the middle way and takes 23 points less damage.
- Way to play: Bury at Hundredweight, net is 24% faster than the middle way and takes 23 points less damage.
- Builds: one boss runs 46% longer for the slowest of a heavy, plain, and light Tare than for the fastest.

## Limits

The simulator plays the battle rules and nothing else. It cannot say whether moving weight feels good in the hand, whether the field puzzles are fair, or whether the story works. Its players are scripts. The expert does arithmetic better than most people and plans worse, because it sees two rounds ahead and no further. A lesson check that passes shows that the mechanic helps a script that already knows the mechanic. It does not show that a person will find it.
