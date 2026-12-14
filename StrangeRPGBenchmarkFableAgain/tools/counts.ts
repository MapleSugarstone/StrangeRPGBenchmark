// Prints the counts the README and the notes quote. Usage: node tools/counts.ts
import '../src/game/data/index.ts';
import { TRACKS } from '../src/audio/score.ts';
import { CHARS } from '../src/game/data/chars.ts';
import { ENC } from '../src/game/data/encounters.ts';
import { ENEMIES } from '../src/game/data/enemies.ts';
import { ERRANDS } from '../src/game/data/errands.ts';
import { GEAR, ITEMS } from '../src/game/data/items.ts';
import { KNOTS } from '../src/game/data/knots.ts';
import { LOOKS } from '../src/game/data/looks.ts';
import { SKILLS } from '../src/game/data/skills.ts';
import { MAPS, SCENES } from '../src/game/data/world.ts';
import { SHAFTS } from '../src/game/sounding.ts';

const n = (o: object): number => Object.keys(o).length;
const errands = (Array.isArray(ERRANDS) ? ERRANDS : Object.values(ERRANDS)) as { ch: number }[];
console.log(JSON.stringify({
  maps: n(MAPS), scenes: n(SCENES), tracks: n(TRACKS), members: n(CHARS), enemies: n(ENEMIES), fights: n(ENC),
  skills: n(SKILLS), playerSkills: Object.values(SKILLS).filter((s) => s.desc).length, knots: n(KNOTS), errands: errands.length,
  errandsV1: errands.filter((e) => e.ch <= 6).length, gear: n(GEAR), items: n(ITEMS), looks: n(LOOKS), shafts: n(SHAFTS),
}, null, 1));
