// The dialogue box and the scene runner that plays script.txt.
import { SCENES, type Node } from '../story/script';
import { G, keeperNo, oath, countNow, fmt, stoneName, level, slotCount, type Flow } from '../game';
import { C, rect, box, text, textW, textC, textR, wrap, spr } from '../gfx/screen';
import { art } from '../art/sprites';
import { ok, hit, eat } from '../core/input';
import { NAMES, CARVINGS, ACCRETIONS } from '../rules/tuning';
import { FIGHT } from '../rules/fights';
import { sfx } from '../core/audio';

export interface BattleResult { over: 'win' | 'lose' | 'pushed'; years: number; ended: number; left: number; lines: number; dread: number; grace: number; lessons: string[]; frac: number }

/** Things other modules do for the script. main.ts fills these in. */
export const hooks: {
  battle: (id: string) => Flow<BattleResult>;
  fx: (name: string, arg: string) => Flow;
  chapter: (n: number) => Flow;
  ending: (id: string) => Flow;
  selfname: () => Flow;
  credits: () => Flow;
  menu: () => Flow;
} = {
  menu: function* () { /* set by the menus */ },
  battle: function* () { return { over: 'win', years: 0, ended: 0, left: 0, lines: 0, dread: 0, grace: 0, lessons: [], frac: 1 }; },
  fx: function* () { /* set by the field */ },
  chapter: function* () { /* set by the field */ },
  ending: function* () { /* set by the menus */ },
  selfname: function* () { /* set by the menus */ },
  credits: function* () { /* set by the menus */ },
};

export const temp: { n: number; older: string } = { n: 0, older: '' };

const BX = 3, BY = 112, BW = 154, BH = 45;
export const TEXT_W = 136;

function sub(s: string): string {
  return s.replace(/\{(\w+)\}/g, (_m, key: string) => {
    switch (key) {
      case 'k': return fmt(keeperNo());
      case 'count': return fmt(countNow());
      case 'year': return fmt(G.s.year);
      case 'oath': return oath();
      case 'name': return stoneName();
      case 'n': return fmt(temp.n);
      case 'older': return temp.older;
      default: return key;
    }
  });
}

const LABEL: Record<string, [string, number]> = {
  ICE: ['Ice', C.I], LEE: ['Lee', C.W], US: ['Us', C.L], AGAIN: ['Again', C.I], SEATED: ['The Seated', C.G], KING: ['Tall King', C.Y],
  BRACE: ['Brace', C.O], THOLE: ['Thole', C.S], ONE: ['One', C.W], STOOD: ['Stood', C.G], MOUNTAIN: ['Mountain', C.G],
};

export function speaker(who: string): [string, number] {
  if (who === 'STONE') return [stoneName(), C.G];
  if (who === 'K') return [`Keeper ${fmt(keeperNo())}`, C.W];
  if (who === 'COUNT') return [fmt(countNow()), C.Y];
  if (who === 'GIRL') return [G.s.flags.numbered ? `Keeper ${fmt(keeperNo())}` : 'Girl', C.W];
  if (who.startsWith('[')) return [who.slice(1, -1), C.S];
  return LABEL[who] ?? [who, C.W];
}

function frameBox(label: string, lc: number, tag: string): void {
  rect(BX, BY, BW, BH, C.K);
  box(BX, BY, BW, BH, C.D);
  if (label) {
    const w = textW(label) + 9;
    rect(BX + 4, BY - 11, w, 12, C.K);
    box(BX + 4, BY - 11, w, 12, C.D);
    rect(BX + 5, BY, w - 2, 1, C.K);
    text(label, BX + 9, BY - 9, lc);
  }
  if (tag) {
    const w = textW(tag) + 6;
    rect(BX + BW - w - 3, BY - 11, w, 11, C.K);
    textR(tag, BX + BW - 6, BY - 10, C.D);
  }
}

/** Draw a dialogue box with the first `n` characters of the line. Other flows use this for lines that play on their own. */
export function drawSay(who: string, line: string, n: number, tag = ''): void {
  const [label, lc] = speaker(who);
  const stone = who === 'STONE';
  frameBox(label, lc, tag);
  const o = stone ? { gap: 2 } : undefined;
  const lines = wrap(line, TEXT_W, o);
  let left = n;
  lines.forEach((ln, i) => {
    if (left <= 0) return;
    text(ln.slice(0, left), BX + 7, BY + 5 + i * 9, stone ? C.W : C.W, o);
    left -= ln.length + 1;
  });
}

function more(): void {
  if ((G.frame >> 4) & 1) spr(art('i_down').s, BX + BW - 11, BY + BH - 8, C.D, C.W);
}

function hearer(listener: string, i: number): string {
  if (listener === 'K') return `Keeper ${fmt(keeperNo() + i)} hears`;
  const [name] = speaker(listener || 'K');
  return i === 0 ? `${name} hears` : i === 1 ? `${name}'s heir hears` : `that heir's heir hears`;
}

function* mountain(line: string): Flow {
  let f = 0;
  sfx('quake');
  eat();
  while (true) {
    f++;
    G.mode = 'say';
    G.backdrop();
    const dy = f < 24 ? ((f >> 1) & 1) * 2 - 1 : 0;
    rect(0, 58 + dy, 160, 30, C.K);
    rect(0, 58 + dy, 160, 1, C.G);
    rect(0, 87 + dy, 160, 1, C.G);
    textC(line, 80, 69 + dy, C.W, { bold: true, gap: 2 });
    if (f > 40) more();
    if (f > 20 && ok()) break;
    yield;
  }
  eat();
  yield;
}

export function* say(who: string, line: string, to = false, listener = ''): Flow {
  if (who === 'MOUNTAIN') { yield* mountain(line); return; }
  const words = line.split(' ');
  let n = 0;
  let f = 0;
  eat();
  yield;
  while (true) {
    f++;
    G.mode = 'say';
    G.backdrop();
    let tag = '';
    if (to) {
      const shownWords = Math.min(words.length, 1 + Math.floor(f / 30));
      const target = words.slice(0, shownWords).join(' ').length;
      if (n < target) { n = target; sfx('word'); }
      tag = hearer(listener, shownWords - 1);
    } else if (n < line.length) {
      n = Math.min(line.length, n + 2);
      if (f % 4 === 0) sfx(who === 'STONE' ? 'word' : 'blip');
    }
    drawSay(who, line, n, tag);
    const done = n >= line.length;
    if (done) more();
    if (ok()) {
      if (done) break;
      if (!to) n = line.length; else f += 30;
    }
    yield;
  }
  eat();
}

export function* hint(line: string): Flow {
  const lines = wrap('(' + line + ')', TEXT_W);
  eat();
  yield;
  let f = 0;
  while (true) {
    f++;
    G.mode = 'hint';
    G.backdrop();
    frameBox('', 0, '');
    lines.forEach((ln, i) => text(ln, BX + 7, BY + 5 + i * 9, C.G));
    if (f > 12) more();
    if (f > 8 && ok()) break;
    yield;
  }
  eat();
}

export function* choose(opts: string[], title = ''): Flow<number> {
  let cur = 0;
  eat();
  yield;
  while (true) {
    G.mode = 'choice';
    G.info = opts;
    G.backdrop();
    frameBox(title, C.G, '');
    opts.forEach((o, i) => {
      const y = BY + 5 + i * 9;
      if (i === cur) spr(art('i_cur').s, BX + 6, y, C.W, C.Y);
      text(o, BX + 17, y, i === cur ? C.W : C.G, { gap: 2 });
    });
    if (hit('up')) { cur = (cur + opts.length - 1) % opts.length; sfx('blip'); }
    if (hit('down')) { cur = (cur + 1) % opts.length; sfx('blip'); }
    if (ok()) break;
    yield;
  }
  sfx('ok');
  eat();
  return cur;
}

const labelIndex = (nodes: Node[], name: string): number => {
  const i = nodes.findIndex((n) => n.t === 'label' && n.name === name);
  return i < 0 ? nodes.length : i;
};

function grant(list: string[], id: string): boolean {
  if (list.indexOf(id) >= 0) return false;
  list.push(id);
  return true;
}

/** Give the Stone a Name. `bydeeds` picks from how the fights went. */
export function* giveName(id0: string): Flow {
  const s = G.s;
  const id = id0 === 'bydeeds' ? (s.dread > s.grace ? 'mark' : 'grandmother') : id0;
  if (!NAMES[id]) return;
  grant(s.names, id);
  s.name = id;
  G.events.push('name');
  sfx('gain');
  yield* hint(`They call you ${NAMES[id].title}. ${NAMES[id].text}`);
}

export function* giveCarving(id: string): Flow {
  const s = G.s;
  const c = CARVINGS[id];
  if (!c) return;
  if (c.passive) grant(s.passives, id);
  else if (grant(s.carvings, id) && s.slots.length < slotCount()) s.slots.push(id);
  G.events.push('carving');
  sfx('gain');
  yield* hint(`Carving: ${c.title}. ${c.text}`);
}

export function* giveAcc(id: string): Flow {
  const s = G.s;
  const a = ACCRETIONS[id];
  if (!a || !grant(s.acc, id)) return;
  if (s.worn.length < 2) s.worn.push(id);
  sfx('gain');
  yield* hint(`${a.title} gathers on you. ${a.text}`);
}

function* fight(id: string): Flow<'win' | 'pushed'> {
  const s = G.s;
  const def = FIGHT[id];
  for (;;) {
    const before = level();
    const r = yield* hooks.battle(id);
    s.fights++;
    s.dread += r.dread;
    s.grace += r.grace;
    s.lessons = r.lessons;
    if (!def.quickTime) s.year += Math.round(r.years / 10) * 10;
    G.events.push(r.over === 'win' ? 'fight_won' : r.over === 'pushed' ? 'pushed_back' : 'fight_lost');
    if (r.over === 'lose') {
      s.losses[id] = (s.losses[id] ?? 0) + 1;
      delete s.seen[`hint_${id}`];
      temp.n = 200 + 100 * s.losses[id];
      yield* playScene(`lose_${s.ch}`);
      if (!def.quickTime) s.year += temp.n;
      s.mass = s.keeper ? 1 : Math.max(0.6, r.frac);
      continue;
    }
    s.mass = s.keeper && !def.quickTime ? 1 : Math.max(0.05, r.frac);
    if (def.quickTime) s.mass = Math.max(0.6, r.frac);
    s.jar = s.keeper ? 2 + (s.worn.indexOf('raincup') >= 0 ? 1 : 0) : 0;
    if (r.over === 'pushed') return 'pushed';
    const share = r.lines > 0 ? 1 : 0;
    const legend = Math.round(def.legend * (1 + (share ? 0.15 * (r.ended / r.lines) : 0)));
    const off = Math.round(def.offerings * (1 + (share ? r.left / r.lines : 0)));
    s.legend += legend;
    s.offerings += off;
    sfx('gain');
    yield* hint(off > 0 ? `Legend +${legend}. Offerings +${off}.` : `Legend +${legend}.`);
    if (s.fights === 1) yield* hint('Legend raises your level. Offerings pay for work once someone keeps you.');
    if (level() > before) yield* hint(`The legend grows. You are level ${level()}.`);
    if (def.loot) yield* giveAcc(def.loot);
    G.dirty = true;
    return 'win';
  }
}

function* command(n: { name: string; args: string[] }, nodes: Node[]): Flow<number | 'end' | void> {
  const s = G.s;
  const a = n.args;
  switch (n.name) {
    case 'goto': return labelIndex(nodes, a[0]);
    case 'end': return 'end';
    case 'if': {
      const yes = a[0] === 'dread' ? s.dread > s.grace : !!s.flags[a[0]];
      if (yes) return labelIndex(nodes, a[1]);
      return;
    }
    case 'flag': s.flags[a[0]] = 1; return;
    case 'name': yield* giveName(a[0]); return;
    case 'carve': yield* giveCarving(a[0]); return;
    case 'offer': s.offerings += Number(a[0]); sfx('gain'); yield* hint(`Offerings +${a[0]}.`); return;
    case 'grace': s.grace += Number(a[0]); return;
    case 'dread': s.dread += Number(a[0]); return;
    case 'pose': s.flags[`pose_${a[0]}`] = ['none', 'child', 'grown', 'old', 'stood'].indexOf(a[1]); if (a[0] === 'lee' && s.lee0 < 0) s.lee0 = s.year - 10; return;
    case 'join': {
      const who = a[0] as 'keeper' | 'us' | 'again' | 'count';
      s[who] = true;
      if (who === 'again' && s.againAt < 0) s.againAt = s.year;
      if (who === 'count' && s.countZero < 0) s.countZero = s.year + 240000;
      if (who === 'keeper') { s.jar = 2; s.mass = 1; }
      G.events.push('partymate');
      sfx('gain');
      const title = who === 'keeper' ? 'The Keepers join' : who === 'us' ? 'Us joins' : who === 'again' ? 'Again joins' : 'The Count joins';
      yield* hint(`${title}.`);
      return;
    }
    case 'leave': s[a[0] as 'keeper'] = false; yield* hint('The Keepers are gone.'); return;
    case 'battle': {
      const r = yield* fight(a[0]);
      if (r === 'pushed') { s.flags.pushed = 1; return 'end'; }
      return;
    }
    case 'fx': yield* hooks.fx(a[0], a[1] ?? ''); return;
    case 'chapter': yield* hooks.chapter(Number(a[0])); return 'end';
    case 'ending': s.flags[`end_${a[0]}`] = 1; s.flags.ending = 1; yield* playScene(`end_${a[0]}`); return 'end';
    case 'readback': {
      if (s.older) { temp.older = s.older; yield* playScene('read_older'); }
      for (const id of s.slots) if (SCENES[`read_${id}`]) yield* playScene(`read_${id}`);
      if (s.passives.indexOf('oath') >= 0) yield* playScene('read_oath');
      return;
    }
    case 'selfname': yield* hooks.selfname(); yield* playScene('end_named'); return 'end';
    case 'credits': yield* hooks.credits(); return 'end';
  }
}

/** Play a scene from the script from start to finish. */
export function* playScene(id: string): Flow {
  const nodes = SCENES[id];
  if (!nodes) return;
  let i = 0;
  let listener = '';
  while (i < nodes.length) {
    const n = nodes[i++];
    if (n.t === 'say') {
      yield* say(n.who, sub(n.text), n.to, listener);
      if (n.who !== 'STONE') listener = n.who;
    } else if (n.t === 'hint') yield* hint(sub(n.text));
    else if (n.t === 'choice') {
      const pick = yield* choose(n.opts.map((o) => (o.text === '...' ? '(say nothing)' : o.text)), stoneName());
      i = labelIndex(nodes, n.opts[pick].label);
    } else if (n.t === 'cmd') {
      const r = yield* command(n, nodes);
      if (r === 'end') return;
      if (typeof r === 'number') i = r;
    }
  }
}

/** Play a scene once per run. Returns true if it played. */
export function* once(id: string): Flow<boolean> {
  if (G.s.seen[id]) return false;
  G.s.seen[id] = 1;
  yield* playScene(id);
  return true;
}

/** Say one line out of a bank scene, a different one each call. */
export function* oneOf(id: string): Flow {
  const nodes = (SCENES[id] ?? []).filter((n) => n.t === 'say') as Extract<Node, { t: 'say' }>[];
  if (!nodes.length) return;
  const k = (G.s.flags[`bank_${id}`] = (G.s.flags[`bank_${id}`] ?? 0) + 1);
  const n = nodes[(k - 1) % nodes.length];
  yield* say(n.who, sub(n.text));
}
