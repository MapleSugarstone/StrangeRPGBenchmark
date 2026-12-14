// Checks every reference in the game data, so a typo fails here and not three hours into a playthrough.
// Usage: node tests/content.test.ts
import { wrap } from '../src/core/font.ts';
import { AREAS, CHARS, ENC, ENEMIES, GEAR, ITEMS, KEEPSAKES, SHOPS, SKILLS, Z } from '../src/game/data/index.ts';
import { MAPS, SCENES, SPEAKERS } from '../src/game/data/world.ts';
import { loadMap, pointOf } from '../src/game/world/map.ts';
import { cond } from '../src/game/world/script.ts';
import { newSave } from '../src/game/party.ts';
import { GENS } from '../src/gfx/tiles.ts';
import { KNOTS } from '../src/game/data/knots.ts';
import { ERRANDS } from '../src/game/data/errands.ts';
import { LOOKS } from '../src/game/data/looks.ts';
import { OFFERS } from '../src/game/data/offers.ts';
import { TRACKS } from '../src/audio/score.ts';
import { SHAFTS } from '../src/game/sounding.ts';
import { hasSprite } from '../src/gfx/sprites.ts';

const errs: string[] = [];
const warns: string[] = [];
const err = (s: string): void => { errs.push(s); };

const CMDS = new Set([
  'walk', 'step', 'alt', 'dark', 'waitall', 'wait', 'face', 'emote', 'set', 'add', 'once', 'stop', 'run', 'give', 'gear', 'grains',
  'keepsake', 'losekeep', 'take', 'join', 'leave', 'uncharm', 'knot', 'page', 'active', 'battle', 'tip', 'map', 'card', 'float', 'drop', 'hide',
  'show', 'solid', 'shake', 'flash', 'sfx', 'music', 'choice', 'shop', 'pay', 'rest', 'save', 'ch', 'cam', 'camback', 'tile', 'spr', 'name',
  'note', 'look', 'title', 'ending', 'tie', 'sound',
]);

const save = newSave();
const tryCond = (c: string | undefined, where: string): void => { try { cond(save, c); } catch (e) { err(where + ': ' + (e as Error).message); } };

// Maps
const loaded: Record<string, ReturnType<typeof loadMap>> = {};
for (const id of Object.keys(MAPS)) {
  const def = MAPS[id];
  let m;
  try { m = loadMap(def); } catch (e) { err('map ' + id + ': ' + (e as Error).message); continue; }
  loaded[id] = m;
  for (const ch of Object.keys(m.legend)) if (!GENS[m.legend[ch].gen]) err(`map ${id}: tile ${ch} uses unknown generator ${m.legend[ch].gen}`);
  for (const k of Object.keys(def.under ?? {})) if (!m.legend[(def.under as Record<string, string>)[k]]) err(`map ${id}: under ${k} names unknown tile`);
  for (const a of def.actors ?? []) {
    if (!pointOf(m, a.at)) err(`map ${id}: actor ${a.id} stands at missing point ${a.at}`);
    if (a.talk && !SCENES[a.talk]) err(`map ${id}: actor ${a.id} runs missing scene ${a.talk}`);
    if (!a.spr.startsWith('folk:') && !hasSprite(a.spr)) err(`map ${id}: actor ${a.id} uses missing sprite ${a.spr}`);
    tryCond(a.if, `map ${id} actor ${a.id}`);
  }
  for (const [kind, table] of [['trigger', def.triggers], ['sign', def.signs], ['use', def.use]] as const) {
    for (const ch of Object.keys(table ?? {})) {
      if (!m.pts[ch]) err(`map ${id}: ${kind} at missing point ${ch}`);
      const [scene, c] = (table as Record<string, string>)[ch].split('?');
      if (!SCENES[scene]) err(`map ${id}: ${kind} ${ch} runs missing scene ${scene}`);
      tryCond(c, `map ${id} ${kind} ${ch}`);
    }
  }
  for (const ch of Object.keys(def.chests ?? {})) {
    if (!m.pts[ch]) err(`map ${id}: chest at missing point ${ch}`);
    const [kind, what] = (def.chests as Record<string, string>)[ch].split(':');
    if (kind === 'item' && !ITEMS[what]) err(`map ${id}: chest holds missing item ${what}`);
    if (kind === 'gear' && !GEAR[what]) err(`map ${id}: chest holds missing gear ${what}`);
    if (kind === 'keepsake' && !KEEPSAKES[what]) err(`map ${id}: chest holds missing keepsake ${what}`);
  }
  if (def.area && !AREAS[def.area]) err(`map ${id}: missing encounter table ${def.area}`);
  if (def.zone && !Z[def.zone]) err(`map ${id}: missing zone ${def.zone}`);
  if (def.enter && !SCENES[def.enter]) err(`map ${id}: missing enter scene ${def.enter}`);
  const w0 = def.rows[0].length;
  if (def.rows.some((r) => r.length > w0 + 3 || r.length < w0 - 12)) warns.push(`map ${id}: rows differ a lot in width`);
}
for (const id of Object.keys(MAPS)) {
  const def = MAPS[id];
  for (const ch of Object.keys(def.exits ?? {})) {
    if (!loaded[id]?.pts[ch]) err(`map ${id}: exit at missing point ${ch}`);
    const [dest, c] = (def.exits as Record<string, string>)[ch].split('?');
    const [map, point] = dest.split(':');
    if (!loaded[map]) err(`map ${id}: exit ${ch} goes to missing map ${map}`);
    else if (!pointOf(loaded[map], point)) err(`map ${id}: exit ${ch} goes to missing point ${map}:${point}`);
    tryCond(c, `map ${id} exit ${ch}`);
  }
}

// Scenes
let lines = 0, longest = 0;
for (const id of Object.keys(SCENES)) {
  for (const op of SCENES[id]) {
    if (op.o === 'jf') tryCond(op.cond, 'scene ' + id);
    if (op.o === 'say') {
      lines++;
      longest = Math.max(longest, op.text.length);
      if (op.who && !SPEAKERS[op.who]) err(`scene ${id}: speaker ${op.who} has no name entry`);
      const n = wrap(op.text, 146).length;
      if (n > 6) err(`scene ${id}: line needs ${n} rows: ${op.text.slice(0, 40)}`);
      if (/[—–;]/.test(op.text)) err(`scene ${id}: dash or semicolon in: ${op.text.slice(0, 40)}`);
    }
    if (op.o !== 'cmd') continue;
    const a = op.a;
    if (!CMDS.has(op.c)) err(`scene ${id}: unknown command @${op.c}`);
    if (op.c === 'battle' && !ENC[a[0]]) err(`scene ${id}: missing encounter ${a[0]}`);
    if (op.c === 'map') {
      if (!loaded[a[0]]) err(`scene ${id}: @map to missing map ${a[0]}`);
      else if (a[1] !== '@' && !pointOf(loaded[a[0]], a[1])) err(`scene ${id}: @map to missing point ${a[0]}:${a[1]}`);
    }
    if (op.c === 'shop' && !SHOPS[a[0]]) err(`scene ${id}: missing shop ${a[0]}`);
    if (op.c === 'give' && !ITEMS[a[0]]) err(`scene ${id}: missing item ${a[0]}`);
    if (op.c === 'gear' && !GEAR[a[0]]) err(`scene ${id}: missing gear ${a[0]}`);
    if ((op.c === 'keepsake' || op.c === 'losekeep') && !KEEPSAKES[a[0]]) err(`scene ${id}: missing keepsake ${a[0]}`);
    if ((op.c === 'join' || op.c === 'leave' || op.c === 'active') && !CHARS[a[0]]) err(`scene ${id}: missing character ${a[0]}`);
    if (op.c === 'run' && !SCENES[a[0]]) err(`scene ${id}: runs missing scene ${a[0]}`);
    if (op.c === 'knot' && !KNOTS[a[0]]) err(`scene ${id}: missing knot ${a[0]}`);
    if (op.c === 'tip' && wrap(op.raw, 148).length > 5) err(`scene ${id}: tip too long: ${op.raw.slice(0, 40)}`);
  }
}

// Dead ends: with empty hands a current carries Tare one way. From every tile Tare can reach that way,
// an exit or an endless source of stones must still be in reach, or a save made there is stuck for good.
{
  const arrive: Record<string, Set<string>> = {};
  const note = (map: string, point: string): void => { (arrive[map] ??= new Set()).add(point); };
  for (const id of Object.keys(MAPS)) for (const ch of Object.keys(MAPS[id].exits ?? {})) {
    const [map, point] = (MAPS[id].exits as Record<string, string>)[ch].split('?')[0].split(':');
    note(map, point);
    note(id, ch);
  }
  for (const id of Object.keys(SCENES)) for (const op of SCENES[id]) if (op.o === 'cmd' && op.c === 'map' && op.a[1] !== '@') note(op.a[0], op.a[1]);
  const WDIR: Record<string, [number, number]> = { windd: [0, 1], windu: [0, -1], windl: [-1, 0], windr: [1, 0] };
  for (const id of Object.keys(loaded)) {
    const m = loaded[id];
    const open = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < m.w && y < m.h && !m.tiles[y * m.w + x].solid;
    const next = (k: number): number[] => {
      const x = k % m.w, y = (k - x) / m.w;
      const t = m.tiles[k];
      const w = t.kind === 'wind' ? WDIR[t.gen] : undefined;
      if (w && open(x + w[0], y + w[1])) return [(y + w[1]) * m.w + x + w[0]];
      const out: number[] = [];
      for (const [dx, dy] of [[0, 1], [0, -1], [-1, 0], [1, 0]]) if (open(x + dx, y + dy)) out.push((y + dy) * m.w + x + dx);
      return out;
    };
    const goal = new Set<number>();
    for (const ch of Object.keys(m.def.exits ?? {})) for (const p of m.pts[ch] ?? []) goal.add(p.y * m.w + p.x);
    m.tiles.forEach((t, k) => {
      if (t.kind !== 'pile' && t.kind !== 'loan') return;
      const x = k % m.w, y = (k - x) / m.w;
      for (const [dx, dy] of [[0, 1], [0, -1], [-1, 0], [1, 0]]) if (open(x + dx, y + dy)) goal.add((y + dy) * m.w + x + dx);
    });
    if (!goal.size) continue;
    const reach = new Set<number>();
    const q: number[] = [];
    for (const pt of arrive[id] ?? []) { const p = pointOf(m, pt); if (p) { reach.add(p.y * m.w + p.x); q.push(p.y * m.w + p.x); } }
    for (let h = 0; h < q.length; h++) for (const n of next(q[h])) if (!reach.has(n)) { reach.add(n); q.push(n); }
    // Tiles that can get to a goal: repeat until nothing changes. Maps are small.
    const ok = new Set<number>(goal);
    for (let changed = true; changed;) {
      changed = false;
      for (const k of reach) if (!ok.has(k) && next(k).some((n) => ok.has(n))) { ok.add(k); changed = true; }
    }
    const stuck = [...reach].filter((k) => !ok.has(k));
    if (stuck.length) err(`map ${id}: ${stuck.length} tiles are dead ends with empty hands, such as (${stuck[0] % m.w},${Math.floor(stuck[0] / m.w)})`);
  }
}

// Knots, errands, and the things Tare can look at
{
  const given = new Set<string>();
  for (const id of Object.keys(SCENES)) for (const op of SCENES[id]) if (op.o === 'cmd' && op.c === 'knot') given.add(op.a[0]);
  const posted = new Set<string>();
  for (const id of Object.keys(SCENES)) for (const op of SCENES[id]) if (op.o === 'cmd' && op.c === 'sound') posted.add(op.a[0]);
  for (const sh of Object.values(SHAFTS)) {
    if (!posted.has(sh.id)) err(`shaft ${sh.id}: no scene opens it`);
    for (const p of sh.pay) if (p.startsWith('knot:')) given.add(p.slice(5));
  }
  for (const k of Object.keys(KNOTS)) {
    if (!given.has(k)) err(`knot ${k}: no scene gives it`);
    if (wrap(KNOTS[k].desc, 152).length > 3) err(`knot ${k}: description too long`);
  }
  for (const e of ERRANDS) {
    tryCond(e.start, 'errand ' + e.id);
    tryCond(e.done, 'errand ' + e.id);
    if (wrap(e.text, 152).length > 7 || wrap(e.after, 152).length > 7) err(`errand ${e.id}: text too long`);
  }
  const gens = new Set<string>();
  for (const id of Object.keys(loaded)) for (const ch of Object.keys(loaded[id].legend)) gens.add(id + ':' + loaded[id].legend[ch].gen).add(loaded[id].legend[ch].gen);
  for (const key of Object.keys(LOOKS)) {
    if (!gens.has(key)) err(`look ${key}: no map has that tile`);
    for (const l of LOOKS[key]) {
      if (l[0] === '@') { if (!SCENES[l.slice(1)]) err(`look ${key}: missing scene ${l.slice(1)}`); }
      else if (wrap(l, 146).length > 6) err(`look ${key}: line too long`);
    }
  }
  for (const id of Object.keys(OFFERS)) {
    const o = OFFERS[id];
    if (wrap(o.yesNote, 148).length > 3 || wrap(o.noNote, 148).length > 3) err(`terms ${id}: note too long`);
  }
}

// Sounding: every shaft a scene opens exists, and what its marks pay is something the game can give
for (const id of Object.keys(SCENES)) for (const op of SCENES[id]) if (op.o === 'cmd' && op.c === 'sound' && !SHAFTS[op.a[0]]) err(`scene ${id}: no shaft ${op.a[0]}`);
for (const sh of Object.values(SHAFTS)) for (const p of sh.pay) {
  const [k, v] = p.split(':');
  if (!((k === 'item' && ITEMS[v]) || (k === 'gear' && GEAR[v]) || k === 'grains' || (k === 'knot' && KNOTS[v]))) err(`shaft ${sh.id}: cannot pay ${p}`);
}

// Music: every track a map or a fight asks for exists
for (const id of Object.keys(MAPS)) { const m = MAPS[id].music; if (m && !TRACKS[m]) err(`map ${id}: missing track ${m}`); }
for (const id of Object.keys(ENC)) { const m = ENC[id].music; if (m && !TRACKS[m]) err(`encounter ${id}: missing track ${m}`); }
for (const m of ['title', 'battle', 'boss']) if (!TRACKS[m]) err(`missing track ${m}`);

// Battle data
for (const id of Object.keys(ENC)) for (const f of ENC[id].foes) if (!ENEMIES[f]) err(`encounter ${id}: missing enemy ${f}`);
for (const a of Object.keys(AREAS)) for (const e of AREAS[a]) if (!ENC[e]) err(`area ${a}: missing encounter ${e}`);
for (const id of Object.keys(ENEMIES)) {
  const e = ENEMIES[id];
  for (const s of [...e.skills, ...(e.pat ?? []).flatMap((p) => p.split('|'))]) if (!SKILLS[s]) err(`enemy ${id}: missing skill ${s}`);
  for (const [item] of e.drop ?? []) if (!ITEMS[item]) err(`enemy ${id}: drops missing item ${item}`);
  if (wrap(e.entry, 70).length > 7) err(`enemy ${id}: ledger entry too long`);
}
for (const id of Object.keys(CHARS)) for (const [, s] of CHARS[id].learn) if (!SKILLS[s]) err(`character ${id}: learns missing skill ${s}`);
for (const id of Object.keys(KEEPSAKES)) if (!SKILLS[KEEPSAKES[id].skill]) err(`keepsake ${id}: missing skill`);
for (const id of Object.keys(SHOPS)) {
  for (const g of SHOPS[id].gear) if (!GEAR[g]) err(`shop ${id}: missing gear ${g}`);
  for (const i of SHOPS[id].items) if (!ITEMS[i]) err(`shop ${id}: missing item ${i}`);
}
for (const id of Object.keys(SKILLS)) {
  const s = SKILLS[id];
  if (!id.startsWith('e_') && wrap(s.desc, 74).length > 8) err(`skill ${id}: description too long`);
}

console.log(`${Object.keys(MAPS).length} maps, ${Object.keys(SCENES).length} scenes, ${lines} lines of dialogue (longest ${longest} characters)`);
for (const w of warns) console.log('warn: ' + w);
if (errs.length) { for (const e of errs) console.log('FAIL: ' + e); process.exit(1); }
console.log('content ok');
