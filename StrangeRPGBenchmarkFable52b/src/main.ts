// Entry point: wires the modules together, runs the loop, and exposes handles for tests.
import { G, fmt, setSaveSpace, save, load, type Flow } from './game';
import { C, W, H, PAL, present, fb, spr, cls, grab, put } from './gfx/screen';
import { attach, endFrame, hit } from './core/input';
import { unlock, pump, setMuted } from './core/audio';
import { hooks } from './ui/dialogue';
import { runBattle, current } from './ui/battleview';
import { fieldLoop, fxFlow, enterChapter, chapter, cellAt, V } from './world/field';
import { title, campMenu, selfName, credits } from './ui/menus';
import { stoneLook } from './art/sprites';
import { SCRIPT_ERRORS } from './story/script';

const canvas = document.getElementById('screen') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
const strata = document.getElementById('strata') as HTMLCanvasElement | null;

function fit(): void {
  const scale = Math.max(1, Math.floor(Math.min(window.innerWidth, window.innerHeight) / W));
  canvas.style.width = `${W * scale}px`;
  canvas.style.height = `${H * scale}px`;
  drawStrata();
}

const BAND = [C.I, C.P, C.S, C.G, C.D, C.I];
/** The page behind the square keeps the run as layers. Each finished chapter is a band as thick as the centuries spent in it. */
function drawStrata(): void {
  if (!strata) return;
  const w = (strata.width = Math.max(32, Math.ceil(window.innerWidth / 6)));
  const h = (strata.height = Math.max(32, Math.ceil(window.innerHeight / 6)));
  const c2 = strata.getContext('2d')!;
  c2.fillStyle = PAL[C.K];
  c2.fillRect(0, 0, w, h);
  let y = h;
  const bands = G.s.strata.slice(1).concat([G.s.chSteps]);
  bands.forEach((steps, i) => {
    const t = Math.max(2, Math.min(18, Math.round(steps / 5)));
    y -= t;
    for (let j = 0; j < t; j++) for (let x = 0; x < w; x++) {
      const on = ((x * 7 + (y + j) * 13 + i * 5) % 9) < (j === 0 ? 7 : 2);
      if (on) { c2.fillStyle = PAL[j === 0 ? BAND[i % 6] : C.D]; c2.fillRect(x, y + j, 1, 1); }
    }
  });
}

let lastIcon = '';
function tabState(): void {
  const s = G.s;
  const t = s.steps > 0 ? `Erratic - year ${fmt(s.year)}` : 'Erratic';
  if (document.title !== t) document.title = t;
  const key = `${s.ch}.${s.us}.${s.flags.cut ?? 0}.${s.flags.small ?? 0}`;
  if (key === lastIcon) return;
  lastIcon = key;
  const keep = grab();
  cls(0);
  const look = stoneLook({ jagged: s.ch === 1, small: !!s.flags.small, lichen: s.us, cut: !!s.flags.cut, rust: false, band: false });
  spr(look.base.s, 0, 0, look.base.c[0], look.base.c[1]);
  for (const o of look.over) spr(o.s, 0, 0, o.c[0], o.c[1]);
  const ic = document.createElement('canvas');
  ic.width = ic.height = 16;
  const c2 = ic.getContext('2d')!;
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const v = fb[y * W + x]; if (v) { c2.fillStyle = PAL[v]; c2.fillRect(x * 2, y * 2, 2, 2); } }
  put(keep);
  const link = document.getElementById('icon') as HTMLLinkElement | null;
  if (link) link.href = ic.toDataURL();
}

hooks.battle = runBattle;
hooks.fx = fxFlow;
hooks.chapter = function* (n: number): Flow { yield* enterChapter(n); drawStrata(); };
hooks.menu = campMenu;
hooks.selfname = selfName;
hooks.credits = credits;

function* root(): Flow {
  for (;;) {
    yield* title();
    drawStrata();
    yield* fieldLoop();
  }
}

let it = root();
function tick(): void {
  G.frame++;
  if (hit('mute')) setMuted(!G.muted);
  pump();
  try { it.next(); } catch (err) { console.error('erratic: flow error', err); errors.push(String(err)); it = root(); }
  endFrame();
}

const errors: string[] = SCRIPT_ERRORS.slice();
let last = performance.now();
let acc = 0;
function frame(now: number): void {
  acc = Math.min(100, acc + (now - last));
  last = now;
  let ran = false;
  while (acc >= 1000 / 60) { tick(); acc -= 1000 / 60; ran = true; }
  if (ran) { present(ctx); if (G.frame % 30 === 0) tabState(); }
  requestAnimationFrame(frame);
}

attach(window);
window.addEventListener('keydown', unlock);
window.addEventListener('pointerdown', () => { unlock(); canvas.focus(); });
window.addEventListener('resize', fit);
fit();
requestAnimationFrame(frame);

const api = {
  /** Run n frames at once and draw. Tests drive the game with this. */
  step(n = 1): void { for (let i = 0; i < n; i++) tick(); present(ctx); },
  get s() { return G.s; },
  G, V, errors, save, load, setSaveSpace,
  goal: (): string => chapter().goal(),
  restart(): void { it = root(); },
  get mode() { return G.mode; },
  cell: cellAt,
  actors: () => chapter().actors().map((a) => ({ id: a.id, x: a.x, y: a.y, talk: !!a.talk, solid: !!a.solid })),
  battle: current,
};
(window as unknown as { game: typeof api }).game = api;
(window as unknown as { __playtest: unknown }).__playtest = {
  state: () => ({ ch: G.s.ch, year: G.s.year, map: G.s.map, x: G.s.x, y: G.s.y, mass: Math.round(G.s.mass * 100), level: G.s.legend, keeper: G.s.keeper, steps: G.s.steps, fights: G.s.fights, offerings: G.s.offerings }),
  goal: () => chapter().goal(),
  events: () => G.events.splice(0),
};
