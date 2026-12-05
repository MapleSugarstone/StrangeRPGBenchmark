// Title screen, the camp menu, the last choice of a Name, and the credits.
import { G, fresh, load, save, wipe, meta, setMeta, weather, fmt, keeperNo, level, stoneName, slotCount, type Flow } from '../game';
import { C, W, H, cls, rect, rectD, box, px, spr, text, textC, textR, textW, wrap, dith } from '../gfx/screen';
import { art, stoodSprite } from '../art/sprites';
import { hit, ok, back, eat, typed, setTyping } from '../core/input';
import { sfx, music, setMuted } from '../core/audio';
import { NAMES, CARVINGS, ACCRETIONS, LESSONS, legendFor } from '../rules/tuning';
import { levelFor } from '../rules/progress';
import { V, drawMountain } from '../world/field';

const DAY = 86400000;

function titleArt(days: number, older: string): void {
  cls(0);
  for (let r = 20; r <= 70; r += 12) for (let a = 0; a < 90; a++) {
    const x = Math.round(80 + Math.cos((a / 90) * Math.PI * 2) * r * 1.9), y = Math.round(10 + Math.sin((a / 90) * Math.PI * 2) * r);
    if (y >= 2 && y < 60 && (a + r) % 4 !== 0) px(x, y, C.N);
  }
  rectD(0, 30, W, 9, C.Y, 4);
  rectD(0, 33, W, 3, C.Y, 10);
  drawMountain(92, 106, 62);
  rect(0, 106, W, 54, C.K);
  rectD(0, 106, W, 2, C.G, 8);
  const st = art('stone_j');
  spr(st.s, 30, 98, st.c[0], st.c[1]);
  textC('ERRATIC', 80, 12, C.W, { bold: true, gap: 3 });
  if (older) {
    spr(stoodSprite(5, 1), 8, 98, C.G, C.W);
    text(older, 4, 108, C.D);
  }
  // A lichen grows along the frame by one pixel for each real day since the first launch.
  const n = Math.min(900, days * 3);
  for (let i = 0; i < n; i++) {
    const k = (i * 37) % 636;
    const x = k < 160 ? k : k < 318 ? 159 : k < 478 ? 477 - k : 0;
    const y = k < 160 ? 159 - ((i * 7) % 3) : k < 318 ? 317 - k : k < 478 ? (i * 5) % 3 : k - 478;
    px(Math.max(0, Math.min(159, x)), Math.max(0, Math.min(159, y)), i % 4 === 0 ? C.M : C.L);
  }
}

export function* title(): Flow {
  const m = meta();
  const days = Math.max(0, Math.floor((Date.now() - m.first) / DAY));
  const older = m.line ? weather(m.line, Math.floor((Date.now() - m.lineAt) / DAY)) : '';
  const saved = load();
  const items = saved ? ['CONTINUE', 'NEW WALK'] : ['NEW WALK'];
  let cur = 0;
  music('title');
  eat();
  for (;;) {
    G.mode = 'title';
    titleArt(days, older);
    items.forEach((it, i) => {
      const y = 120 + i * 10;
      if (i === cur) spr(art('i_cur').s, 52, y, C.W, C.Y);
      text(it, 63, y, i === cur ? C.W : C.G);
    });
    text('ARROWS: LEAN  SPACE: WAIT', 3, 141, C.D);
    text('Z: OK  X: MENU  TAB: GOAL', 3, 150, C.D);
    if (hit('up') || hit('down')) { cur = (cur + 1) % items.length; sfx('blip'); }
    if (ok()) break;
    yield;
  }
  sfx('ok');
  eat();
  if (items[cur] === 'CONTINUE' && saved) { G.s = saved; V.begin = true; } else {
    wipe();
    G.s = fresh();
    G.s.older = older;
    V.begin = true;
  }
  V.fog = 0; V.white = 0; V.lattice = 0; V.lean = null;
  yield;
}

interface Row { label: string; note: string; off?: boolean; mark?: string }
/** A full-screen list. Returns the chosen index, or -1 when the player backs out. */
function* list(heading: string, rows: () => Row[], start = 0, head?: () => void): Flow<number> {
  let cur = start;
  eat();
  yield;
  for (;;) {
    const r = rows();
    G.mode = 'list';
    G.info = r.map((x) => x.label);
    cur = Math.max(0, Math.min(r.length - 1, cur));
    cls(0);
    text(heading, 5, 4, C.W, { bold: true });
    rect(0, 14, W, 1, C.D);
    if (head) head();
    const y0 = head ? 44 : 20;
    const fit = Math.floor((116 - y0) / 9);
    const top = Math.max(0, Math.min(cur - fit + 2, r.length - fit));
    for (let i = 0; i < Math.min(fit, r.length); i++) {
      const it = r[top + i];
      const y = y0 + i * 9;
      if (top + i === cur) spr(art('i_cur').s, 4, y, C.W, C.Y);
      text(it.label, 14, y, it.off ? C.D : top + i === cur ? C.W : C.G);
      if (it.mark) textR(it.mark, 155, y, C.Y);
    }
    rect(0, 119, W, 1, C.D);
    wrap(r[cur]?.note ?? '', 150).slice(0, 4).forEach((ln, i) => text(ln, 5, 123 + i * 9, C.G));
    if (hit('up')) { cur = (cur + r.length - 1) % r.length; sfx('blip'); }
    if (hit('down')) { cur = (cur + 1) % r.length; sfx('blip'); }
    if (back()) { eat(); return -1; }
    if (ok()) { eat(); if (r[cur].off) { sfx('no'); yield; continue; } sfx('ok'); return cur; }
    yield;
  }
}

function status(): void {
  const s = G.s;
  const lf = levelFor(s.legend);
  text(stoneName(), 5, 18, C.W);
  textR(`LEVEL ${lf.lv}`, 155, 18, C.G);
  text(`Legend ${lf.into}/${legendFor(lf.lv)}`, 5, 27, C.G);
  textR(`Offerings ${s.offerings}`, 155, 27, C.Y);
  text(`Mass ${Math.round(s.mass * 100)}%`, 5, 36, s.mass < 0.4 ? C.R : C.G);
  textR(s.lee0 >= 0 ? `Keeper ${fmt(keeperNo())}` : '', 155, 36, C.S);
}

function* names(): Flow {
  const s = G.s;
  for (;;) {
    const i = yield* list('ANSWER TO', () => s.names.map((id) => ({ label: NAMES[id].title, note: `${NAMES[id].text} (${NAMES[id].from})`, mark: id === s.name ? 'NOW' : '' })), Math.max(0, s.names.indexOf(s.name)));
    if (i < 0) return;
    s.name = s.names[i];
  }
}

function* carvings(): Flow {
  const s = G.s;
  let at = 0;
  for (;;) {
    const i = yield* list(`CARVINGS  ${s.slots.length}/${slotCount()} SHOWING`, () => s.carvings.map((id) => ({
      label: CARVINGS[id].title, note: `${CARVINGS[id].text} Costs ${Math.max(1, CARVINGS[id].cost - (s.deep.indexOf(id) >= 0 ? 1 : 0))} awe.`, mark: s.slots.indexOf(id) >= 0 ? 'SHOWING' : 'WORN',
    })), at);
    if (i < 0) return;
    at = i;
    const id = s.carvings[i];
    const k = s.slots.indexOf(id);
    if (k >= 0) s.slots.splice(k, 1); else if (s.slots.length < slotCount()) s.slots.push(id); else sfx('no');
  }
}

function* gathered(): Flow {
  const s = G.s;
  let at = 0;
  for (;;) {
    const i = yield* list(`GATHERED  ${s.worn.length}/2 KEPT`, () => s.acc.map((id) => ({ label: ACCRETIONS[id].title, note: ACCRETIONS[id].text, mark: s.worn.indexOf(id) >= 0 ? 'KEPT' : '' })), at);
    if (i < 0) return;
    at = i;
    const id = s.acc[i];
    const k = s.worn.indexOf(id);
    if (k >= 0) s.worn.splice(k, 1); else if (s.worn.length < 2) s.worn.push(id); else sfx('no');
  }
}

const SHOP = ['heap', 'soot'];
function* work(): Flow {
  const s = G.s;
  let at = 0;
  for (;;) {
    const buy = SHOP.filter((id) => s.acc.indexOf(id) < 0);
    const deepen = s.carvings.filter((id) => s.deep.indexOf(id) < 0 && CARVINGS[id].cost > 1);
    const rows: Row[] = [
      ...buy.map((id) => ({ label: ACCRETIONS[id].title, note: ACCRETIONS[id].text, mark: `${ACCRETIONS[id].price}`, off: s.offerings < ACCRETIONS[id].price })),
      ...deepen.map((id) => ({ label: `Recut ${CARVINGS[id].title}`, note: `Cut it deeper. It costs 1 less awe.`, mark: '60', off: s.offerings < 60 })),
    ];
    if (!rows.length) rows.push({ label: 'Nothing needs doing.', note: 'The Keepers have done what they can.', off: true });
    const i = yield* list(`KEEPERS' WORK  ${s.offerings} OFFERINGS`, () => rows, at);
    if (i < 0) return;
    at = i;
    if (i < buy.length) { s.offerings -= ACCRETIONS[buy[i]].price; s.acc.push(buy[i]); if (s.worn.length < 2) s.worn.push(buy[i]); sfx('gain'); } else if (deepen[i - buy.length]) { s.offerings -= 60; s.deep.push(deepen[i - buy.length]); sfx('gain'); }
  }
}

export function* campMenu(): Flow {
  const s = G.s;
  let at = 0;
  for (;;) {
    const rows: Row[] = [];
    const run: (() => Flow)[] = [];
    const add = (r: Row, f: () => Flow): void => { rows.push(r); run.push(f); };
    if (s.names.length) add({ label: 'Answer to', note: 'Each people named you. Choose which name you answer to.' }, names);
    if (s.carvings.length) add({ label: 'Carvings', note: 'Choose which carvings show. Only those can be used in a fight.' }, carvings);
    if (s.acc.length) add({ label: 'Gathered', note: 'What has gathered on you. You keep two.' }, gathered);
    if (s.keeper && !s.flags.quick) add({ label: "Keepers' work", note: 'The Keepers spend offerings on work for you.' }, work);
    if (s.lessons.length) add({ label: 'Lessons', note: s.lessons.map((id) => `${LESSONS[id].title}: ${LESSONS[id].text}`).join(' ') }, function* () { /* shown in the note */ });
    add({ label: 'Save', note: 'The walk is also saved after every fight and at every chapter.' }, function* () { save(); sfx('gain'); });
    add({ label: G.muted ? 'Sound: off' : 'Sound: on', note: 'M also turns the sound on and off.' }, function* () { setMuted(!G.muted); });
    add({ label: 'Back to the walk', note: 'X closes this too.' }, function* () { /* handled below */ });
    const i = yield* list(`YEAR ${fmt(s.year)}`, () => rows, at, status);
    if (i < 0 || i === rows.length - 1) return;
    at = i;
    yield* run[i]();
  }
}

export function* selfName(): Flow {
  const s = G.s;
  if (!s.names.length) return;
  for (;;) {
    const i = yield* list('ANSWER TO', () => s.names.map((id) => ({ label: NAMES[id].title, note: `${NAMES[id].from} called you this.` })), Math.max(0, s.names.indexOf(s.name)));
    if (i >= 0) { s.name = s.names[i]; return; }
  }
}

export function* credits(): Flow {
  const s = G.s;
  const lines = [
    'ERRATIC', '', `A WALK OF ${fmt(s.year)} YEARS`, `${fmt(s.steps)} STEPS`, `${fmt(keeperNo())} KEEPERS`, `${s.fights} FIGHTS`, '',
    'THEY CALLED YOU', ...s.names.map((id) => NAMES[id].title.toUpperCase()), '', 'YOU ANSWER TO', stoneName().toUpperCase(), '',
    'YOU STILL CARRY', ...s.slots.map((id) => CARVINGS[id].title.toUpperCase()), ...(s.passives.indexOf('oath') >= 0 ? ["STAY TILL YOU'RE HOME"] : []),
  ];
  music('title');
  eat();
  const total = lines.length * 12 + 170;
  for (let f = 0; f < total; f++) {
    G.mode = 'credits';
    cls(0);
    lines.forEach((ln, i) => { const y = 160 + i * 12 - Math.floor(f / 2); if (y > -10 && y < 160) textC(ln, 80, y, i === 0 ? C.W : C.G, i === 0 ? { bold: true, gap: 3 } : undefined); });
    if (f > 60 && ok()) f += 6;
    yield;
  }
  // The last act: cut one line. It is the first worn mark on the Stone in the next game.
  let line = '';
  setTyping(true);
  eat();
  for (;;) {
    G.mode = 'typing';
    cls(0);
    textC('CUT ONE LINE INTO THE STONE', 80, 40, C.W);
    textC('IT WEATHERS EVERY DAY', 80, 52, C.D);
    const st = art('stone');
    for (let j = 0; j < 3; j++) for (let i = 0; i < 14; i++) spr(st.s, 24 + i * 8, 72 + j * 8, C.D, C.G, { flip: (i + j) % 2 === 0 });
    rect(26, 78, 108, 12, C.K);
    textC(line + ((G.frame >> 4) & 1 ? '_' : ' '), 80, 80, C.W, { gap: 2 });
    textC('ENTER: DONE', 80, 120, C.G);
    for (const k of typed) {
      if (k === 'Backspace') line = line.slice(0, -1);
      else if (line.length < 16 && /[A-Za-z0-9 .,'!?-]/.test(k)) line += k.toUpperCase();
    }
    if (hit('a')) break;
    yield;
  }
  setTyping(false);
  const m = meta();
  if (line.trim()) { m.line = line.trim(); m.lineAt = Date.now(); }
  m.done++;
  setMeta(m);
  wipe();
  s.flags.finished = 1;
  eat();
  yield;
}

void H; void box; void textW; void dith; void level;
