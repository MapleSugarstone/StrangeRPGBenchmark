# TARE

TARE is a tile adventure with turn-based fights, played in a 160 by 160 pixel square on a web page. Every sprite is 8 by 8 pixels, generated from a short description, in black and two colors.

In this world nothing has weight of its own. Everything heavy holds its weight on loan from a dark body in the sky, and weight is money. A village falls behind on its loan, and the lender comes for the security: a sixteen-year-old named Tare, who was pledged as a baby and has never weighed anything. Tare climbs the sky to read the page that says so.

The game has two volumes. Volume one is six chapters and ends at the Lender. Volume two is three chapters on the far side of the Lender, where four hundred years of collected weight went.

## Play

Run `play.cmd`. It builds the game, starts a local server, and opens the page.

| Key | Action |
|---|---|
| Arrows or WASD | Move. A short press turns in place. |
| Z, Enter, or Space | Talk, check, lift a stone, choose |
| X or Escape | Menu, back. Hold it to skip through text and fight messages. |
| C | In a puzzle room: step back one move. Hold it to start the room again. |

The title screen has three save files. The game saves on every map change, after every fight, and at lamps and beds. A file that has finished volume one shows "Volume two" on the title screen, and opening it starts chapter 7 with the levels, knots, gear, and grains of that file.

## Chapters

Volume one follows the hero's journey across six chapters, and every chapter follows an eight-step story circle. Volume two runs the same shape again from the bottom: Tare starts alone, at full strength, in a place where none of the old rules about floating apply. Each chapter adds one rule to the fights.

| Chapter | New rule | New members |
|---|---|---|
| 1 Settle | Weight: light units act sooner, heavy units hit harder, and Tare moves weight between units | Gram |
| 2 Knot | Ropes: a hit on one end hurts the other end for half | Dram, Ounce |
| 3 The Drift | Floating: with no floor, a unit at zero weight floats and then drifts away | Loft, Gram again |
| 4 The Page | Debt: borrow weight now and pay more later | Scruple |
| 5 The Lender | Pull: an aimed hit lands on the heaviest unit of that side | Poise |
| 6 The Fall | Landing: every unit is hurt by its own weight at each landing | Hundredweight, Killick |
| 7 The Verso | Burden: nothing floats, and a unit that holds more than its limit sinks and is buried at its third turn over | Nought |
| 8 The Settlement | Par: a hit between two units of the same weight is doubled and ignores guard, both ways | Sixteen |
| 9 The Estate | The Sum takes a quarter of any hit that is not at par | None |

Volume one has three endings. Four choices about who stays on Tare's rope decide which of them the last choice offers. Volume two has two endings and a last morning in Settle that the player walks through. A file that took the second ending can still take the first.

## Builds and side content

- Knots. The party travels on one line, and the line holds two knots at first and five in volume two. Each of the 22 knots changes one fight rule for the whole party, and most have a cost. The Line page in the menu ties and unties them.
- Terms. Eight bosses stop the fight once and offer terms. The screen says what signing and refusing each do before you answer, and both answers cost something.
- Errands. Sixteen optional errands appear on the Errands page once somebody mentions them. Most end in a knot.
- Puzzle rooms. Eight rooms run on one rule: Tare weighs what Tare carries, and can push a crate that is no heavier. Five are sealed side rooms in chapters 1 to 5, and three are on the path in chapters 7 to 9.
- Sounding. Tare lowers Killick's plumb down a shaft past ledges, sliding bars, and currents. Seven shafts have three marks each, and each mark pays once. The menu's Your page keeps the deepest reach in each shaft.
- Lots. The last shop sends four unclaimed things back up the line for grains. Each one changes what somebody says on the last morning.
- Secrets. Cracked walls, a thin line to a crow's nest, and two islands off the current hide rooms, charms, and murals. Z reads about 190 kinds of object.
- Level. A fight gains a little health and power for each level the party is past the level it was built for, so errands do not make the story easy.

## Look and sound

The palette has 32 colors in ramps. Lamps and the sky light each tile, and darkness is an ordered dither to black with no blended shades. A shadow shows weight, so Tare casts none.

`src/audio/score.ts` writes the music one section at a time from seeded rules, and no section plays the same way twice. Each main character has a short figure that the 25 tracks move, stretch, and turn upside down. `Notes/music.md` lists them.

## Checks

Node 22.18 or later runs the TypeScript files directly.

| Command | Result |
|---|---|
| `npm run check` | Type check |
| `npm test` | Content checks, the music check, interface checks, the sounding and puzzle checks, and a scripted playthrough of all nine chapters |
| `npm run sim` | Balance and fun report in `reports/balance-report.md` |
| `npm run route` | Scripted playthrough with screenshots in `shots` |
| `npm run music` | Ten minutes of every track, checked for range, voice count, and repeats |
| `npm run text` | Dialogue lines that run long or use a banned word |
| `node sim/trace.ts c7_boss expert` | One boss fight, turn by turn |
| `node sim/lab.ts c7_boss` | One boss replayed by every scripted player, with the chapter's rule banned for one of them |
| `node tests/puzzle.test.ts` | Each puzzle room solved by search and replayed through the game |

`reports/balance-report.md` holds the balance numbers and the measures that stand in for fun.

## Layout

| Folder | Contents |
|---|---|
| `src/core` | Framebuffer, font, palette, input, random numbers |
| `src/gfx` | Sprite and tile generators |
| `src/audio` | Generated sound effects and the music |
| `src/game/battle` | Battle rules, shared by the game and the simulator |
| `src/game/data` | Skills, characters, enemies, items, knots, errands, and one file of maps and scenes for each chapter |
| `src/game/world` | Map loader, scene script, and the field |
| `src/game/ui` | Fight screen, menus, shop, title, cards, and the sounding screen |
| `sim` | Scripted players, story campaign, and the report |
| `tests`, `tools` | Checks, the headless driver, the puzzle solver, the build, and the local server |
