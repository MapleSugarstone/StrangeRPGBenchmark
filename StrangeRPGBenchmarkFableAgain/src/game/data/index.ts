import { P, S, registerSprites, type Spec } from '../../gfx/sprites.ts';
import { CHARS } from './chars.ts';
import { ENEMIES } from './enemies.ts';

export { CHARS, KEEPSAKES, xpNeed, MAX_LV } from './chars.ts';
export { ENEMIES } from './enemies.ts';
export { SKILLS } from './skills.ts';
export { ITEMS, GEAR, SHOPS } from './items.ts';
export { ENC, AREAS, Z } from './encounters.ts';

const specs: Record<string, Spec> = {};
for (const id of Object.keys(CHARS)) specs[id] = CHARS[id].spr;
for (const id of Object.keys(ENEMIES)) specs[id] = ENEMIES[id].spr;

// People and things that appear on maps and are not party members or enemies.
Object.assign(specs, {
  tare2: P(1, 12, { hair: 3, scarf: true }),
  bailiffnpc: P(9, 5, { wide: true, hat: 1, eyes: 1, mark: true }),
  auditornpc: P(1, 17, { wide: true, hat: 2, robe: true, eyes: 1, mark: true }),
  clerknpc: P(2, 15, { hat: 1, eyes: 1, mark: true }),
  grain: P(20, 21, { hair: 1, tool: 1 }),
  splice: P(20, 7, { hat: 2, wide: true }),
  dreg: P(20, 9, { hat: 1 }),
  kid: P(20, 8, { child: true }),
  kid2: P(1, 18, { child: true }),
  baker: P(20, 1, { hat: 1, wide: true }),
  cownpc: S('43 30 20 30 40 40 31 31', 1, 7, 'sp.3 e1:1'),
  stoneobj: S('00 00 20 30 30 30 20 00', 2, 3, 'sp.2'),
  crateobj: S('00 40 40 40 40 40 40 00', 7, 20, 'rim'),
  floatobj: S('20 30 30 20 10 00 10 00', 12, 1, 'rim'),
  reserve: S('00 30 40 40 40 40 30 00', 3, 8, 'rim'),
  item: S('00 00 10 20 20 10 00 00', 8, 1, 'core'),
  belt: S('00 00 00 40 40 00 00 00', 2, 1, 'alt'),
  kitenpc: S('10 20 30 40 30 20 10 10', 16, 22, 'core'),
  houseprop: S('10 20 30 40 30 30 30 30', 6, 7, 'e5:0'),
  ovenprop: S('20 30 30 30 30 30 30 00', 7, 6, 'e4:0 E5:0'),
  plumbobj: S('10 10 10 10 20 30 20 10', 2, 8, 's4'),
  page: S('00 30 30 30 30 30 30 00', 1, 3, 'alt'),
  weightobj: S('00 00 10 20 30 30 30 00', 1, 12, 'core'),
  hookprop: S('20 10 10 10 42 43 43 30', 17, 4, 's0'),
  emote: S('00 00 00 00 00 00 00 00', 1, 8, ''),
  cableobj: S('10 10 10 10 10 10 10 10', 9, 7, 'alt'),
  // The far side: dark solid copies, and the two Founder machines.
  househeap: S('10 20 30 40 30 30 30 30', 3, 24, 'e5:0'),
  remshop: P(3, 24, { hat: 1 }),
  remkid: P(3, 24, { child: true }),
  remcow: S('43 30 20 30 40 40 31 31', 3, 24, 'e1:1'),
  undernpc: S('40 41 41 40 42 42 40 40', 9, 8, 'rim'),
});

registerSprites(specs);
