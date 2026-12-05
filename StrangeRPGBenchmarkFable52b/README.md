# Erratic

Erratic is a tile role-playing game about a boulder that walks one step a century. A glacier dropped the Stone far from the mountain it believes it broke from, and it walks home while peoples rise and fall around it and write on it. The game has six chapters, five party members, and three endings.

Every sprite is 8 by 8 pixels with black and two colors. The game runs in a 160 by 160 square in a browser, and all dialogue appears inside that square.

## Run it

On Windows, run `play.cmd`. It installs the build tools on first use, builds the game, and opens http://localhost:8771/.

On any system with Node 18 or newer:

```bash
npm install
npm run build
npm run serve
```

## Controls

- Arrows or WASD: lean one step
- Space: wait a century
- Z or Enter: confirm, talk
- X or Esc: menu, back
- Tab: show the goal
- M: sound on or off

## How it plays

A step takes a hundred years, and the screen shows that whole century at once. The sun is a band, crowds are streaks, and only slow things are sharp. Camps grow into towns in the tiles the Stone has left and fall to ruin behind it.

Enemies are families. Their members age during a fight, stand as stone when old, and leave heirs. An heir resists whatever killed its parent, so the party shares the kills. A family that lives out its feud forgets it and leaves.

Each party member has its own relation to time. The Stone takes few, heavy turns. The Keepers are a family of their own and follow a tradition the Stone sets. The lichen grows cover every turn. The comet is present only when its pass comes around. The warden counts down to zero.

## Tools

```bash
npm test
```

Content tests: every scene, fight, sprite, and map reference, every line's fit in the dialogue box, and each character's voice rule.

```bash
npm run sim
```

The balance simulator plays every fight in story order with three scripted players and writes `Notes/sim-fights.md`. Add `-- --spread` to measure how much the choices differ.

`scripts/harness.js` drives the real game in a browser for regression runs. Load it with a script tag and call `h.route[1]()` through `h.route[6]()`.

## Layout

| Path | What it holds |
|---|---|
| `src/story/script.txt` | Every line of dialogue. The format is at the top of the file. |
| `src/rules` | The fight engine, the data and tuning, and the scripted players. Pure code with no drawing. |
| `src/world` | The field, the six chapters, and their maps. |
| `src/ui` | Dialogue, the fight screen, and the menus. |
| `src/art`, `src/gfx` | Sprites, the font, and the frame buffer. |
| `src/tools` | The test and simulation tools. |
