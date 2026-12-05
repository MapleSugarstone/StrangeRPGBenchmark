// The six chapters: their maps, what moves in them with time, and what each step sets off.
import { G, type Flow } from '../game';
import { C } from '../gfx/screen';
import { hooks, once, playScene, hint, say, giveAcc } from '../ui/dialogue';
import { V, toast, shift, leanOut, cellAt, drawField, type Cell, type Actor, type Chapter, type MapDef } from './field';
import { sfx } from '../core/audio';

const S = (): typeof G.s => G.s;
const BASE: Record<string, Cell> = {
  '.': { g: 'meadow' }, ',': { g: 'heath' }, ':': { g: 'scree' }, '#': { g: 'rock', solid: true }, '~': { g: 'water', solid: true, why: 'WATER.' },
  '^': { g: 'snow' }, '-': { g: 'road' }, '_': { g: 'plain' }, '=': { g: 'floor' }, '+': { g: 'terrace' }, '%': { g: 'bog', solid: true, why: 'BOG.' },
  W: { g: 'wall', solid: true, why: 'A WALL.' }, c: { g: 'cloud' }, g: { g: 'gravel' }, n: { g: 'dark' },
  o: { g: 'meadow', o: 'seated', oc: [C.G, C.D], solid: true, why: 'A GRAY BOULDER. IT SAYS NOTHING.' },
};
const base = (ch: string): Cell => BASE[ch] ?? BASE['#'];
const map = (id: string, rows: string[]): MapDef => ({ id, w: rows[0].length, h: rows.length, rows });
const stepsUntilFlip = (period: number): number => Math.ceil((period - (S().year % period)) / 100);
const phase = (period: number): boolean => Math.floor(S().year / period) % 2 === 1;
const wood = (open: boolean, period: number): Cell => (open ? { g: 'stumps' } : { g: 'wood', solid: true, why: `WOOD. THINS IN ${stepsUntilFlip(period)} STEPS.` });
function* talkOnce(first: string, again: string): Flow { if (!(yield* once(first))) yield* playScene(again); }

// ------------------------------------------------------------------ 1. THE DROP

const VALLEY = map('valley', [
  '####################', '########^^^^########', '#######......#######', '######LLLLLLLL######', '#####LLLLLLLLLL#####',
  '#####LLLLLLLLLL#####', '######LLLLLLLL######', '#######......#######', '######........######', '#####..........#####',
  '####............####', '####.....o......####', '###..............###', '###..............###', '##.........::::...##',
  '##........::::::..##', '##.......:::::::::##', '##.......:::::::::##', '##..o.....::::::::##', '##.........:::::::##',
  '##..........::::::##', '##...........:::::##', '##TTTTTTTTTTT:::::##', '##TTTTTTTTTTT:::::##', '##...........:::::##',
  '##............::::##', '##.............:::##', '##..............:.##', '##......o.........##', '##................##',
  '###..............###', '###..~~..........###', '###.~~~~.........###', '####.~~.....o...####', '####............####',
  '####..o.........####', '#####..........#####', '#####.o.....o..#####', '######........######', '####################',
]);

const frontAt = (year: number): number => (year <= 400 ? 35 - Math.floor(year / 200) : 33 - Math.floor((year - 400) / 100));
function front1(): number {
  const s = S();
  if (s.flags.washed) return 0;
  if (s.seen.c1_head) return 3;
  return Math.max(8, frontAt(s.year));
}
function iceWhy(y: number): string {
  if (y < 8) return 'ICE. THE LAST OF IT.';
  for (let n = 1; n < 80; n++) if (y >= frontAt(S().year + n * 100)) return `ICE. GONE IN ${n} ${n === 1 ? 'STEP' : 'STEPS'}.`;
  return 'ICE.';
}

const CH1: Chapter = {
  n: 1, title: 'THE DROP', music: 'c1', era: 1, wake: true, mountain: 4, startMap: 'valley', start: [9, 36], maps: { valley: VALLEY },
  cell(x, y, ch) {
    if (ch !== '#' && y < front1()) return { g: 'ice', solid: true, why: iceWhy(y) };
    if (ch === 'L') return S().flags.washed ? { g: 'gravel' } : { g: 'water', solid: true, why: 'THE LAKE.' };
    if (ch === 'T') return wood(phase(300), 300);
    return base(ch);
  },
  actors() {
    const s = S();
    const p = s.flags.pose_lee ?? 0;
    if (p <= 0) return [];
    const stood = p === 4;
    return [{
      id: 'lee', x: s.flags.lee_x, y: s.flags.lee_y, spr: p === 1 ? 'child' : 'keeper', ghost: !stood, gen: stood ? 'stood' : undefined, seed: 3, solid: stood,
      talk: stood ? function* () { yield* say('LEE', 'Warm.'); } : undefined,
    }];
  },
  *begin() { yield* once('c1_wake'); },
  *after(waited) {
    const s = S();
    if (s.steps >= 1 && !s.seen.c1_first_step) { yield* once('c1_first_step'); yield* once('c1_flakers'); yield* once('c1_quick'); return; }
    if ((waited || s.year >= 500) && s.seen.c1_flakers && !s.seen.c1_lee) {
      const spots: [number, number][] = [[-1, 0], [1, 0], [0, 1], [0, -1]];
      const d = spots.find(([dx, dy]) => !cellAt(s.x + dx, s.y + dy).solid) ?? [-1, 0];
      s.flags.lee_x = s.x + d[0];
      s.flags.lee_y = s.y + d[1];
      yield* once('c1_lee');
      return;
    }
    if (s.x <= 4 && s.y >= 31 && s.y <= 32 && !s.flags.find1) { s.flags.find1 = 1; yield* hint('Behind the pond the rain has had nine thousand years at one of your pits.'); yield* giveAcc('raincup'); }
    if (s.y <= 27) yield* once('c1_rising');
    if (s.y <= 20 && s.keeper) yield* once('c1_flakers2');
    if (cellAt(s.x, s.y).g === 'scree' && s.keeper) yield* once('c1_frost');
    if (s.y <= 10) yield* once('c1_head');
    if (s.y <= 8 && s.seen.c1_head) { yield* once('c1_lake'); yield* once('c1_after'); }
    if (s.y <= 1) yield* hooks.chapter(2);
  },
  *bump(_x, _y, why) { if (why.startsWith('ICE')) yield* once('c1_blocked'); },
  goal() {
    const s = S();
    if (!s.seen.c1_lee) return 'GO NORTH TO THE GAP. ARROWS: LEAN.';
    if (!s.seen.c1_head) return 'FOLLOW THE ICE NORTH.';
    return s.flags.washed ? 'TAKE THE PASS NORTH.' : 'GO ON TO THE LAKE.';
  },
};

// ---------------------------------------------------------------- 2. THE NAMING

const MOOR = map('moor', [
  '##############################', '###########^^^^^^^############', '####......................####', '###........................###',
  '##..........................##', '##..........................##', '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~', '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
  '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~', '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~', '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,#', '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,#',
  '#,,%%,,,,,,,,,,,,,,,,,,,,,,,,#', '#,%%%%,,,,,,,,,,,,..,,,,,,,,,#', '#,,%%,,,,,,,,,,,,,......,,,,,#', '#,,,,,,,,,,,,,,,,,.p..p.,,,,,#',
  '#,,,,,,,,,,,,,,,,.p....p.,,,,#', '#,,,,,,,%%,,,,,,,.p....p.,,,,#', '#,,,,,,%%%%,,,,,,.p....p.,,,,#', '#,,,,,,,%%,,,,,,,,.p..p.,,,,,#',
  '#,,,,,,,,,,,,,,,,,......,,,,,#', '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,#', '#TTTTTTTTTTTTTTTTTTTTTTTTTTTT#', '#TTTTTTTTTTTTTTTTTTTTTTTTTTTT#',
  '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,#', '#,,,,%%,,,,,,,,,,,,,,,,%%,,,,#', '#,,,%%%,,,,,,,,,,,,,,,%%%%,,,#', '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,#',
  '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,#', '##############################',
]);

const CH2: Chapter = {
  n: 2, title: 'THE NAMING', music: 'c2', era: 2, wake: true, mountain: 6, startMap: 'moor', start: [15, 28], maps: { moor: MOOR },
  cell(x, y, ch) {
    const s = S();
    if (ch === 'T') return wood(phase(400) === x < 15, 400);
    if (ch === '~') return s.flags.bridge && x === s.flags.bank_x ? { g: 'water', gen: 'lying', seed: y } : { g: 'water', solid: true, why: 'THE WIDE. NO FORD.' };
    if (ch === 'p') return s.flags.bridge && !s.flags.tallhill ? { g: 'meadow', o: 'hole' } : { g: 'meadow', gen: 'stood', seed: x * 7 + y, solid: true };
    return base(ch);
  },
  actors() {
    return [{ id: 'seated', x: 21, y: 17, spr: 'seated', solid: true, talk: () => talkOnce('c2_seated', 'c2_seated_again') }];
  },
  *begin() { yield* once('c2_moor'); },
  *after(waited) {
    const s = S();
    if (s.x === 1 && s.y === 13 && !s.flags.find2) { s.flags.find2 = 1; s.offerings += 25; yield* hint('A hoard in the peat. Somebody meant to come back for it. Offerings +25.'); }
    if (s.x >= 17 && s.x <= 24 && s.y >= 13 && s.y <= 21) yield* once('c2_council');
    if (s.y === 10) {
      if (!s.seen.c2_council) {
        if (!s.flags.bankhint) { s.flags.bankhint = 1; yield* hint('The Keepers want the Council to name you first. The circle stands on the rise to the east.'); }
      } else if (!s.seen.c2_w1) { s.flags.bank_x = s.x; s.flags.bankwait = 1; yield* once('c2_w1'); return; }
    }
    if (waited && s.seen.c2_w1 && s.y === 10 && (s.flags.bankwait ?? 1) < 8) {
      s.flags.bank_x = s.x;
      s.flags.bankwait = (s.flags.bankwait ?? 1) + 1;
      yield* once(`c2_w${s.flags.bankwait}`);
      return;
    }
    if (s.flags.bridge && s.x === s.flags.bank_x && s.y >= 6 && s.y <= 9) yield* once(`c2_b${10 - s.y}`);
    if (s.y <= 1) yield* once('c2_exit');
  },
  goal() {
    const s = S();
    if (!s.seen.c2_council) return 'FIND THE COUNCIL ON THE EAST RISE.';
    if (!s.seen.c2_w1) return 'GO NORTH TO THE RIVER.';
    return s.flags.bridge ? 'CROSS THE BRIDGE NORTH.' : 'WAIT ON THE BANK. SPACE: WAIT.';
  },
};

// -------------------------------------------------------------- 3. THE DRAGGING

const plainRows = (w: number, h: number, ch: string): string[] => Array.from({ length: h }, () => ch.repeat(w));
const ROAD = map('road', plainRows(24, 12, '_'));
const CAMP = map('camp', plainRows(24, 14, 'n'));
const ROW = map('row', plainRows(24, 14, '_'));
const HAUL: [number, number][] = [[4, 4], [6, 4], [8, 4], [4, 6], [6, 6], [8, 6]];
const FIRES: [number, number][] = [[6, 6], [12, 9], [15, 4]];

const person = (id: string, x: number, y: number, col: [number, number], talk?: () => Flow, seed = 0): Actor => ({ id, x, y, spr: '', gen: 'quick', era: 3, stage: 1, seed, col, solid: true, talk });

const CH3: Chapter = {
  n: 3, title: 'THE DRAGGING', music: 'c2', era: 3, wake: false, mountain: 7, startMap: 'road', start: [12, 5], maps: { road: ROAD, camp: CAMP, row: ROW },
  cell(x, y, ch) {
    const s = S();
    if (!s.flags.quick && !s.flags.pose_one) return base(ch);
    if (s.map === 'road' && y === 5 && x >= 4 && x <= 11) return { g: 'plain', o: x === 11 || x === 10 ? 'ball' : 'rope' };
    if (s.map === 'camp') {
      if (FIRES.some(([fx, fy]) => fx === x && fy === y)) return { g: 'dark', o: 'hearth', solid: true, light: 16 };
      if (x === 5 && y === 3) return { g: 'dark', o: 'lamp', solid: true, light: 12 };
      if ((x === 9 && y === 4) || (x === 14 && y === 11) || (x === 3 && y === 9)) return { g: 'dark', o: 'sledge', solid: true };
    }
    if (s.map === 'row') {
      if ((y === 2 || y === 12) && x % 2 === 1) return { g: 'plain', gen: 'stood', seed: x + y * 3, solid: true };
      if (x === 12 && y === 5) return { g: 'plain', o: 'plinth', solid: true };
    }
    return base(ch);
  },
  actors() {
    const s = S();
    const out: Actor[] = [];
    if (s.flags.pose_one === 4) out.push({ id: 'one', x: s.flags.one_x, y: s.flags.one_y, spr: '', gen: 'stood', seed: 61, solid: true });
    if (!s.flags.quick) return out;
    if (s.map === 'road') {
      HAUL.forEach(([x, y], i) => out.push(person(`h${i}`, x, y, [C.G, C.S], i === 3 ? () => playScene('c3_hauler') : undefined, i)));
      out.push({ id: 'brace', x: 15, y: 4, spr: 'brace', solid: true, talk: function* () {
        yield* playScene('c3_brace');
        yield* shift(() => { s.flags.night = 1; s.map = 'camp'; s.x = 18; s.y = 9; s.flags.ox = 9; s.flags.oy = 11; }, 30);
        yield* once('c3_night');
      } });
      out.push(person('weigh', 13, 7, [C.G, C.Y], () => playScene('c3_weigh'), 1));
      out.push(person('way', 17, 6, [C.G, C.C], () => playScene('c3_wayfinder'), 2));
    } else if (s.map === 'camp') {
      out.push({ id: 'thole', x: 4, y: 3, spr: 'thole', solid: true, talk: () => talkOnce('c3_thole', 'c3_thole') });
      if (!s.seen.c3_guards) { out.push(person('g1', 20, 8, [C.G, C.B], undefined, 1)); out.push(person('g2', 20, 10, [C.G, C.B], undefined, 2)); }
      out.push(person('s1', 7, 7, [C.G, C.S], undefined, 3), person('s2', 13, 10, [C.G, C.S], undefined, 0));
    } else {
      out.push({ id: 'king', x: 13, y: 5, spr: 'king', solid: true });
      out.push({ id: 'brace', x: 9, y: 8, spr: 'brace', solid: true }, { id: 'thole', x: 10, y: 10, spr: 'thole', solid: true });
      [[7, 6], [8, 10], [15, 9], [16, 6], [17, 10]].forEach(([x, y], i) => out.push(person(`c${i}`, x, y, [C.G, i % 2 ? C.S : C.Y], undefined, i)));
    }
    return out;
  },
  *begin() { yield* once('c3_seize'); },
  *fx(name) {
    const s = S();
    if (name === 'quick') {
      sfx('ring');
      yield* shift(() => { s.flags.quick = 1; s.flags.sledge = 1; s.flags.night = 0; s.flags.ox = 13; s.flags.oy = 6; }, 40);
      return true;
    }
    if (name === 'dawn') { yield* shift(() => { s.flags.night = 0; }, 30); return true; }
    return false;
  },
  *after() {
    const s = S();
    if (s.map !== 'camp' || s.flags.ox !== 19 || s.flags.oy !== 9 || s.seen.c3_guards) return;
    if (!s.flags.thole) { yield* hint('The rope crews will not hear it from a girl alone. Find Thole first. Her sledge has the lamp.'); return; }
    yield* once('c3_guards');
    yield* once('c3_knife');
    yield* shift(() => { s.map = 'row'; s.x = 12; s.y = 8; s.flags.ox = 11; s.flags.oy = 8; }, 30);
    yield* once('c3_king');
    yield* shift(() => { s.flags.night = 1; }, 30);
    yield* once('c3_oath');
    yield* shift(() => { s.flags.night = 0; }, 30);
    yield* once('c3_raising');
    yield* once('c3_free');
    yield* leanOut('c3_lean', [0, -1]);
    sfx('step');
    yield* shift(() => {
      s.flags.one_x = s.flags.ox; s.flags.one_y = s.flags.oy; s.flags.pose_one = 4;
      s.flags.quick = 0; s.flags.sledge = 0; s.y -= 1; s.year += 100; s.steps++;
    }, 50);
    for (let f = 0; f < 70; f++) { drawField(); yield; }
    yield* once('c3_after');
  },
  goal() {
    const s = S();
    if (s.map === 'road') return 'WALK AS ONE. Z: TALK. FIND BRACE.';
    if (s.map === 'camp') return s.flags.thole ? 'REACH THE LASHINGS, EAST OF THE STONE.' : 'FIND THOLE. HER SLEDGE HAS THE LAMP.';
    return 'LEAN NORTH.';
  },
};

// -------------------------------------------------------------- 4. THE SHOULDER

const rx = (y: number): number => 8 + [0, 0, 1, 1, 1, 0, 0, -1][((y % 8) + 8) % 8];
function climb(): MapDef {
  const rows: string[] = [];
  for (let y = 0; y < 56; y++) {
    let r = '';
    const lw = 3 + ((y * 7) % 3 === 0 ? 1 : 0), rw = 4 + ((y * 5) % 4 === 0 ? 1 : 0);
    for (let x = 0; x < 20; x++) {
      let c = y < 30 ? ':' : ',';
      if (y === 0 || y === 55 || x < lw || x >= 20 - rw) c = '#';
      else if (y >= 1 && y <= 5) c = x >= 6 && x <= 12 ? '=' : '#';
      else if (y === 14) c = x === rx(14) ? 'G' : 'W';
      else if (x === rx(y) || x === rx(y + 1)) c = '-';
      else if (y >= 6 && y <= 13) c = '+';
      else if (y === 30) c = 'c';
      else if (y >= 21 && y <= 25 && x >= 12 && x <= 15) c = '^';
      if (y === 3 && x === 9) c = 'X';
      r += c;
    }
    rows.push(r);
  }
  return map('climb', rows);
}
const STATIONS = [46, 42, 36, 26, 18];

const CH4: Chapter = {
  n: 4, title: 'THE SHOULDER', music: 'c4', era: 4, wake: true, mountain: 11, startMap: 'climb', start: [rx(53), 53], maps: { climb: climb() },
  cell(x, y, ch) {
    const s = S();
    if (s.flags.socket && !s.flags.collapsed && ch !== 'X') return { ...base(ch === 'G' ? 'W' : ch), solid: true, why: 'THE SOCKET HOLDS YOU.' };
    if (ch === 'G') return s.flags.gate_open ? { g: 'road' } : { g: 'wall', o: 'gate', solid: true, why: 'THE GATE. IT OPENS WHEN AGAIN PASSES.' };
    if (ch === 'X') return { g: s.flags.collapsed ? 'gravel' : 'floor', o: 'socket' };
    if (ch === '=' && s.flags.collapsed) return { g: 'gravel' };
    return base(ch);
  },
  actors() {
    const out: Actor[] = [];
    for (const y of STATIONS) for (const dx of [-2, 2]) out.push({ id: `st${y}${dx}`, x: rx(y) + dx, y, spr: '', gen: 'stood', seed: y + dx, solid: true });
    out.push({ id: 'kingstood', x: 5, y: 52, spr: '', gen: 'stood', seed: 9, col: [C.G, C.Y], solid: true, talk: () => playScene('c3_kingstood') });
    out.push({ id: 'one', x: rx(53), y: 54, spr: '', gen: 'stood', seed: 61, solid: true });
    if (!S().flags.collapsed) out.push({ id: 'seated', x: 12, y: 9, spr: 'seated', solid: true, talk: () => talkOnce('c4_seated', 'c4_seated') });
    return out;
  },
  *begin() { yield* once('c4_road'); },
  *after(waited) {
    const s = S();
    const pushed = function* (): Flow<boolean> {
      if (!s.flags.pushed) return false;
      s.flags.pushed = 0;
      s.seen.c4_walkers = 0;
      const ny = Math.min(46, s.y + 6);
      yield* shift(() => { s.y = ny; s.x = rx(ny); }, 24);
      yield* playScene('c4_pushed');
      return true;
    };
    for (const st of STATIONS) if (s.y === st && !s.flags[`station${st}`]) { s.flags[`station${st}`] = 1; s.offerings += 10; toast('STATION OFFERINGS +10'); }
    if (s.y <= 42) yield* once('c4_steps');
    if (s.y <= 37) { yield* once('c4_walkers'); if (yield* pushed()) return; }
    if (s.y <= 30) yield* once('c4_again');
    if (s.y <= 26) yield* once('c4_seaters');
    if (cellAt(s.x, s.y).g === 'snow') yield* once('c4_frost');
    if (s.y <= 18) yield* once('c4_mason');
    if (s.flags.gate_seen && !s.flags.gate_open && s.flags.passnow) { s.flags.gate_open = 1; yield* once('c4_gate_open'); }
    if (s.y <= 12) yield* once('c4_city');
    if (s.x === 9 && s.y === 3 && !s.flags.socket) { s.flags.socket = 1; yield* once('c4_socket'); return; }
    if (s.flags.socket && (waited || s.seen.c4_mine)) { yield* once('c4_mine'); yield* once('c4_take'); }
  },
  *bump(_x, _y, why) { if (why.startsWith('THE GATE')) { S().flags.gate_seen = 1; yield* once('c4_gate_shut'); } },
  goal() {
    const s = S();
    if (s.flags.socket) return 'SPACE: WAIT.';
    if (s.y > 15) return s.flags.gate_seen && !s.flags.gate_open ? 'WAIT FOR AGAIN TO PASS.' : 'CLIMB THE ROAD.';
    return 'GO UP TO THE SOCKET.';
  },
};

// -------------------------------------------------------------- 5. THE LONG SIT

const SHOULDER = map('shoulder', [
  '####################', '####....############', '###......###########', '###..........#######', '##...=====...#######',
  '##...==X==......####', '##...=====.......###', '##...=====.......###', '##................##', '##................##',
  '##................##', '#..................#', '#..................#', '::::::::::::::::::::', 'ffffffffffffffffffff',
  'ffffffffffffffffffff', 'ffffffffffffffffffff',
]);
const SIT: [string, number][] = [
  ['c5_01', 100], ['c5_02', 100], ['c5_03', 100], ['c5_04', 100], ['c5_05', 100], ['c5_06', 100], ['c5_07', 1000], ['c5_08', 1000], ['c5_09', 1000],
  ['c5_10', 22000], ['c5_11', 24000], ['c5_12', 21000], ['c5_13', 25000], ['c5_14', 23000], ['c5_15', 22000], ['c5_16', 24000], ['c5_17', 23000], ['c5_18', 24000], ['c5_19', 23200],
];
const THORNS: [number, number][] = [[14, 6], [16, 7], [13, 9], [17, 9], [15, 10]];
const sit = (): number => S().flags.sit ?? 0;

const CH5: Chapter = {
  n: 5, title: 'THE LONG SIT', music: 'c5', era: 5, wake: false, mountain: 0, startMap: 'shoulder', start: [10, 8], maps: { shoulder: SHOULDER },
  cell(x, y, ch) {
    const s = S();
    const n = sit();
    const frozen = n < SIT.length || !(x === 10 && y === 9);
    const lock = (c: Cell): Cell => (frozen && !c.solid ? { ...c, solid: true, why: n < SIT.length ? 'SPACE: WAIT.' : 'SOUTH.' } : c);
    const iceRows = s.flags.ice3 ? 3 : s.flags.icetop === n ? 2 : 0;
    if (y < iceRows) return { g: 'ice', solid: true };
    if (ch === 'f') {
      const lit = n < 8 ? (x * 7 + y * 13) % 5 === 0 : n >= SIT.length && x === 10 && y === 15;
      return { g: 'dark', solid: true, light: lit ? (n >= SIT.length ? 6 : 3) : 0, o: n >= 8 && n < SIT.length && (x * 5 + y * 3) % 4 === 0 ? undefined : undefined, gen: n >= 8 && (x * 5 + y * 3) % 3 === 0 ? 'stood' : undefined, oc: [C.D, C.D], seed: x + y };
    }
    if (ch === '=') return lock({ g: n >= 4 ? 'gravel' : 'floor' });
    if (ch === 'X') return { g: 'floor', o: 'socket', solid: true };
    if (n >= 6 && x === 16 && y === 3) return { g: 'rock', o: 'door', solid: true, why: 'THE DOOR. THE NUMBERS SAY NO.' };
    if (n >= 6 && THORNS.some(([tx, ty]) => tx === x && ty === y)) return { g: 'scree', o: 'thorn', solid: true };
    if (n >= 4 && n < 8 && x === 4 && y === 10) return { g: 'scree', o: 'scope', solid: true };
    if (n >= 4 && n < 8 && ((x === 6 && y === 11) || (x === 3 && y === 12))) return { g: 'scree', o: 'w_dome', solid: true, light: 5 };
    if (n < 2 && ((x === 12 && y === 10) || (x === 8 && y === 11))) return { g: 'scree', o: 'w_camp', oc: [C.E, C.S], solid: true, light: 5 };
    return lock(base(ch === '.' ? ':' : ch));
  },
  actors() {
    const s = S();
    const out: Actor[] = [];
    if (sit() >= 2) out.push({ id: 'seated', x: 7, y: 5, spr: 'seated', solid: true });
    if (s.count) out.push({ id: 'count', x: 11, y: 8, spr: 'count', solid: true });
    return out;
  },
  *begin() { toast('SPACE: WAIT.'); },
  waitYears() { return SIT[Math.min(SIT.length - 1, sit())][1]; },
  *after(waited) {
    const s = S();
    const n = sit();
    if (waited && n < SIT.length) { s.flags.sit = n + 1; yield* playScene(SIT[n][0]); return; }
    if (!waited && n >= SIT.length) yield* once('c5_stand');
  },
  *fx(name) {
    const s = S();
    if (name === 'ice1' || name === 'ice2') { yield* shift(() => { s.flags.icetop = sit(); }, 40); return true; }
    if (name === 'ice3') { yield* shift(() => { s.flags.ice3 = 1; }, 50); return true; }
    if (name === 'standing') { yield* shift(() => { s.flags.stoodall = 1; }, 50); return true; }
    if (name === 'leavers') { for (let f = 0; f < 110; f++) { s.flags.leavers = f; drawField(); yield; } s.flags.leavers = 200; return true; }
    return false;
  },
  sky() {
    const s = S();
    for (let x = 0; x < 160; x += 3) if ((x * 7) % 11 < 4) for (let y = 0; y < 12; y += 2) if ((x + y) % 5 === 0) fxDot(x, y, C.N);
    skyBand();
    const lv = s.flags.leavers ?? 0;
    if (lv > 0 && lv < 200) for (let i = 0; i < 7; i++) { const x = 20 + i * 19; for (let y = 11; y > 11 - Math.min(11, Math.floor(lv / 8) - i); y--) fxDot(x, y, C.C); }
  },
  goal() { return sit() < SIT.length ? 'SPACE: WAIT.' : 'LEAN SOUTH.'; },
};

import { px, rectD } from '../gfx/screen';
const fxDot = (x: number, y: number, c: number): void => px(x, y, c);
const skyBand = (): void => { rectD(0, 3, 160, 5, C.Y, 5); rectD(0, 5, 160, 2, C.Y, 10); };

// --------------------------------------------------------------- 6. THE CARRIER

function descent(): MapDef {
  const rows: string[] = [];
  for (let y = 0; y < 64; y++) {
    let r = '';
    const wide = y >= 18 && y <= 30 ? 1 : y >= 53 ? 2 : 3;
    const lw = wide + ((y * 7) % 3 === 0 ? 1 : 0), rw = wide + ((y * 5) % 4 === 0 ? 1 : 0);
    for (let x = 0; x < 20; x++) {
      let c = y < 14 ? ':' : y < 18 ? ',' : y < 29 ? '_' : y < 42 ? ',' : '.';
      const road = x === rx(y) || x === rx(y + 1);
      if (y === 0 || y === 63 || x < lw || x >= 20 - rw) c = '#';
      else if (y >= 32 && y <= 35) c = x === rx(33) ? 'b' : '~';
      else if (y >= 40 && y <= 41) c = 'T';
      else if (road && y < 53) c = '-';
      else if (y >= 18 && y <= 28 && (x * 3 + y * 5) % 4 === 0 && Math.abs(x - rx(y)) > 1) c = 'p';
      r += c;
    }
    rows.push(r);
  }
  return map('descent', rows);
}
const DROP = { door: [10, 60], hearth: [8, 57], girl: [9, 56], lee: [12, 56] };
const DROP_THORNS: [number, number][] = [[5, 55], [14, 55], [4, 58], [15, 58], [6, 60], [13, 61], [16, 60]];
const iceRow = (): number => Math.floor((S().flags.ice6 ?? -400) / 100);

function* finale(): Flow {
  const s = S();
  if (!s.seen.c6_read || !s.seen.c6_lee || s.seen.c6_ice) return;
  yield* shift(() => { s.flags.icefinal = 1; }, 50);
  yield* once('c6_ice');
  s.countShown = 0;
  yield* once('c6_zero');
}

const CH6: Chapter = {
  n: 6, title: 'THE CARRIER', music: 'c6', era: 6, wake: false, mountain: 9, startMap: 'descent', start: [rx(2), 2], maps: { descent: descent() },
  cell(x, y, ch) {
    const s = S();
    if (ch !== '#' && (y < iceRow() || (s.flags.icefinal && y < 54))) return { g: 'ice', solid: true, why: 'THE ICE.' };
    if (ch === 'T') return wood(phase(400) === x < 10, 400);
    if (ch === 'b') return { g: 'water', gen: 'lying', seed: y };
    if (ch === 'p') return { g: 'plain', gen: 'stood', seed: x * 5 + y, solid: true };
    if (x === DROP.door[0] && y === DROP.door[1]) return { g: 'rock', o: s.flags.ending ? 'door_open' : 'door', solid: true, why: 'THE DOOR.' };
    if (y >= 60 && y <= 61 && x >= 8 && x <= 12) return { g: 'rock', solid: true };
    if (x === DROP.hearth[0] && y === DROP.hearth[1]) return { g: 'meadow', o: 'hearth', solid: true, light: 14 };
    if (DROP_THORNS.some(([tx, ty]) => tx === x && ty === y)) return { g: 'meadow', o: 'thorn', solid: true };
    if (y >= 54 && ((x === 6 && y === 56) || (x === 7 && y === 59) || (x === 14 && y === 57))) return { g: 'meadow', o: 'w_camp', oc: [C.E, C.S], solid: true, light: 5 };
    return base(ch);
  },
  actors() {
    const s = S();
    const out: Actor[] = [
      { id: 'seated', x: rx(1) - 2, y: 2, spr: 'seated', solid: true },
      { id: 'one', x: rx(26) - 1, y: 26, spr: '', gen: 'stood', seed: 61, col: [C.G, C.L], solid: true },
      { id: 'lee', x: DROP.lee[0], y: DROP.lee[1], spr: '', gen: 'stood', seed: 3, solid: true, talk: function* () { if (s.seen.c6_drop) { if (yield* once('c6_lee')) yield* finale(); else yield* say('LEE', 'Warm.'); } } },
      { id: 'girl', x: DROP.girl[0], y: DROP.girl[1], spr: 'keeper', solid: true, talk: function* () { if (yield* once('c6_read')) yield* finale(); else yield* say('GIRL', 'Stalm.'); } },
    ];
    return out;
  },
  *begin() { yield* once('c6_start'); },
  *after() {
    const s = S();
    if (s.us) s.mass = Math.min(1, s.mass + 0.01);
    if (s.y < 53) {
      s.flags.ice6 = (s.flags.ice6 ?? -400) + 85;
      if (s.y <= iceRow()) {
        temp6();
        yield* playScene('lose_6');
        yield* shift(() => { s.mass = Math.max(0.1, s.mass - 0.2); const ny = Math.min(52, s.y + 3); s.y = ny; s.x = rx(ny); s.flags.ice6 = (ny - 5) * 100; s.year += 300; }, 30);
        return;
      }
    }
    if (s.y >= 10) yield* once('c6_station');
    if (s.y >= 16) yield* once('c6_outriders');
    if (s.y >= 20) yield* once('c6_city');
    if (s.y >= 26) yield* once('c6_one');
    if (s.y >= 30) yield* once('c6_tillers');
    if (s.y === 33) yield* once('c6_bridge_a');
    if (s.y === 34) yield* once('c6_bridge_b');
    if (s.y >= 54) yield* once('c6_drop');
  },
  goal() {
    const s = S();
    if (s.y < 54) return 'GO SOUTH. THE ICE FOLLOWS.';
    return !s.seen.c6_read ? 'Z: SPEAK TO THE GIRL.' : !s.seen.c6_lee ? 'Z: SPEAK TO THE STOOD BY THE DOOR.' : 'STAND.';
  },
};
import { temp } from '../ui/dialogue';
const temp6 = (): void => { temp.n = 300; };

export const CH: Record<number, Chapter> = { 1: CH1, 2: CH2, 3: CH3, 4: CH4, 5: CH5, 6: CH6 };
void V;
void toast;
