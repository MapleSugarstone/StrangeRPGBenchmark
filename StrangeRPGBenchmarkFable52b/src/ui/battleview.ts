// Draws a fight and takes the player's choices. The rules live in rules/battle.ts.
import { G, fmt, level, againIn, keeperNo, type Flow } from '../game';
import { C, W, fb, cls, rect, rectD, box, px, spr, text, textC, textR, textW, wrap, grab, dissolve, put, dith } from '../gfx/screen';
import { art, quickSprite, stoodSprite, stoneLook, FAMILY_COL, FAMILY_ERA } from '../art/sprites';
import { hit, ok, back, down, eat } from '../core/input';
import { sfx, music } from '../core/audio';
import { hint, playScene, type BattleResult } from './dialogue';
import {
  start, run, act, legal, enemies, members, stoodOf, partyStood, keeperOf, stone, fallEstimate, upcoming, agesIn, quickenCost, carveCost, guarding,
  type Battle, type Unit, type Action, type Ev, type Loadout,
} from '../rules/battle';
import { FIGHT, QUICK } from '../rules/fights';
import { choose, chooseDeep, type Profile } from '../rules/policy';
import { T, CARVINGS, LESSONS, TRADITIONS, STAGE_NAME, type Tradition, type DmgType } from '../rules/tuning';

interface Disp { mass: number; alive: boolean; stage: number; vis: boolean; held: boolean; flash: number }
interface Float { id: number; s: string; c: number; f: number }
interface Item { label: string; note: string; why?: string; action?: Action; pick?: 'enemy' | 'line' | 'quick' | 'seal'; make?: (t: number) => Action; sub?: () => Item[]; rec?: number; free?: boolean; off?: boolean }

let B: Battle;
let disp: Disp[] = [];
let floats: Float[] = [];
let logText = '';
let logT = 0;
let dAwe = 0, dCover = 0, dCount = 0;
let dMeter: Record<string, number> = {};
let active = -1;
let cursor = -1;
let preview = 0;
let menuItems: Item[] = [];
let menuCur = 0;
let menuTitle = '';
let infoLines: string[] = [];
const lastPick: Record<string, number> = {};

const TYPE_COL: Record<DmgType, number> = { crush: C.G, cut: C.W, rot: C.L, cold: C.I, burn: C.E, true: C.W };

function sync(): void {
  disp = B.units.map((u, i) => ({ mass: u.mass, alive: u.alive, stage: u.stage, vis: true, held: u.held, flash: disp[i]?.flash ?? 0 }));
  dAwe = B.awe; dCover = B.cover; dCount = B.countN;
  dMeter = {};
  for (const k of Object.keys(B.meters)) dMeter[k] = B.meters[k].v;
}

/** Where each unit stands on the screen. */
function place(u: Unit): [number, number] {
  if (u.side === 0) {
    if (u.kind === 'stone') return [26, 60];
    if (u.kind === 'keeper') return [46, 46];
    if (u.kind === 'us') return [46, 74];
    if (u.kind === 'count') return [8, 46];
    const mine = B.units.filter((x) => x.kind === 'stood' && x.side === 0 && x.alive);
    return [6 + mine.indexOf(u) * 10, 84];
  }
  const lines = B.lines.filter((l) => l.side === 1);
  const things = B.units.filter((x) => x.side === 1 && x.kind === 'thing' && !x.passive);
  const rowsY = things.length ? [90, 36, 62] : [40, 64, 88];
  if (u.kind === 'quick' || u.kind === 'stood') {
    const li = Math.max(0, lines.findIndex((l) => l.id === u.line));
    const y = rowsY[li % 3];
    if (u.kind === 'quick') return [108, y];
    const st = B.units.filter((x) => x.kind === 'stood' && x.line === u.line && x.alive);
    return [122 + Math.max(0, st.indexOf(u)) * 10, y];
  }
  const big = things.find((x) => x.big > 1);
  if (u.big > 1 || u.passive) return u.big >= 3 ? [112, 40] : [116, 50];
  const small = things.filter((x) => x.big <= 1 && x.alive);
  const slots: [number, number][] = big ? [[98, 40], [142, 40], [98, 70], [142, 70], [120, 34], [120, 74]] : [[110, 40], [132, 52], [110, 64], [132, 76], [146, 40], [146, 64]];
  return slots[Math.max(0, small.indexOf(u)) % slots.length];
}

function drawUnit(u: Unit, d: Disp): void {
  if (!d.vis) return;
  const [x, y] = place(u);
  if (!d.alive && d.flash <= 0) return;
  const blink = d.flash > 0 && (d.flash & 2) === 0;
  const lvl = u.inert ? 6 : d.held ? 7 : undefined;
  if (u.kind === 'stone') {
    const s = G.s;
    const look = stoneLook({ jagged: s.ch === 1 && !s.seen.c1_head, small: !!s.flags.small, lichen: s.us, cut: !!s.flags.cut, rust: B.def.id === 'rust', band: s.worn.indexOf('bands') >= 0 });
    spr(look.base.s, x, y, blink ? C.W : look.base.c[0], blink ? C.W : look.base.c[1]);
    if (!blink) for (const o of look.over) spr(o.s, x, y, o.c[0], o.c[1]);
    if (guarding(B, u)) spr(art('i_guard').s, x - 10, y, C.G, C.W);
    if (u.shield > 0) spr(art('i_seal').s, x - 10, y - 9, C.C, C.W);
  } else if (u.kind === 'stood') {
    spr(stoodSprite(u.id + 3, 0), x, y, blink ? C.W : C.G, u.side === 0 ? C.W : C.O, lvl !== undefined ? { level: lvl } : undefined);
  } else if (u.kind === 'quick' || u.kind === 'keeper') {
    const key = u.kind === 'keeper' ? (B.def.quickTime ? 'one' : 'keeper') : u.spr;
    if (key === 'one') { const g = art('one'); spr(g.s, x, y, blink ? C.W : g.c[0], g.c[1], { flip: false }); } else if (FAMILY_COL[key]) {
      const col = FAMILY_COL[key];
      spr(quickSprite(FAMILY_ERA[key] ?? 1, u.ageless ? 1 : d.stage, u.gen + u.id), x, y, blink ? C.W : col[0], blink ? C.W : col[1], { flip: u.side === 1, level: lvl ?? (!u.ageless && d.stage === 0 ? 13 : 16) });
    } else { const g = art(key); spr(g.s, x, y, blink ? C.W : g.c[0], blink ? C.W : g.c[1], { flip: u.side === 1 }); }
  } else {
    const g = art(u.spr);
    const n = Math.max(1, u.big);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) spr(g.s, x + i * 8, y + j * 8, blink ? C.W : g.c[0], blink ? C.W : g.c[1], { flip: (i + j) % 2 === 1, level: lvl });
  }
  if (!d.alive) return;
  const w = u.big > 1 ? u.big * 8 : 8;
  if (u.kind !== 'stood' && !u.passive) {
    const yy = y + (u.big > 1 ? u.big * 8 : 8) + 1;
    rect(x, yy, w, 1, C.D);
    rect(x, yy, Math.max(0, Math.round((w * Math.max(0, d.mass)) / u.max)), 1, u.side === 0 ? C.M : C.R);
  }
  if (u.side === 1 && u.kind === 'quick') {
    const L = B.lines[u.line];
    for (let i = 0; i < Math.min(5, L.heirs); i++) rect(x + i * 2, y - 3, 1, 2, C.S);
    // What this heir resists: the type's icon, struck through.
    let rxp = x - 10;
    for (const t of Object.keys(L.resist) as DmgType[]) {
      const g = art(`i_${t}`);
      spr(g.s, rxp, y, g.c[0], g.c[1]);
      for (let k = 0; k < 8; k++) px(rxp + 7 - k, y + k, C.R);
      rxp -= 9;
    }
  }
  if (u.intent && (G.frame >> 3) & 1) text('!', x + w, y - 1, C.Y);
}

function timeline(): void {
  rect(0, 12, W, 17, C.K);
  for (let t = 0; t <= 150; t += 10) { px(5 + t, 28, t % 50 === 0 ? C.G : C.D); if (t % 50 === 0) px(5 + t, 27, C.G); }
  rect(5, 12, 1, 16, C.D);
  for (const c of upcoming(B, 14)) {
    const dx = Math.round(c.t - B.t);
    if (dx > 148) continue;
    const x = 2 + Math.max(0, dx);
    if (c.id < 0) { text(c.label[0], x + 1, 13, c.label === 'SURGE' ? C.B : C.I); rect(x + 3, 21, 1, 7, C.D); continue; }
    const u = B.units[c.id];
    const y = u.side === 0 ? 12 : 20;
    if (u.kind === 'stone') { const g = art('stone_s'); spr(g.s, x, y - 1, C.G, C.W); } else if (u.side === 0) rect(x + 2, y + 2, 4, 4, u.kind === 'keeper' ? C.W : u.kind === 'us' ? C.L : C.Y);
    else rect(x + 2, y + 2, 4, 4, u.intent ? C.Y : C.R);
    if (c.id === cursor) box(x + 1, y + 1, 6, 6, C.W);
  }
  if (preview > 0) { const x = 2 + Math.min(148, Math.round(preview)); box(x + 1, 13, 6, 6, (G.frame >> 3) & 1 ? C.W : C.D); }
}

export function drawBattle(): void {
  const s = G.s;
  cls(0);
  // The fight happens where the Stone stands: the field shows through, dimmed.
  if (backdrop) { fb.set(backdrop.subarray(30 * W, 105 * W), 30 * W); rectD(0, 30, W, 75, C.K, 11); } else rectD(0, 30, W, 74, C.N, 2);
  rect(0, 0, W, 12, C.K);
  text(B.def.quickTime ? `DAY ${Math.round(B.t)}` : `YEAR ${fmt(s.year + B.t)}`, 3, 2, C.W);
  textR(B.def.title.toUpperCase(), 157, 2, C.D);
  if (B.againOn) { for (let i = 0; i < 30; i++) if (dith(60 + i, 3 + (i >> 3), 6 + (i >> 2))) px(60 + i, 3 + (i >> 3), C.I); rect(90, 6, 2, 2, C.W); }
  timeline();
  B.units.forEach((u, i) => { if (disp[i]) { if (disp[i].flash > 0) disp[i].flash--; drawUnit(u, disp[i]); } });
  if (cursor >= 0 && B.units[cursor]) { const [x, y] = place(B.units[cursor]); if ((G.frame >> 3) & 1) spr(art('i_cur').s, x - 9, y, C.W, C.Y); }
  if (active >= 0 && B.units[active] && disp[active]?.alive) { const [x, y] = place(B.units[active]); rect(x, y - 2, 8, 1, C.Y); }
  for (const f of floats) { const u = B.units[f.id]; if (!u) continue; const [x, y] = place(u); textC(f.s, x + 4, y - 10 - Math.floor((40 - f.f) / 4), f.c); }
  floats = floats.filter((f) => --f.f > 0);
  // Meters sit under the timeline.
  let my = 31;
  for (const id of Object.keys(B.meters)) {
    const m = B.meters[id];
    const label = { slip: 'SLIP', set: 'MORTAR', haul: 'HAUL', carry: 'CARRY', corrode: 'RUST' }[id] ?? id.toUpperCase();
    text(label, 3, my, C.G);
    const x0 = 6 + textW(label);
    if (m.max <= 6) for (let i = 0; i < m.max; i++) rect(x0 + i * 5, my + 2, 4, 4, i < (dMeter[id] ?? 0) ? C.R : C.D);
    else { rect(x0, my + 2, 42, 4, C.D); rect(x0, my + 2, Math.round((42 * (dMeter[id] ?? 0)) / m.max), 4, C.R); }
    my += 9;
  }
  // Bottom panel.
  rect(0, 105, W, 55, C.K);
  rect(0, 105, W, 1, C.D);
  const st = stone(B);
  text(`${Math.max(0, Math.round(disp[0]?.mass ?? st.mass))}/${st.max}`, 3, 108, C.W);
  text('AWE', 42, 108, C.D);
  for (let i = 0; i < T.aweMax; i++) rect(60 + i * 3, 110, 2, 3, i < dAwe ? C.Y : C.D);
  let sx = 94;
  if (B.load.us) { spr(art('i_cover').s, sx, 107, C.L, C.M); text(`${dCover}`, sx + 9, 108, C.L); sx += 18; }
  if (B.units.some((u) => u.kind === 'count')) { text(`C${Math.max(0, dCount)}`, sx, 108, C.Y); sx += 16; }
  if (B.load.keeper && !B.def.quickTime) text(TRADITIONS[B.tradition].title.toUpperCase(), 157 - textW(TRADITIONS[B.tradition].title.toUpperCase()), 108, C.S);
  rect(0, 117, W, 1, C.D);
  if (menuItems.length) {
    if (menuTitle) text(menuTitle, 3, 120, C.Y);
    const top = Math.max(0, Math.min(menuCur - 2, menuItems.length - 4));
    for (let i = 0; i < Math.min(4, menuItems.length); i++) {
      const it = menuItems[top + i];
      const y = 120 + (menuTitle ? 9 : 0) + i * 9;
      if (y > 150) break;
      if (top + i === menuCur) spr(art('i_cur').s, 2, y, C.W, C.Y);
      text(it.label, 12, y, it.off ? C.D : top + i === menuCur ? C.W : C.G);
    }
  }
  const lines = logT > 0 && !menuItems.length ? wrap(logText, 150) : infoLines;
  const lx = menuItems.length ? 74 : 5;
  if (menuItems.length) rect(70, 118, 1, 42, C.D);
  lines.slice(0, 5).forEach((ln, i) => text(ln, lx, 119 + i * 8, i === 0 ? C.W : C.G));
  if (logT > 0) logT--;
}

function say(sText: string, frames = 44): void { logText = sText; logT = frames; }

function* hold(n: number): Flow {
  for (let i = 0; i < n; i++) { G.mode = 'banim'; drawBattle(); yield; if (down('a') || down('wait')) i += 2; if (G.auto) i += 6; }
}

const nameOf = (u: Unit): string => (u.kind === 'keeper' ? (B.def.quickTime ? 'One' : `Keeper ${fmt(keeperNo() + u.gen - 1)}`) : u.kind === 'stone' ? 'The Stone' : u.name);

function* showEvent(e: Ev): Flow {
  const u = e.b !== undefined ? B.units[e.b] : undefined;
  switch (e.k) {
    case 'turn': active = e.a ?? -1; break;
    case 'move': { const m = B.units[e.a!]; if (m.side === 1 || m.kind === 'keeper') { say(`${nameOf(m)}: ${e.s}.`, 26); yield* hold(10); } break; }
    case 'hit': {
      const d = disp[e.b!];
      if (!d) break;
      d.mass -= e.n ?? 0;
      d.flash = 10;
      const note = e.s === 'resist' ? ' RESIST' : e.s === 'glance' ? ' GLANCE' : e.s === 'weak' ? ' WEAK' : e.s === 'hard' ? ' HARD' : e.s === 'guard' ? ' HELD' : '';
      floats.push({ id: e.b!, s: e.s === 'shield' ? 'SEALED' : e.s === 'none' ? 'NOTHING' : `${e.n}${note}`, c: u!.side === 0 ? C.E : e.s === 'resist' || e.s === 'glance' || e.s === 'hard' ? C.G : C.W, f: 40 });
      sfx(u!.kind === 'stone' ? 'ring' : e.t === 'cut' ? 'cut' : e.t === 'burn' ? 'burn' : e.t === 'cold' ? 'cold' : 'hit');
      yield* hold(13);
      break;
    }
    case 'heal': { const d = disp[e.b!]; if (d) { d.mass += e.n ?? 0; floats.push({ id: e.b!, s: `+${e.n}`, c: C.M, f: 34 }); sfx('heal'); yield* hold(7); } break; }
    case 'die': { const d = disp[e.b!]; if (d) { d.alive = false; d.flash = 16; sfx('die'); yield* hold(14); } break; }
    case 'stand': {
      const d = disp[e.b!];
      if (d) { d.alive = false; d.flash = 12; }
      if (e.a !== undefined && e.a >= 0 && disp[e.a]) disp[e.a].vis = true;
      sfx('stand');
      say(`${nameOf(u!)} stands.`, 40);
      yield* hold(26);
      break;
    }
    case 'heir': {
      if (disp[e.a!]) disp[e.a!].vis = true;
      const L = B.lines[e.n!];
      sfx('heir');
      say(L.side === 0 ? `${nameOf(B.units[e.a!])} takes up the keeping.` : `${L.name}: an heir${e.s ? ', ' + e.s : ''}.`, e.s ? 70 : 40);
      yield* hold(e.s ? 44 : 22);
      if (e.s && e.s.indexOf('resists') >= 0 && !G.s.seen.hint_heir) {
        G.s.seen.hint_heir = 1;
        yield* hint('An heir resists what killed its parent. The struck-through mark beside it shows what.');
      }
      break;
    }
    case 'stage': { const d = disp[e.b!]; if (d) { d.stage = e.n ?? d.stage; say(`${nameOf(u!)} is ${STAGE_NAME[d.stage].toLowerCase()}.`, 30); yield* hold(10); } break; }
    case 'spawn': if (disp[e.a!]) { disp[e.a!].vis = true; disp[e.a!].alive = true; disp[e.a!].mass = B.units[e.a!].max; yield* hold(10); } break;
    case 'leave': say(`${B.lines[e.n!].name}: the feud is forgotten. They go.`, 70); sfx('gain'); yield* hold(40); break;
    case 'end': say(`${B.lines[e.n!].name}: the line ends.`, 60); yield* hold(34); break;
    case 'awe': dAwe = e.n ?? dAwe; break;
    case 'cover': dCover = e.n ?? dCover; break;
    case 'count': dCount = e.n ?? dCount; break;
    case 'meter': dMeter[e.s!] = e.n ?? 0; yield* hold(8); break;
    case 'text': say(e.s ?? '', 60); yield* hold(34); break;
    case 'again': say(e.n ? 'Again is overhead.' : 'Again has gone by.', 60); sfx('comet'); yield* hold(36); break;
    case 'hold': if (disp[e.b!]) disp[e.b!].held = true; if (disp[e.a!]) disp[e.a!].vis = true; say(`The ice has ${nameOf(u!)}.`, 60); yield* hold(30); break;
    case 'free': if (disp[e.b!]) disp[e.b!].held = false; say(`${nameOf(u!)} is free.`, 50); yield* hold(20); break;
    case 'quicken': floats.push({ id: 0, s: `-${e.n}`, c: C.R, f: 40 }); if (disp[0]) disp[0].mass -= e.n ?? 0; say('The Stone quickens.', 40); sfx('step'); yield* hold(14); break;
    case 'lesson': say(`The Keepers will remember: ${LESSONS[e.s!]?.title}.`, 60); yield* hold(30); break;
    case 'scene': { const keep = G.backdrop; G.backdrop = drawBattle; yield* playScene(e.s!); G.backdrop = keep; break; }
  }
}

function targetsFor(kind: Item['pick']): Unit[] {
  if (kind === 'line') return members(B);
  if (kind === 'quick') { const k = keeperOf(B); return members(B).filter((m) => !m.ageless).concat(k && !k.ageless ? [k] : []); }
  if (kind === 'seal') return B.units.filter((x) => x.alive && !x.held && ((x.side === 0 && x.kind !== 'stood') || x.tid === 'spot'));
  return enemies(B);
}

function describe(u: Unit, forFall: boolean): string[] {
  const out: string[] = [];
  const d = disp[u.id];
  if (u.kind === 'quick') {
    const L = B.lines[u.line];
    const res = Object.keys(L.resist);
    out.push(`${u.name}${u.ageless ? '' : ', ' + STAGE_NAME[u.stage].toLowerCase()}`);
    if (res.length) out.push(`Resists ${res.map((r) => r[0].toUpperCase() + r.slice(1)).join(', ')}`);
    out.push(`Mass ${Math.max(0, Math.round(d.mass))}/${u.max}`);
    if (!u.ageless) out.push(`${u.stage < 2 ? STAGE_NAME[u.stage + 1] : 'Stands'} in ${Math.round(agesIn(B, u))}`);
    out.push(`Heirs ${L.heirs}${QUICK[L.t].machine ? '' : '  Feud ' + L.feud}`);
  } else if (u.kind === 'stood') {
    out.push('Stood', `Mass ${Math.max(0, Math.round(d.mass))}/${u.max}`, `Hardens its family ${Math.round(T.auraEnemy * 100)}%`);
  } else {
    out.push(nameOf(u), `Mass ${Math.max(0, Math.round(d.mass))}/${u.max}`);
    if (u.side === 0 && u.kind === 'keeper' && !u.ageless) out.push(`${STAGE_NAME[u.stage]}. ${u.stage < 2 ? STAGE_NAME[u.stage + 1] : 'Stands'} in ${Math.round(agesIn(B, u))}`);
  }
  if (u.intent) out.splice(1, 0, `Next: ${u.intent} in ${Math.max(0, Math.round(u.next - B.t))}`);
  if (forFall && u.side === 1) { const e = fallEstimate(B, u.id); out.splice(1, 0, `Fall: about ${e.n}${e.note ? ' (' + e.note + ')' : ''}`); }
  return out;
}

function* pickTarget(kind: Item['pick'], forFall: boolean): Flow<number> {
  const list = targetsFor(kind).slice().sort((a, b) => { const pa = place(a), pb = place(b); return pa[1] - pb[1] || pa[0] - pb[0]; });
  if (!list.length) return -1;
  const order = targetsFor(kind);
  let i = Math.max(0, list.indexOf(order[0]));
  const saved = menuItems;
  menuItems = [];
  eat();
  yield;
  for (;;) {
    G.mode = 'btarget';
    cursor = list[i].id;
    infoLines = describe(list[i], forFall);
    drawBattle();
    if (hit('up') || hit('left')) { i = (i + list.length - 1) % list.length; sfx('blip'); }
    if (hit('down') || hit('right')) { i = (i + 1) % list.length; sfx('blip'); }
    if (ok()) { sfx('ok'); break; }
    if (back()) { cursor = -1; menuItems = saved; eat(); return -1; }
    yield;
  }
  const id = cursor;
  cursor = -1;
  menuItems = saved;
  eat();
  return id;
}

function stoneItems(): Item[] {
  const out: Item[] = [];
  const st = stone(B);
  out.push({ label: 'Fall', note: 'Crush one enemy.', pick: 'enemy', make: (t) => ({ a: 'fall', target: t }), rec: T.rec.fall });
  out.push({ label: 'Stand Fast', note: 'Warned blows: half. Other blows: a fifth less. 12 years.', action: { a: 'stand' }, rec: T.rec.stand });
  const carv = B.load.carvings.filter((id) => CARVINGS[id] && !CARVINGS[id].passive);
  if (carv.length) out.push({
    label: 'Carvings', note: 'Spend awe.', sub: () => carv.map((id) => {
      const c = CARVINGS[id];
      const cost = carveCost(B, id);
      const it: Item = { label: `${c.title} ${cost}`, note: c.text, rec: c.rec, off: B.awe < cost, why: `Needs ${cost} awe. You have ${B.awe}.` };
      if (c.target === 'none') it.action = { a: 'carve', id }; else { it.pick = c.target === 'enemy' ? 'enemy' : c.target; it.make = (t) => ({ a: 'carve', id, target: t }); }
      return it;
    }),
  });
  if (keeperOf(B) && !B.def.quickTime) out.push({
    label: 'Tradition', note: 'What the Keepers do. Free.', sub: () => (['harry', 'tend', 'ward'] as Tradition[]).map((v) => ({ label: TRADITIONS[v].title + (v === B.tradition ? ' *' : ''), note: TRADITIONS[v].text, action: { a: 'tradition', v } as Action, free: true, off: v === B.tradition, why: 'They already do this.' })),
  });
  if (B.load.quicken) { const cost = quickenCost(B); out.push({ label: `Quicken -${cost}`, note: 'Burn mass. Your next action costs no time.', action: { a: 'quicken' }, free: true, off: B.quick || st.mass <= cost + 1, why: B.quick ? 'Already quickened. Act now.' : 'Not enough mass left.' }); }
  if (B.againOn && !B.againUsed) out.push({ label: 'Icefall', note: 'Cold on every enemy. Free, once a pass.', action: { a: 'icefall' }, free: true });
  if (keeperOf(B) && B.jar > 0) out.push({ label: `Jar x${B.jar}`, note: 'The Keeper pours. Mend a quarter of your mass.', action: { a: 'jar' }, rec: T.rec.jar });
  out.push({ label: 'Wait', note: 'Let 8 years pass. Gain 1 awe.', action: { a: 'wait' }, rec: T.rec.wait });
  return out;
}

function itemsFor(u: Unit): Item[] {
  if (u.kind === 'stone') return stoneItems();
  if (u.kind === 'us') return [
    { label: 'Grow', note: 'Add cover. Two if nothing struck Us.', action: { a: 'grow' }, rec: T.us.rec },
    { label: 'Etch', note: 'Rot one enemy and soften it.', pick: 'enemy', make: (t) => ({ a: 'etch', target: t }), rec: T.us.rec },
    { label: 'Bloom', note: 'Spend all cover to mend. Clears mortar and frost.', action: { a: 'bloom' }, rec: T.us.rec, off: B.cover <= 0, why: 'No cover to spend yet.' },
  ];
  if (u.kind === 'count') return [
    { label: 'Warn', note: 'A family loses 12 years and 1 feud.', pick: 'line', make: (t) => ({ a: 'warn', target: t }), rec: T.count.rec, off: members(B).length === 0, why: 'No family here to warn.' },
    { label: 'Seal', note: 'Blocks the next blow on a friend. Shuts a rust bloom.', pick: 'seal', make: (t) => ({ a: 'seal', target: t }), rec: T.count.rec },
    { label: 'Hurry', note: 'Count down twice.', action: { a: 'hurry' }, rec: 12 },
  ];
  return [
    { label: 'Cut', note: 'Cut one enemy.', pick: 'enemy', make: (t) => ({ a: 'cut', target: t }), rec: 6 },
    { label: 'Ward', note: 'A light cut that costs the enemy 6 days.', pick: 'enemy', make: (t) => ({ a: 'ward', target: t }), rec: 6 },
    { label: 'Tend', note: 'Mend the Stone.', action: { a: 'tend' }, rec: 6 },
  ];
}

/** Run a menu. Returns the chosen action, or null if the player backed out of a submenu. */
function* menu(items: Item[], title: string, key: string): Flow<Action | null> {
  let cur = Math.min(items.length - 1, lastPick[key] ?? 0);
  eat();
  yield;
  for (;;) {
    G.mode = 'bmenu';
    G.info = items.map((x) => x.label);
    menuItems = items;
    menuTitle = title;
    menuCur = cur;
    const it = items[cur];
    const about = wrap(it.note, 82).slice(0, 4).concat(it.rec ? [`Costs ${it.rec} ${B.def.quickTime ? 'days' : 'years'}`] : it.free ? ['Costs no time'] : []);
    infoLines = it.off && it.why ? wrap(it.why, 82).concat(about).slice(0, 5) : about;
    preview = it.rec && active >= 0 && B.units[active] ? it.rec : 0;
    drawBattle();
    if (hit('up')) { cur = (cur + items.length - 1) % items.length; sfx('blip'); }
    if (hit('down')) { cur = (cur + 1) % items.length; sfx('blip'); }
    if (back() && key.indexOf('/') >= 0) { preview = 0; return null; }
    if (ok()) {
      if (it.off) { sfx('no'); eat(); yield; continue; }
      lastPick[key] = cur;
      sfx('ok');
      if (it.sub) {
        const r = yield* menu(it.sub(), it.label, `${key}/${it.label}`);
        if (r) { preview = 0; return r; }
        eat();
        yield;
        continue;
      }
      if (it.action) { preview = 0; return it.action; }
      if (it.pick && it.make) {
        const t = yield* pickTarget(it.pick, it.label === 'Fall');
        if (t >= 0) { preview = 0; return it.make(t); }
      }
    }
    yield;
  }
}

function* decide(): Flow {
  const p = B.pending!;
  if (G.auto) {
    const before = B.log.length;
    const a = G.auto === 'expert' ? chooseDeep(B) : choose(B, G.auto as Profile);
    if (!act(B, a)) act(B, legal(B)[0]);
    for (let i = before; i < B.log.length; i++) yield* showEvent(B.log[i]);
    logIx = B.log.length;
    sync();
    return;
  }
  if (p.type === 'lesson') {
    const items: Item[] = p.options.map((id) => ({ label: LESSONS[id].title, note: LESSONS[id].text, action: { a: 'lesson', id } }));
    const a = yield* menu(items, 'TEACH THE HEIR', 'lesson');
    if (a) act(B, a);
    return;
  }
  if (p.type === 'release') {
    const items: Item[] = [
      { label: 'Vent', note: 'Burn on every enemy.', action: { a: 'vent' } },
      { label: 'Shelter', note: 'Mend the party a quarter. Seal everyone once.', action: { a: 'shelter' } },
    ];
    const a = yield* menu(items, 'ZERO', 'release');
    if (a) act(B, a);
    return;
  }
  const u = B.units[p.unit];
  active = u.id;
  for (;;) {
    const a = yield* menu(itemsFor(u), nameOf(u).toUpperCase(), u.kind);
    if (!a) continue;
    const before = B.log.length;
    if (!act(B, a)) { sfx('no'); continue; }
    menuItems = [];
    for (let i = before; i < B.log.length; i++) yield* showEvent(B.log[i]);
    logIx = B.log.length;
    sync();
    if (B.pending === p && !B.over) continue;
    return;
  }
}

let logIx = 0;
let backdrop: Uint8Array | null = null;
/** The fight on screen, for tests. */
export const current = (): Battle => B;

export function* runBattle(id: string): Flow<BattleResult> {
  const s = G.s;
  const def = FIGHT[id];
  const n = againIn();
  const load: Loadout = {
    lv: level(), massFrac: Math.max(0.05, s.mass), name: s.name, carvings: s.slots.slice(), passives: s.passives.slice(), accretions: s.worn.slice(), deep: s.deep.slice(),
    keeper: s.keeper || !!def.quickTime, us: s.us, count: s.count, lessons: s.lessons.slice(), tradition: s.tradition, jar: s.keeper || def.quickTime ? Math.max(s.jar, 1) : 0,
    quicken: s.quicken || id === 'guards', again: s.again && n >= 0 ? n * 100 : null, losses: s.losses[id] ?? 0, lessonsOn: s.keeper && !def.quickTime,
  };
  if (id === 'guards') s.quicken = true;
  const from = grab();
  backdrop = from;
  B = start(def, load, (s.fights * 7919 + s.year + 17) | 0);
  disp = [];
  floats = [];
  logText = '';
  logT = 0;
  logIx = 0;
  active = -1;
  cursor = -1;
  menuItems = [];
  infoLines = [];
  sync();
  const keep = G.backdrop;
  G.backdrop = drawBattle;
  music(def.quickTime ? 'quickfight' : 'fight');
  drawBattle();
  const to = grab();
  for (let f = 1; f <= 14; f++) { G.mode = 'banim'; dissolve(from, to, Math.round((f / 14) * 16)); yield; }
  put(to);
  if (def.hints && !s.seen[`hint_${id}`]) { s.seen[`hint_${id}`] = 1; for (const h of def.hints) yield* hint(h); }
  for (;;) {
    run(B);
    menuItems = [];
    infoLines = [];
    while (logIx < B.log.length) yield* showEvent(B.log[logIx++]);
    sync();
    if (B.over) break;
    if (B.pending) yield* decide();
  }
  active = -1;
  s.tradition = B.tradition;
  s.jar = B.jar;
  sfx(B.over === 'win' ? 'win' : 'lose');
  say(B.over === 'win' ? 'It is over. You are still here.' : B.over === 'pushed' ? 'They roll you back down the road.' : 'They have you.', 120);
  yield* hold(80);
  G.backdrop = keep;
  const lines = B.lines.filter((l) => l.side === 1).length;
  return {
    over: B.over === 'win' ? 'win' : B.over === 'pushed' ? 'pushed' : 'lose', years: B.t, ended: B.stats.ended, left: B.stats.left, lines,
    dread: B.dread, grace: B.grace, lessons: B.lessons.slice(), frac: Math.max(0, stone(B).mass) / B.baseMax,
  };
}

void box; void textC; void stoodOf; void partyStood;
