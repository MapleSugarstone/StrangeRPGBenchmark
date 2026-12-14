// Walks every menu page, the shop, and a fight by key presses, and saves a screenshot of each.
// Usage: node tests/ui.test.ts [shot dir]
import { Driver } from '../tools/driver.ts';
import { MenuScene } from '../src/game/ui/menu.ts';
import { ShopScene } from '../src/game/ui/shop.ts';
import { TitleScene } from '../src/game/ui/title.ts';
import { BattleScene } from '../src/game/ui/battle.ts';
import { addMember } from '../src/game/party.ts';

const dir = process.argv[2] ?? 'shots';
const d = new Driver(dir);
let fails = 0;
const check = (ok: boolean, what: string): void => { if (!ok) { fails++; console.log('FAIL: ' + what); } };

// Title screen: start file 1, come back, see it listed.
d.app.onTitle?.();
d.step(5);
d.shot('ui-title');
check(d.app.top instanceof TitleScene, 'title is up');
d.tap('a');
d.settle();
check(!!d.field, 'a new game starts from the title');
check(d.app.slot === 1, 'file 1 is in use');

// Give the save something to show on every page.
const s = d.app.save;
addMember(s, 'dram', 5);
addMember(s, 'ounce', 5);
addMember(s, 'loft', 5);
s.gear = { hook: 1, mallet: 1, apron: 2, pebble: 1, catbell: 1 };
s.inv = { broth: 3, stew: 1, sandbag: 2, knife: 1 };
s.keepsakes = ['plumb', 'ladle', 'ropeend'];
s.keepsake = 'plumb';
s.seen = { mote: 1, sinker: 1, lead: 1, bailiff: 1, hound: 1 };
s.grains = 240;
s.party.tare.hp = 12;
d.f.followers();

// Menu pages.
d.tap('b');
d.step(2);
check(d.app.top instanceof MenuScene, 'X opens the menu');
d.shot('ui-menu-main');
const page = (downs: number, name: string, inside: () => void): void => {
  for (let i = 0; i < downs; i++) d.tap('down');
  d.tap('a');
  d.step(2);
  d.shot('ui-menu-' + name);
  inside();
  for (let i = 0; i < 4 && (d.app.top as unknown as { page: string }).page !== 'main'; i++) d.tap('b');
  for (let i = 0; i < 8; i++) d.tap('up');
  // The cursor wraps, so return it to the first row by a known count.
  const st = (d.app.top as unknown as { st: Record<string, { sel: number }> }).st.main;
  while (st.sel !== 0) d.tap('down');
};
page(0, 'party', () => { d.tap('down'); d.tap('down'); d.tap('down'); d.tap('a'); d.step(2); check(s.active.includes('ounce'), 'party page swaps a member in'); });
page(1, 'gear', () => { d.tap('a'); d.step(1); d.tap('a'); d.step(1); d.shot('ui-menu-gearpick'); d.tap('down'); d.tap('a'); d.step(1); check(s.party.tare.load === 'hook' || s.party.tare.load === 'mallet', 'gear page equips a load'); });
page(3, 'skills', () => { d.tap('a'); d.step(1); d.tap('down'); d.shot('ui-menu-skills2'); });
page(4, 'items', () => { const hp = s.party.tare.hp; d.tap('a'); d.step(1); d.tap('a'); d.step(1); check(s.party.tare.hp > hp, 'broth heals from the menu'); });
page(5, 'keepsake', () => { d.tap('down'); d.tap('a'); check(s.keepsake === 'ladle', 'keepsake page changes the keepsake'); });
page(7, 'ledger', () => { d.tap('down'); d.tap('down'); d.shot('ui-menu-ledger2'); });
page(8, 'rules', () => { d.tap('down'); d.tap('down'); d.shot('ui-menu-rules2'); });
page(9, 'page', () => { /* read only */ });
s.knots = ['reef', 'fist', 'anchor'];
s.tied = ['reef', 'fist'];
page(2, 'line', () => {
  d.tap('down'); d.tap('down'); d.tap('a');
  check(!s.tied.includes('anchor'), 'a full line refuses a third knot');
  d.tap('up'); d.tap('a'); d.tap('down'); d.tap('a');
  check(s.tied.includes('anchor') && !s.tied.includes('fist'), 'the line page unties one knot and ties another');
  d.shot('ui-menu-line');
});
d.tap('b');
d.step(2);
check(d.app.top === d.field, 'X closes the menu');

// Shop.
d.app.push(new ShopScene(d.app, 'knot'));
d.step(2);
d.shot('ui-shop-buy');
const before = s.grains;
d.tap('a');
d.step(2);
d.shot('ui-shop-who');
d.tap('down');
d.tap('a');
d.step(2);
check(s.grains < before, 'buying costs grains');
check(s.party.tare.load === 'marlin' || Object.values(s.party).some((m) => m.load === 'marlin'), 'bought gear goes on a member');
d.tap('b');
d.tap('down');
d.tap('a');
d.step(2);
d.shot('ui-shop-sell');
d.tap('b');
d.tap('b');
d.step(2);
check(d.app.top === d.field, 'the shop closes');

// A fight with a rope, driven through the command list and the target cursor.
d.menuFights = true;
d.battleShots.push('ui-fight-cmd');
d.targetShot = 'ui-fight-target';
d.f.fight('f2c', false);
for (let i = 0; i < 20000 && !(d.app.top instanceof BattleScene); i++) d.step(1);
check(d.app.top instanceof BattleScene, 'a fight starts');
d.settle();
check((s.stats.wins ?? 0) >= 1, 'a fight driven through the menus is won');
check(!!d.app.peek(1), 'the game saves after a fight');

// Losing: the party only braces until it falls. Then try again, lose again, and go to the title.
function untilLost(weaken: boolean): BattleScene {
  for (let i = 0; i < 400000; i++) {
    const top = d.app.top;
    if (!(top instanceof BattleScene)) { d.step(1); continue; }
    if (top.phase === 'lost') { d.app.input.release('b'); d.step(2); return top; }
    if (weaken) for (const u of top.b.units) if (u.side === 0 && u.hp > 1) u.hp = 1;
    if (top.phase === 'tips') d.tap('a');
    else if (top.phase === 'cmd') (top as unknown as { finish(a: { s: string; t: number[] }): void }).finish({ s: 'brace', t: [top.b.actor] });
    else { d.app.input.press('b'); d.step(1); }
  }
  throw new Error('the fight never ended');
}
const before2 = JSON.stringify(d.app.save.party);
d.f.fight('s2c', true);
let lostScene = untilLost(true);
d.shot('ui-fight-lost');
d.tap('a');
d.step(3);
check(d.app.top === lostScene && lostScene.phase !== 'lost', 'Try again restarts the fight');
check(d.app.save.party.tare.hp >= JSON.parse(before2).tare.hp, 'a retry starts rested');
lostScene = untilLost(true);
d.tap('down');
d.tap('a');
d.step(5);
check(d.app.top instanceof TitleScene, 'To the title leaves the fight');

// Continue from the title: the saved file opens on the field with no opening scene.
d.tap('a');
d.step(30);
check(!!d.field && !d.field.busy, 'a saved file continues on the field');
check(d.app.save.roster.includes('dram'), 'the saved party comes back');

console.log(fails ? fails + ' interface checks failed' : 'interface ok');
if (fails) process.exit(1);
