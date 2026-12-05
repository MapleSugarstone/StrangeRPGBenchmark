// Content tests. Run with `npm test`. Every check prints a line, and a failure sets the exit code.
import fs from 'node:fs';
import path from 'node:path';
import { SCENES, SCRIPT_ERRORS, SPEAKERS, type Node } from '../story/script';
import { FIGHT, FIGHTS, QUICK, THING } from '../rules/fights';
import { NAMES, CARVINGS, ACCRETIONS } from '../rules/tuning';
import { ART, FAMILY_COL } from '../art/sprites';
import { wrap } from '../gfx/screen';
import { CH } from '../world/chapters';
import { G, fresh } from '../game';
import { TEXT_W } from '../ui/dialogue';

let failed = 0;
const problems: string[] = [];
function check(name: string, bad: string[]): void {
  if (bad.length) { failed++; problems.push(...bad.map((b) => `  ${name}: ${b}`)); }
  console.log(`${bad.length ? 'FAIL' : 'ok  '} ${name}${bad.length ? ` (${bad.length})` : ''}`);
}

type Say = Extract<Node, { t: 'say' }>;
const ids = Object.keys(SCENES);
const says = (id: string): Say[] => SCENES[id].filter((n) => n.t === 'say') as Say[];
const all: { id: string; n: Say }[] = [];
for (const id of ids) for (const n of says(id)) all.push({ id, n });
const at = (id: string): number => ids.indexOf(id);

check('script parses', SCRIPT_ERRORS);

// Every scene the code names exists, and every scene in the script is used.
const src = ['src/world/chapters.ts', 'src/world/field.ts', 'src/ui/dialogue.ts', 'src/ui/battleview.ts', 'src/ui/menus.ts', 'src/rules/battle.ts']
  .map((f) => fs.readFileSync(path.resolve(f), 'utf8')).join('\n');
const used = new Set<string>();
for (const m of src.matchAll(/'((?:c[1-6]|end|read|lose|wake|stood|camp)_[a-z0-9_]+)'/g)) used.add(m[1]);
for (let i = 1; i <= 8; i++) used.add(`c2_w${i}`);
for (let i = 1; i <= 4; i++) used.add(`c2_b${i}`);
for (let i = 1; i <= 6; i++) used.add(`lose_${i}`);
for (const e of ['door', 'walk', 'carry']) used.add(`end_${e}`);
for (const c of Object.keys(CARVINGS)) used.add(`read_${c}`);
for (const e of [1, 2, 4, 5]) used.add(`wake_${e}`);
['read_older', 'end_named', 'stood_words'].forEach((x) => used.add(x));
check('scenes the code names exist', [...used].filter((id) => !SCENES[id] && !/^read_(own|cup|ring|spiral|row|law|steps|tag|thorn|oath)$/.test(id) || (id.startsWith('read_') && !SCENES[id] && id !== 'read_own')).map((id) => `missing scene ${id}`));
check('every scene is used', ids.filter((id) => !used.has(id) && !id.startsWith('camp')).map((id) => `unused scene ${id}`));

// Commands refer to things that exist.
const cmdBad: string[] = [];
for (const id of ids) {
  const nodes = SCENES[id];
  const labels = new Set(nodes.filter((n) => n.t === 'label').map((n) => (n as { name: string }).name));
  for (const n of nodes) {
    if (n.t === 'choice') for (const o of n.opts) if (!labels.has(o.label)) cmdBad.push(`${id}: choice jumps to missing label ${o.label}`);
    if (n.t !== 'cmd') continue;
    const a = n.args;
    if (n.name === 'battle' && !FIGHT[a[0]]) cmdBad.push(`${id}: unknown fight ${a[0]}`);
    if (n.name === 'name' && a[0] !== 'bydeeds' && !NAMES[a[0]]) cmdBad.push(`${id}: unknown name ${a[0]}`);
    if (n.name === 'carve' && !CARVINGS[a[0]]) cmdBad.push(`${id}: unknown carving ${a[0]}`);
    if (n.name === 'goto' && !labels.has(a[0])) cmdBad.push(`${id}: goto missing label ${a[0]}`);
    if (n.name === 'if' && !labels.has(a[1])) cmdBad.push(`${id}: if missing label ${a[1]}`);
    if (n.name === 'chapter' && !CH[Number(a[0])]) cmdBad.push(`${id}: unknown chapter ${a[0]}`);
    if (['battle', 'name', 'carve', 'goto', 'if', 'chapter', 'flag', 'offer', 'grace', 'dread', 'pose', 'join', 'leave', 'fx', 'ending', 'readback', 'selfname', 'credits', 'end'].indexOf(n.name) < 0) cmdBad.push(`${id}: unknown command ${n.name}`);
  }
}
check('script commands', cmdBad);
check('speakers are known', all.filter(({ n }) => !n.who.startsWith('[') && SPEAKERS.indexOf(n.who) < 0).map(({ id, n }) => `${id}: ${n.who}`));
check('fights are all reachable from the script', FIGHTS.filter((f) => !ids.some((id) => SCENES[id].some((n) => n.t === 'cmd' && n.name === 'battle' && n.args[0] === f.id))).map((f) => f.id));

// Lines fit the box.
const fitBad: string[] = [];
for (const id of ids) for (const n of SCENES[id]) {
  if (n.t === 'say' && n.who !== 'MOUNTAIN') { const l = wrap(n.text.replace('{count}', '240,000').replace('{k}', '10,229'), TEXT_W, n.who === 'STONE' ? { gap: 2 } : undefined); if (l.length > 4) fitBad.push(`${id}: ${l.length} lines: ${n.text.slice(0, 40)}`); }
  if (n.t === 'hint') { const l = wrap('(' + n.text + ')', TEXT_W); if (l.length > 4) fitBad.push(`${id}: hint ${l.length} lines: ${n.text.slice(0, 40)}`); }
}
check('every line fits the box', fitBad);

// Voice rules from the bible.
const stoneBad: string[] = [];
for (const { id, n } of all.filter((x) => x.n.who === 'STONE')) {
  if (n.text.split(' ').length > 3) stoneBad.push(`${id}: more than three words: ${n.text}`);
  const bare = n.text.replace(/\{\w+\}/g, '');
  if (bare !== bare.toUpperCase()) stoneBad.push(`${id}: not capitals: ${n.text}`);
  if (n.text.includes('?') && at(id) < at('c4_take')) stoneBad.push(`${id}: a question before the notch: ${n.text}`);
}
check('the Stone: three words, capitals, no question before the notch', stoneBad);

const ice1 = all.filter((x) => x.n.who === 'ICE' && x.id.startsWith('c1_')).map((x) => x.n.text);
const ice6 = says('c6_ice').filter((n) => n.who === 'ICE').map((n) => n.text);
check('the Ice: every line shorter in chapter 1', ice1.filter((t, i) => i > 0 && t.length >= ice1[i - 1].length));
check('the Ice: every line longer in chapter 6', ice6.filter((t, i) => i > 0 && t.length <= ice6[i - 1].length));

const SUBJ = /^(I|We|You|He|She|They|It|I'm|I've|I'll|We're|We've|You're|You've|It's|He's|She's|They're)\b/;
const teleBad: string[] = [];
for (const { id, n } of all) {
  const quick = n.who === 'K' || n.who.startsWith('[');
  if (!quick || id.startsWith('c3_') || id === 'camp_one') continue;
  for (const sent of n.text.split(/(?<=[.!?])\s+/)) if (SUBJ.test(sent)) teleBad.push(`${id}: "${sent}"`);
}
check('the Quick drop their subjects outside chapter 3', teleBad);

const usLines = all.filter((x) => x.n.who === 'US');
const usBad = usLines.filter(({ n }) => { const p = n.text.split(' / '); return p.length === 2 && p[1].length >= p[0].length; }).map(({ id, n }) => `${id}: second voice is not shorter: ${n.text}`);
const single = usLines.filter(({ n }) => n.text.split(' / ').length !== 2);
if (single.length !== 1) usBad.push(`expected exactly one line with a single voice, found ${single.length}`);
check('Us: two voices, the second shorter, broken once', usBad);

check('the Count: every line starts with the count', all.filter((x) => x.n.who === 'COUNT' && !/^(\{count\}|0)\./.test(x.n.text)).map(({ id, n }) => `${id}: ${n.text}`));
check('the Count: invites once', all.filter((x) => x.n.who === 'COUNT' && /\b(come in|yes|welcome)\b/i.test(x.n.text) && x.n.text !== '0. Come in.').map(({ id, n }) => `${id}: ${n.text}`));
const againBad: string[] = [];
for (const id of ids) { const a = says(id).filter((n) => n.who === 'AGAIN'); if (a.length && id !== 'c6_again' && a[0].text !== 'Still falling?') againBad.push(`${id}: opens with "${a[0].text}"`); }
if (says('c6_again').some((n) => n.text === 'Still falling?')) againBad.push('c6_again: must not ask');
check('Again: opens each pass with the question, except the last', againBad);
const mt = all.filter((x) => x.n.who === 'MOUNTAIN').map((x) => x.n.text);
const mtBad = mt.filter((t) => t !== t.toUpperCase() || (t.split(' ').length > 1 && t !== 'QUICK ONE.'));
const words = mt.join(' ').split(' ').length;
if (words !== 14) mtBad.push(`the Mountain says ${words} words, not 14`);
check('the Mountain: one word at a time, fourteen in all', mtBad);
check('the Stood: one word a box', all.filter((x) => (x.n.who === 'STOOD' || (x.n.who === 'LEE' && x.id === 'c6_lee') || x.id === 'c3_kingstood') && x.n.text.split(' ').length > 1).map(({ id, n }) => `${id}: ${n.text}`));
check('the Seated: no verb of motion until the end', all.filter((x) => x.n.who === 'SEATED' && x.id !== 'c6_start' && /\b(go|goes|going|went|come|comes|came|walk|walks|walked|leave|leaves|move|moved|run|carry|carried|brought|bring)\b/i.test(x.n.text)).map(({ id, n }) => `${id}: ${n.text}`));

const BANNED = /whisper|\becho|shimmer|tapestry|testament|journey|destiny|ancient|darkness|—|–|;|it's not|not just/i;
check('no banned words or marks', all.filter((x) => BANNED.test(x.n.text)).map(({ id, n }) => `${id}: ${n.text}`));

// Data.
const dataBad: string[] = [];
for (const f of FIGHTS) {
  for (const l of f.lines) if (!QUICK[l.t]) dataBad.push(`${f.id}: unknown family ${l.t}`);
  for (const t of f.things) if (!THING[t]) dataBad.push(`${f.id}: unknown thing ${t}`);
  if (f.loot && !ACCRETIONS[f.loot]) dataBad.push(`${f.id}: unknown loot ${f.loot}`);
  if (f.winOn && f.things.indexOf(f.winOn) < 0) dataBad.push(`${f.id}: winOn ${f.winOn} is not in the fight`);
}
for (const [id, q] of Object.entries(QUICK)) if (!FAMILY_COL[q.spr] && !ART[q.spr]) dataBad.push(`family ${id}: no sprite ${q.spr}`);
for (const [id, t] of Object.entries(THING)) if (!ART[t.spr]) dataBad.push(`thing ${id}: no sprite ${t.spr}`);
for (const id of Object.keys(CARVINGS)) if (!ART[`c_${id}`]) dataBad.push(`carving ${id}: no glyph`);
check('fight and art data', dataBad);

// Maps: rows line up, the start is open, and the way out can be reached when every timed obstacle is open.
const mapBad: string[] = [];
const OPEN = '.,:^-_=+cgnLTGXb~';
const goals: Record<number, [string, number, number][]> = { 1: [['valley', 9, 1]], 2: [['moor', 14, 1]], 4: [['climb', 9, 3]], 6: [['descent', 9, 55]] };
for (const n of [1, 2, 3, 4, 5, 6]) {
  const c = CH[n];
  G.s = fresh();
  G.s.ch = n;
  for (const m of Object.values(c.maps)) {
    if (m.rows.some((r) => r.length !== m.w)) mapBad.push(`chapter ${n} ${m.id}: rows differ in width`);
  }
  const m0 = c.maps[c.startMap];
  if (OPEN.indexOf(m0.rows[c.start[1]][c.start[0]]) < 0) mapBad.push(`chapter ${n}: the start tile is not open`);
  for (const [mapId, gx, gy] of goals[n] ?? []) {
    const m = c.maps[mapId];
    const seen = new Set<number>([c.start[1] * m.w + c.start[0]]);
    const q: [number, number][] = [c.start];
    while (q.length) {
      const [x, y] = q.shift()!;
      for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= m.w || ny >= m.h || seen.has(ny * m.w + nx) || OPEN.indexOf(m.rows[ny][nx]) < 0) continue;
        seen.add(ny * m.w + nx);
        q.push([nx, ny]);
      }
    }
    if (!seen.has(gy * m.w + gx)) mapBad.push(`chapter ${n} ${mapId}: cannot reach ${gx},${gy}`);
  }
}
check('maps', mapBad);

if (problems.length) console.log('\n' + problems.join('\n'));
console.log(failed ? `\n${failed} checks failed.` : '\nAll checks passed.');
process.exitCode = failed ? 1 : 0;
