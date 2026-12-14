# TARE balance and fun report

`node sim/run.ts` wrote this report from 6 full story runs for each of three scripted players. The runs use the game's own battle rules, enemy scripts, shops, and level curve.

## Scripted players

The three players have the same stats and differ only in behavior.

- The novice hits the first enemy with its strongest direct move, heals a member who drops under 45%, and braces for most wind-ups and landings. It moves weight, cuts a rope, or uses a sandbag only when the fight forces it. It skips the optional party member.
- The competent player tries every sensible action, plays one exchange ahead, and makes small mistakes.
- The expert plays two rounds ahead and makes none.

All three tie knots as the story hands them out and answer the terms that five bosses offer. The novice ties the first knots it gets, signs half the offers, and skips every errand. The other two choose knots from a list, do the errands, and play both answers to an offer ahead.

## Fun measures

A simulator cannot measure fun. It can measure things that a fun fight usually has. Each row has a target and the result.

| Measure | Stands for | Target | Result |
|---|---|---|---|
| Novice wins a boss on the first try | Fairness | 80% or more | 83% to 100% |
| Competent and expert win a boss | Fairness | near 100% | 100% |
| Closest call on a boss, competent | Tension | 10% to 45% | 32% to 67% |
| Damage taken on a boss, competent | Tension | 60% to 220% of party health | 28% to 77% |
| Boss length, competent | Pacing | 8 to 20 rounds | 8.4 to 19.7 |
| Extra damage the novice takes on a boss, compared with the expert | Room for skill | 15 points or more | 24 points to 128 points |
| Lead changes in a boss fight, competent | Comebacks | 1 or more | 0.0 to 1.5 |
| Regular fight wins, novice | Fairness | 95% or more | 100% |
| Regular fight length, competent | Pacing | 6 rounds or fewer | 1.3 to 6.4 |
| Damage taken in a regular fight, competent | Tension | 8% to 60% | 2% to 67% |
| Lesson checks passed | Each chapter mechanic matters | all 9 | 9 of 9 |
| Bosses a strike-only player wins | Skills matter | under 50% | 47% |
| Expert turns with a close choice between two different moves | Real decisions | 25% or more | 41% to 68% by chapter |
| Expert turns with one clearly best move | Forced play | under 40% | 12% to 24% by chapter |
| Share of turns taken by the most used action | No dominant move | under 50% | 32% to 51% by chapter |
| Share of turns that use the chapter's new mechanic | New rules get used | 10% or more | 4% to 32% by chapter |
| Companion pairs that win a boss 80% of the time | Party choice | most pairs | 50 of 52 |
| Ways to play that win a boss 80% of the time | Many strategies work | all | 70 of 72 |
| Longest boss for the slowest way, against the fastest way | Ways differ in pace | reported | 135% longer |
| Largest gap in boss length between a heavy, plain, and light Tare | Build choice is taste | under 30% | 49% |
| Fights for each new skill, member, keepsake, or piece of gear | Reward cadence | under 2 | 0.5 |

The fun index in the next table scores each fight from 0 to 100: tension 25%, length 20%, fairness 25%, variety 15%, and skill gap 15%, each measured against the targets above. The average over all fights is 91. The lowest are c7_solo1 (51), c2_tut (68), c1_tut1 (71).

## Fights in story order

Each cell lists the novice, the competent player, and the expert. Rounds are party actions divided by party size. Closest call is the lowest health any one member reached, and 0% means a member went down or drifted off. Damage taken counts all damage to the party in units of its total health. At 150% the party lost one and a half times its health and healed the difference. Closest call and damage taken come from fights that were won.

| Ch | Fight | Kind | Wins | Rounds | Closest call | Damage taken | Fun |
|---|---|---|---|---|---|---|---|
| 1 | c1_tut1 | story | 100% / 100% / 100% | 1.9 / 1.8 / 1.7 | 79% / 86% / 90% | 12% / 7% / 5% | 71 |
| 1 | c1_tut2 | story | 100% / 100% / 100% | 3.4 / 6.4 / 5.3 | 62% / 73% / 74% | 32% / 22% / 20% | 95 |
| 1 | sounding1 | area | 100% / 100% / 100% | 2.7 / 3.5 / 3.5 | 60% / 75% / 71% | 15% / 16% / 17% | 81 |
| 1 | sounding2 | area | 100% / 100% / 100% | 4.0 / 3.9 / 4.6 | 39% / 66% / 66% | 37% / 20% / 22% | 100 |
| 1 | Sounding Lead | boss | 100% / 100% / 100% | 9.3 / 9.7 / 10.3 | 18% / 67% / 46% | 82% / 42% / 58% | 81 |
| 2 | c2_tut | story | 100% / 100% / 100% | 1.8 / 1.8 / 2.1 | 76% / 90% / 78% | 15% / 5% / 14% | 68 |
| 2 | fray1 | area | 100% / 100% / 100% | 2.0 / 2.2 / 2.7 | 66% / 79% / 78% | 19% / 12% / 15% | 88 |
| 2 | fray2 | area | 100% / 100% / 100% | 2.4 / 2.8 / 2.6 | 53% / 67% / 67% | 18% / 14% / 14% | 89 |
| 2 | Hundredweight | boss | 100% / 100% / 100% | 10.1 / 8.4 / 7.3 | 36% / 51% / 56% | 47% / 28% / 24% | 80 |
| 3 | c3_tut | story | 100% / 100% / 100% | 1.8 / 1.9 / 2.6 | 63% / 70% / 73% | 15% / 12% / 15% | 84 |
| 3 | drift | area | 100% / 100% / 100% | 2.2 / 3.1 / 2.4 | 47% / 63% / 79% | 20% / 15% / 11% | 94 |
| 3 | c3_grain | story | 100% / 100% / 100% | 3.9 / 5.1 / 2.9 | 34% / 78% / 88% | 27% / 10% / 4% | 97 |
| 3 | gyre | area | 100% / 100% / 100% | 3.0 / 4.4 / 2.8 | 36% / 77% / 81% | 22% / 8% / 7% | 96 |
| 3 | The Dredge | boss | 100% / 100% / 100% | 11.8 / 18.8 / 12.2 | 17% / 32% / 49% | 98% / 76% / 50% | 99 |
| 4 | c4_tut | story | 100% / 100% / 100% | 2.8 / 3.1 / 2.3 | 48% / 79% / 80% | 24% / 8% / 6% | 96 |
| 4 | stacks1 | area | 100% / 100% / 100% | 2.1 / 3.1 / 2.3 | 61% / 80% / 87% | 12% / 8% / 4% | 89 |
| 4 | stacks2 | area | 100% / 100% / 100% | 3.8 / 6.3 / 4.7 | 42% / 66% / 72% | 26% / 23% / 14% | 95 |
| 4 | The Registrar | boss | 83% / 100% / 100% | 20.4 / 14.6 / 14.4 | 6% / 62% / 33% | 123% / 42% / 55% | 90 |
| 5 | c5_tut | story | 100% / 100% / 100% | 2.3 / 4.8 / 2.1 | 61% / 72% / 85% | 16% / 13% / 6% | 94 |
| 5 | works1 | area | 100% / 100% / 100% | 2.5 / 5.1 / 3.7 | 55% / 64% / 63% | 17% / 19% / 21% | 85 |
| 5 | works2 | area | 100% / 100% / 100% | 4.0 / 6.3 / 2.9 | 42% / 66% / 86% | 28% / 16% / 4% | 99 |
| 5 | The Auditor | boss | 100% / 100% / 100% | 25.8 / 18.2 / 12.8 | 9% / 45% / 27% | 212% / 65% / 84% | 100 |
| 6 | c6_tut | story | 100% / 100% / 100% | 1.4 / 2.6 / 2.3 | 74% / 86% / 76% | 15% / 8% / 11% | 81 |
| 6 | fall1 | area | 100% / 100% / 100% | 3.6 / 3.9 / 3.3 | 28% / 69% / 60% | 60% / 20% / 21% | 100 |
| 6 | fall2 | area | 100% / 100% / 100% | 4.0 / 4.1 / 3.8 | 34% / 59% / 50% | 58% / 30% / 28% | 100 |
| 6 | The Call | boss | 100% / 100% / 100% | 10.5 / 19.7 / 12.8 | 5% / 37% / 14% | 134% / 71% / 79% | 100 |
| 7 | c7_solo1 | story | 100% / 100% / 100% | 1.7 / 1.3 / 1.5 | 91% / 98% / 95% | 9% / 2% / 5% | 51 |
| 7 | c7_solo2 | story | 100% / 100% / 100% | 5.5 / 4.2 / 5.2 | 34% / 48% / 64% | 119% / 67% / 62% | 99 |
| 7 | verso1 | area | 100% / 100% / 100% | 6.6 / 3.0 / 3.0 | 37% / 74% / 80% | 144% / 34% / 28% | 96 |
| 7 | c7_tut | story | 100% / 100% / 100% | 5.2 / 5.0 / 4.8 | 40% / 75% / 75% | 44% / 18% / 17% | 100 |
| 7 | verso2 | area | 100% / 100% / 100% | 5.2 / 4.9 / 5.3 | 34% / 60% / 57% | 49% / 31% / 29% | 100 |
| 7 | The Teller | boss | 100% / 100% / 100% | 15.6 / 11.7 / 11.8 | 27% / 43% / 51% | 101% / 77% / 57% | 98 |
| 8 | c8_tut | story | 100% / 100% / 100% | 2.1 / 2.5 / 2.3 | 79% / 91% / 84% | 10% / 5% / 2% | 77 |
| 8 | heap1 | area | 100% / 100% / 100% | 2.5 / 3.4 / 3.4 | 57% / 76% / 78% | 27% / 16% / 14% | 97 |
| 8 | heap2 | area | 100% / 100% / 100% | 2.9 / 4.8 / 3.4 | 36% / 70% / 71% | 30% / 17% / 11% | 100 |
| 8 | Hundredweight, net | boss | 100% / 100% / 100% | 15.8 / 14.6 / 12.6 | 12% / 53% / 49% | 98% / 66% / 42% | 98 |
| 9 | c9_tut | story | 100% / 100% / 100% | 1.8 / 2.5 / 2.1 | 85% / 82% / 93% | 7% / 8% / 3% | 83 |
| 9 | c9_hall | story | 100% / 100% / 100% | 5.4 / 5.7 / 6.0 | 15% / 50% / 43% | 49% / 37% / 44% | 91 |
| 9 | founding | area | 100% / 100% / 100% | 3.1 / 4.2 / 3.3 | 45% / 72% / 79% | 22% / 18% / 12% | 95 |
| 9 | The Sum | boss | 100% / 100% / 100% | 14.4 / 14.4 / 12.6 | 10% / 43% / 52% | 132% / 69% / 45% | 100 |

## Lesson checks

Three players replay each boss 5 times from the same saved party: one who only strikes and drinks broth, the expert, and the expert with the chapter's new mechanic banned. A cell shows win rate, rounds, damage taken in the fights it won, and members lost (down or drifted off). A mechanic matters when banning it costs the expert wins, members, health, or time.

| Boss | Strike only | Expert | Expert without the mechanic | Mechanic banned | Matters |
|---|---|---|---|---|---|
| Sounding Lead | loses every fight | 100%, 10.4 rounds, 49% taken, 0.0 lost | 100%, 15.2 rounds, 151% taken, 0.0 lost | weight moves | yes: health |
| Hundredweight | 100%, 10.2 rounds, 152% taken, 1.2 lost | 100%, 6.9 rounds, 30% taken, 0.2 lost | 80%, 9.0 rounds, 79% taken, 1.4 lost | ropes | yes: wins |
| The Dredge | 80%, 13.5 rounds, 180% taken, 2.2 lost | 100%, 11.7 rounds, 33% taken, 0.0 lost | 100%, 12.1 rounds, 97% taken, 2.0 lost | float control | yes: members |
| The Registrar | loses every fight | 100%, 16.5 rounds, 57% taken, 0.0 lost | 100%, 18.1 rounds, 84% taken, 0.2 lost | debt moves | yes: health |
| The Auditor | 20%, 11.1 rounds, 120% taken, 2.4 lost | 100%, 15.5 rounds, 88% taken, 0.0 lost | 100%, 17.6 rounds, 112% taken, 0.0 lost | weight and rope moves | yes: health |
| The Call | 80%, 8.0 rounds, 162% taken, 2.4 lost | 100%, 11.4 rounds, 76% taken, 0.2 lost | 100%, 9.8 rounds, 114% taken, 0.0 lost | weight moves | yes: health |
| The Teller | loses every fight | 100%, 12.3 rounds, 59% taken, 0.0 lost | 100%, 14.7 rounds, 128% taken, 0.0 lost | burden moves | yes: health |
| Hundredweight, net | 60%, 22.3 rounds, 153% taken, 1.8 lost | 100%, 11.9 rounds, 35% taken, 0.0 lost | 100%, 18.2 rounds, 69% taken, 0.0 lost | par moves | yes: health |
| The Sum | 80%, 31.3 rounds, 358% taken, 2.2 lost | 100%, 12.4 rounds, 44% taken, 0.0 lost | 100%, 21.3 rounds, 62% taken, 0.0 lost | weighing in | yes: health |

## Decisions and variety

The expert scores every sensible action before it picks one. A turn has a close choice when two different moves score within 4 points of each other, which is about 1.3% of a boss's health. A turn is forced when the best move leads by 20 points or more. Entropy is the number of bits in the expert's mix of actions, and more bits means a more even mix.

| Chapter | Close choices | Forced turns | Most used actions | Entropy | New mechanic share |
|---|---|---|---|---|---|
| 1 | 41% | 21% | Strike 45%, Heft 12%, Soup 11%, Shoulder 10%, Buckle 9%, Scold 9% | 2.4 bits over 9 actions | 32% (weight moves) |
| 2 | 62% | 20% | Strike 51%, Soup 9%, Heft 8%, Whipcrack 6%, Lash 5%, Knock Off 5% | 2.6 bits over 14 actions | 8% (ropes) |
| 3 | 68% | 12% | Strike 47%, Whipcrack 7%, Lash 7%, Heft 6%, Soup 5%, Hand Off 3% | 3.1 bits over 24 actions | 17% (float control) |
| 4 | 60% | 15% | Strike 42%, Scold 11%, Heft 8%, Ladle 8%, Soup 5%, Borrow 4% | 3.2 bits over 25 actions | 8% (debt moves) |
| 5 | 65% | 14% | Strike 43%, Whipcrack 10%, Heft 7%, Lash 6%, Tripline 6%, Even Out 5% | 3.2 bits over 25 actions | 23% (weight and rope moves) |
| 6 | 54% | 18% | Strike 32%, True Weight 10%, Let Go 7%, Even Out 7%, Heft 6%, Ladle 6% | 3.7 bits over 27 actions | 22% (weight moves) |
| 7 | 49% | 24% | Strike 43%, Heft 14%, Never Mind 6%, Take It All 6%, Soup 6%, Shoulder 4% | 3.0 bits over 21 actions | 24% (burden moves) |
| 8 | 59% | 14% | Strike 49%, Not Yet 8%, Heft 8%, Never Mind 5%, Sixteen 3%, Nine 3% | 3.1 bits over 26 actions | 17% (par moves) |
| 9 | 46% | 22% | Strike 46%, Not Yet 9%, Heft 7%, Nine 5%, Sixteen 5%, Never Mind 5% | 3.2 bits over 28 actions | 4% (weighing in) |

## Party choice

The competent player fights each boss from chapter 3 on with every pair of companions. Every companion gets gear from the latest shop.

| Boss | Pairs that win 80% or more | Best pair | Pairs under 80% |
|---|---|---|---|
| The Dredge | 5 of 6 | Dram + Loft | Ounce + Loft (75%) |
| The Registrar | 9 of 10 | Dram + Scruple | Ounce + Loft (50%) |
| The Auditor | 15 of 15 | Gram + Scruple | none |
| The Call | 21 of 21 | Gram + Hundredweight | none |

## Builds

Tare gets the same tier of gear in three weights, and the expert plays each boss.

| Boss | Heavy Tare | Plain Tare | Light Tare |
|---|---|---|---|
| Sounding Lead | 100%, 10.0 rounds, 53% taken | 100%, 10.8 rounds, 77% taken | 100%, 11.6 rounds, 74% taken |
| Hundredweight | 100%, 6.7 rounds, 29% taken | 100%, 9.9 rounds, 50% taken | 100%, 7.7 rounds, 27% taken |
| The Dredge | 100%, 11.7 rounds, 28% taken | 100%, 11.8 rounds, 62% taken | 100%, 9.9 rounds, 41% taken |
| The Registrar | 100%, 16.3 rounds, 57% taken | 100%, 13.3 rounds, 54% taken | 100%, 14.4 rounds, 43% taken |
| The Auditor | 100%, 15.6 rounds, 87% taken | 100%, 14.0 rounds, 85% taken | 100%, 12.8 rounds, 65% taken |
| The Call | 100%, 11.2 rounds, 83% taken | 100%, 13.9 rounds, 58% taken | 100%, 15.3 rounds, 69% taken |
| The Teller | 100%, 12.8 rounds, 61% taken | 100%, 15.1 rounds, 71% taken | 100%, 13.9 rounds, 74% taken |
| Hundredweight, net | 100%, 12.3 rounds, 36% taken | 100%, 11.7 rounds, 38% taken | 100%, 11.1 rounds, 35% taken |
| The Sum | 100%, 12.3 rounds, 43% taken | 100%, 11.3 rounds, 26% taken | 100%, 13.7 rounds, 48% taken |

## Knots

Each knot is tied alone and the competent player fights each boss the knot can reach. A cell gives the change from the same fight on a bare line: rounds, then damage taken in points of party health.

| Knot | Ch 1 | Ch 2 | Ch 3 | Ch 4 | Ch 5 | Ch 6 | Ch 7 | Ch 8 | Ch 9 |
|---|---|---|---|---|---|---|---|---|---|
| Reef Knot | +1%, -4 | +3%, +1 | -2%, -3 | -2%, +3 | +0%, +0 | +4%, -2 | +0%, +0 | +3%, +1 | +3%, +3 |
| Monkey's Fist |  | -5%, +8 | -9%, +7 | +9%, +6 | -11%, -5 | -7%, -5 | -5%, -24 | -16%, -16 | -10%, +12 |
| Anchor Bend | -19%, -25 | -5%, -1 | -6%, -10 | -3%, +9 | +0%, +0 | -1%, -10 | -8%, -69 | -16%, -27 | +10%, -3 |
| Sheepshank |  | -14%, -11 | -22%, -19 | +0%, +0 | +17%, +34 | +6%, -3 | +0%, +0 | +0%, +0 | +0%, +0 |
| Cat's Paw |  | +5%, +13 | +8%, -16 | +9%, -9 | +14%, +13 | +34%, -6 | +11%, -38 | +9%, +5 | +33%, +16 |
| Trapper's Hitch |  | +0%, +0 | +1%, -12 | -12%, +0 | +8%, +4 | +3%, +10 | -1%, -27 | -7%, +8 | +0%, +0 |
| Round Turn |  |  | +0%, +0 | +0%, +0 | +0%, +0 | +0%, +0 | +0%, +0 | +0%, +0 | +0%, +0 |
| Bitter End |  |  | -8%, +4 | +1%, -4 | +1%, -1 | +18%, +2 | -1%, -37 | -14%, -16 | +0%, +0 |
| Bowline |  |  | -15%, -16 | -19%, -2 | -5%, +11 | +8%, +8 | +1%, -5 | +0%, +0 | +0%, +0 |
| Cow Hitch |  |  | +0%, +0 | +0%, +0 | +0%, +0 | +0%, +0 | +0%, +0 | +0%, +0 | +0%, +0 |
| Slip Knot |  |  |  | -11%, -2 | +0%, +0 | +0%, +0 | +3%, -8 | +4%, +6 | +9%, +23 |
| Kite Hitch |  |  | +0%, +0 | +6%, -5 | +4%, -7 | +0%, +0 | +0%, +0 | +0%, +0 | +0%, +0 |
| Tally Knot |  |  |  | +10%, +8 | +5%, -16 | +14%, -8 | +11%, -42 | -13%, +3 | +5%, -13 |
| Debtor's Hitch |  |  |  | +5%, +2 | +0%, +0 | +0%, +0 | +0%, +0 | +0%, +0 | +0%, +0 |
| Granny Knot |  |  |  |  | +11%, -4 | +18%, +2 | +4%, -11 | +10%, +19 | +7%, +5 |
| Loose End |  |  |  |  | +5%, -3 | +7%, +13 | -6%, -58 | -18%, -5 | +1%, -5 |
| Stopper Knot |  |  |  |  | +23%, +30 | +11%, -3 | +19%, -14 | -5%, +14 | +14%, +20 |
| Short Splice |  |  |  |  | +12%, -7 | +13%, +6 | +10%, -10 | -4%, +3 | +25%, +53 |
| Zeppelin Bend |  |  |  |  |  |  | +18%, -30 | -3%, +6 | +9%, +11 |
| Double Fisherman's |  |  |  |  |  |  |  | -28%, -19 | +0%, +0 |
| Thief Knot |  |  |  |  |  |  | +2%, -11 | +3%, +7 | +0%, +0 |
| Alpine Butterfly |  |  |  |  |  |  | +3%, -39 | -6%, +13 | +158%, -11 |

## Ways to play

Six sets of knots, each with the companions that suit it, played by the competent player with the same tier of gear.

| Boss | Brace and mend | Ropes | Heavy end | Light and quick | Debt | Finisher | Bury | Par |
|---|---|---|---|---|---|---|---|---|
| Sounding Lead | 100%, 9.6 rounds, 51% taken | 100%, 9.6 rounds, 50% taken | 100%, 10.5 rounds, 58% taken | 100%, 9.6 rounds, 50% taken | 100%, 9.6 rounds, 50% taken | 100%, 9.6 rounds, 50% taken | 100%, 10.5 rounds, 58% taken | 100%, 9.6 rounds, 50% taken |
| Hundredweight | 100%, 10.2 rounds, 42% taken | 100%, 8.4 rounds, 30% taken | 100%, 8.2 rounds, 38% taken | 100%, 8.7 rounds, 25% taken | 100%, 9.8 rounds, 40% taken | 100%, 10.3 rounds, 54% taken | 100%, 8.2 rounds, 38% taken | 100%, 10.3 rounds, 54% taken |
| The Dredge | 100%, 12.9 rounds, 30% taken | 100%, 11.9 rounds, 78% taken | 100%, 11.7 rounds, 20% taken | 100%, 15.5 rounds, 111% taken | 100%, 12.8 rounds, 47% taken | 100%, 14.8 rounds, 77% taken | 100%, 13.3 rounds, 76% taken | 100%, 12.3 rounds, 56% taken |
| The Registrar | 100%, 15.6 rounds, 59% taken | 75%, 19.4 rounds, 123% taken | 100%, 22.3 rounds, 51% taken | 100%, 25.9 rounds, 127% taken | 100%, 14.7 rounds, 44% taken | 75%, 21.4 rounds, 96% taken | 100%, 20.3 rounds, 110% taken | 100%, 21.8 rounds, 101% taken |
| The Auditor | 100%, 14.0 rounds, 59% taken | 100%, 13.2 rounds, 28% taken | 100%, 12.8 rounds, 38% taken | 100%, 14.5 rounds, 38% taken | 100%, 12.1 rounds, 14% taken | 100%, 12.3 rounds, 42% taken | 100%, 13.8 rounds, 41% taken | 100%, 12.3 rounds, 48% taken |
| The Call | 100%, 14.0 rounds, 52% taken | 100%, 13.1 rounds, 85% taken | 100%, 7.1 rounds, 118% taken | 100%, 15.9 rounds, 103% taken | 100%, 16.6 rounds, 46% taken | 100%, 10.9 rounds, 72% taken | 100%, 11.1 rounds, 76% taken | 100%, 14.3 rounds, 98% taken |
| The Teller | 100%, 13.8 rounds, 120% taken | 100%, 14.9 rounds, 115% taken | 100%, 10.3 rounds, 57% taken | 100%, 13.4 rounds, 94% taken | 100%, 14.9 rounds, 110% taken | 100%, 17.0 rounds, 118% taken | 100%, 10.0 rounds, 51% taken | 100%, 16.4 rounds, 92% taken |
| Hundredweight, net | 100%, 13.3 rounds, 74% taken | 100%, 13.4 rounds, 50% taken | 100%, 11.9 rounds, 49% taken | 100%, 13.2 rounds, 59% taken | 100%, 13.5 rounds, 64% taken | 100%, 16.3 rounds, 61% taken | 100%, 11.9 rounds, 49% taken | 100%, 15.1 rounds, 58% taken |
| The Sum | 100%, 16.5 rounds, 112% taken | 100%, 13.7 rounds, 52% taken | 100%, 10.6 rounds, 50% taken | 100%, 13.4 rounds, 61% taken | 100%, 13.5 rounds, 68% taken | 100%, 15.1 rounds, 57% taken | 100%, 10.4 rounds, 45% taken | 100%, 16.6 rounds, 59% taken |

The sets: Brace and mend (Reef Knot, Granny Knot, Slip Knot, Bowline). Ropes (Sheepshank, Trapper's Hitch, Round Turn, Tally Knot). Heavy end (Anchor Bend, Monkey's Fist, Bowline, Stopper Knot). Light and quick (Cat's Paw, Kite Hitch, Loose End, Tally Knot). Debt (Debtor's Hitch, Tally Knot, Slip Knot, Stopper Knot). Finisher (Bitter End, Short Splice, Tally Knot, Cat's Paw). Bury (Thief Knot, Anchor Bend, Monkey's Fist, Stopper Knot, Zeppelin Bend). Par (Double Fisherman's, Zeppelin Bend, Tally Knot, Cat's Paw, Alpine Butterfly).

## Levels, money, and rewards

| Boss | Party level (novice / competent / expert) |
|---|---|
| Sounding Lead | 4.0 / 4.0 / 4.0 |
| Hundredweight | 6.7 / 7.0 / 7.0 |
| The Dredge | 10.0 / 10.2 / 10.2 |
| The Registrar | 13.0 / 13.8 / 13.8 |
| The Auditor | 15.0 / 16.7 / 16.7 |
| The Call | 18.0 / 19.0 / 19.0 |
| The Teller | 21.7 / 22.5 / 22.5 |
| Hundredweight, net | 24.0 / 25.3 / 25.3 |
| The Sum | 26.7 / 28.0 / 28.0 |

The next table shows the purse on arrival at each shop and the share of a full kit it buys. A full kit is the best load and rig for three members. A share under 100% means the player has to choose.

| Shop | Grains (novice / competent / expert) | Kit share |
|---|---|---|
| Dreg's Chandlery | 30 / 30 / 30 | 68% / 68% / 68% |
| The Splice Locker | 108 / 123 / 123 | 96% / 100% / 100% |
| Loft's Aunt's Roof | 294 / 287 / 286 | 93% / 91% / 91% |
| Commissary | 311 / 371 / 364 | 67% / 80% / 78% |
| Shop, one. Contents. | 1920 / 2121 / 2112 | 100% / 100% / 100% |
| Dispenser | 352 / 638 / 665 | 60% / 100% / 100% |

New things are skills, party members, keepsakes, and pieces of gear the competent player meets for the first time.

| Chapter | Fights | New things | Fights for each new thing |
|---|---|---|---|
| 1 | 8.0 | 13.0 | 0.6 |
| 2 | 6.0 | 18.0 | 0.3 |
| 3 | 9.0 | 20.7 | 0.4 |
| 4 | 7.0 | 19.5 | 0.4 |
| 5 | 7.0 | 14.8 | 0.5 |
| 6 | 6.0 | 9.8 | 0.6 |
| 7 | 9.0 | 12.0 | 0.8 |
| 8 | 7.0 | 11.0 | 0.6 |
| 9 | 6.0 | 0.0 | none |

## Flags

A teaching fight shows one new rule and is safe on purpose, so the threat check skips it.

- Sounding Lead: closest call 67% and 42% taken, the boss does not threaten.
- The Registrar: closest call 62% and 42% taken, the boss does not threaten.
- c7_solo1: no threat, the party takes 2% of its health.
- Chapter 2: one action takes 51% of the expert's turns.
- Knot Anchor Bend at the chapter 7 boss: rounds -8%, damage taken -69 points, wins 0 points.
- Knot Cat's Paw at the chapter 7 boss: rounds 11%, damage taken -38 points, wins 0 points.
- Knot Bitter End at the chapter 7 boss: rounds -1%, damage taken -37 points, wins 0 points.
- Knot Tally Knot at the chapter 7 boss: rounds 11%, damage taken -42 points, wins 0 points.
- Knot Loose End at the chapter 7 boss: rounds -6%, damage taken -58 points, wins 0 points.
- Knot Zeppelin Bend at the chapter 7 boss: rounds 18%, damage taken -30 points, wins 0 points.
- Knot Alpine Butterfly at the chapter 7 boss: rounds 3%, damage taken -39 points, wins 0 points.
- Knot Alpine Butterfly at the chapter 9 boss: rounds 158%, damage taken -11 points, wins -25 points.
- Knot Double Fisherman's at the chapter 8 boss: rounds -28%, damage taken -19 points, wins 0 points.
- Way to play: Ropes at The Registrar (75%) wins under 80%.
- Way to play: Finisher at The Registrar (75%) wins under 80%.
- Way to play: Brace and mend at The Registrar is 25% faster than the middle way and takes 39 points less damage.
- Way to play: Debt at The Registrar is 30% faster than the middle way and takes 54 points less damage.
- Way to play: Heavy end at The Teller is 28% faster than the middle way and takes 45 points less damage.
- Way to play: Bury at The Teller is 30% faster than the middle way and takes 51 points less damage.
- Builds: one boss runs 49% longer for the slowest of a heavy, plain, and light Tare than for the fastest.

## Limits

The simulator plays the battle rules and nothing else. It cannot say whether moving weight feels good in the hand, whether the field puzzles are fair, or whether the story works. Its players are scripts. The expert does arithmetic better than most people and plans worse, because it sees two rounds ahead and no further. A lesson check that passes shows that the mechanic helps a script that already knows the mechanic. It does not show that a person will find it.
