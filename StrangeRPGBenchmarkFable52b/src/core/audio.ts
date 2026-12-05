// Sound effects and a slow generated score, all synthesized. Nothing plays until the first key press.
import { G } from '../game';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let musicGain: GainNode | null = null;

export function unlock(): void {
  if (ctx || typeof AudioContext === 'undefined') return;
  try {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    musicGain = ctx.createGain();
    musicGain.gain.value = 0.5;
    musicGain.connect(master);
  } catch { ctx = null; }
}

export function setMuted(m: boolean): void {
  G.muted = m;
  if (master && ctx) master.gain.setTargetAtTime(m ? 0 : 0.5, ctx.currentTime, 0.02);
}

function tone(type: OscillatorType, f0: number, f1: number, dur: number, vol: number, when = 0, out: AudioNode | null = master): void {
  if (!ctx || !out) return;
  const t = ctx.currentTime + when;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noise(dur: number, vol: number, cutoff: number, when = 0): void {
  if (!ctx || !master) return;
  const t = ctx.currentTime + when;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = cutoff;
  const g = ctx.createGain();
  g.gain.value = vol;
  src.connect(f).connect(g).connect(master);
  src.start(t);
}

export function sfx(name: string): void {
  if (!ctx) return;
  switch (name) {
    case 'blip': tone('square', 620, 620, 0.03, 0.04); break;
    case 'word': tone('sine', 98, 82, 0.12, 0.3); break;
    case 'ok': tone('square', 660, 990, 0.07, 0.06); break;
    case 'no': tone('square', 160, 110, 0.12, 0.07); break;
    case 'step': tone('sine', 70, 38, 0.22, 0.5); noise(0.16, 0.25, 320); break;
    case 'bump': tone('sine', 55, 40, 0.1, 0.35); break;
    case 'expo': noise(0.3, 0.07, 2400); break;
    case 'ring': tone('sine', 932, 928, 0.9, 0.12); tone('sine', 1397, 1390, 0.6, 0.06); tone('triangle', 466, 464, 0.5, 0.08); break;
    case 'hit': noise(0.08, 0.3, 1800); tone('square', 180, 90, 0.08, 0.08); break;
    case 'cut': noise(0.05, 0.2, 5000); break;
    case 'heal': tone('triangle', 440, 660, 0.18, 0.1); break;
    case 'gain': tone('triangle', 523, 523, 0.1, 0.1); tone('triangle', 659, 659, 0.1, 0.1, 0.09); tone('triangle', 784, 784, 0.2, 0.1, 0.18); break;
    case 'quake': noise(0.8, 0.5, 140); tone('sine', 44, 30, 0.8, 0.5); break;
    case 'stand': tone('sine', 220, 110, 0.5, 0.12); break;
    case 'heir': tone('square', 392, 523, 0.1, 0.05); break;
    case 'die': tone('sawtooth', 220, 55, 0.25, 0.08); break;
    case 'win': [392, 494, 587, 784].forEach((f, i) => tone('triangle', f, f, 0.25, 0.1, i * 0.12)); break;
    case 'lose': [330, 277, 220, 147].forEach((f, i) => tone('triangle', f, f, 0.35, 0.1, i * 0.2)); break;
    case 'comet': tone('sine', 1760, 880, 1.2, 0.05); tone('sine', 2637, 1318, 1.2, 0.03); break;
    case 'cold': noise(0.4, 0.15, 6000); tone('sine', 1244, 622, 0.4, 0.05); break;
    case 'burn': noise(0.35, 0.3, 900); break;
  }
}

// The score: one voice that plays slow notes from a five-note scale. Each chapter has its own scale and pace.
const MODES: Record<string, { root: number; scale: number[]; gap: number; wave: OscillatorType }> = {
  title: { root: 110, scale: [0, 3, 7, 10, 12], gap: 2.6, wave: 'triangle' },
  c1: { root: 98, scale: [0, 2, 7, 9, 14], gap: 2.4, wave: 'sine' },
  c2: { root: 110, scale: [0, 3, 5, 7, 10], gap: 2.0, wave: 'triangle' },
  c3: { root: 147, scale: [0, 2, 4, 7, 9], gap: 0.42, wave: 'square' },
  c4: { root: 123, scale: [0, 2, 5, 7, 9], gap: 1.6, wave: 'triangle' },
  c5: { root: 82, scale: [0, 5, 7, 12, 17], gap: 4.2, wave: 'sine' },
  c6: { root: 92, scale: [0, 1, 5, 7, 8], gap: 2.2, wave: 'triangle' },
  fight: { root: 110, scale: [0, 3, 5, 6, 10], gap: 0.5, wave: 'square' },
  quickfight: { root: 147, scale: [0, 3, 5, 6, 10], gap: 0.25, wave: 'square' },
};
let mode = '';
let nextAt = 0;
let stepIx = 0;
let seed = 7;
const rnd = (): number => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };

export function music(m: string): void { if (m !== mode) { mode = m; stepIx = 0; } }

/** Called every frame. Schedules notes a little ahead of the clock. */
export function pump(): void {
  if (!ctx || !musicGain || !mode) return;
  const md = MODES[mode];
  if (!md) return;
  if (nextAt < ctx.currentTime) nextAt = ctx.currentTime + 0.05;
  while (nextAt < ctx.currentTime + 0.3) {
    const fast = md.gap < 1;
    const deg = fast ? md.scale[(stepIx * 2 + (stepIx % 3 === 0 ? 1 : 0)) % md.scale.length] : md.scale[Math.floor(rnd() * md.scale.length)];
    const oct = fast ? (stepIx % 8 < 4 ? 1 : 2) : rnd() < 0.3 ? 2 : 1;
    const f = md.root * oct * Math.pow(2, deg / 12);
    const rest = !fast && rnd() < 0.25;
    if (!rest) {
      tone(md.wave, f, f, fast ? md.gap * 0.9 : md.gap * 1.6, fast ? 0.035 : 0.07, nextAt - ctx.currentTime, musicGain);
      if (!fast && rnd() < 0.4) tone('sine', f / 2, f / 2, md.gap * 2, 0.06, nextAt - ctx.currentTime, musicGain);
    }
    nextAt += md.gap * (fast ? 1 : 0.75 + rnd() * 0.6);
    stepIx++;
  }
}
