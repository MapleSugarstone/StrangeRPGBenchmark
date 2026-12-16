// Synthesized sound effects — short square/noise blips.
// No assets; all generated from the Web Audio API. Guarded (no DOM at load).

let _ctx: AudioContext | null = null;
let _master: GainNode | null = null;
let _muted = false;

function ensureCtx(): AudioContext | null {
  if (_ctx) return _ctx;
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    _ctx = new AC();
    _master = _ctx.createGain();
    _master.gain.value = 0.35;
    _master.connect(_ctx.destination);
  } catch { return null; }
  return _ctx;
}

function blip(freq: number, dur: number, wave: OscillatorType, vol = 0.3, slideTo?: number) {
  const ctx = ensureCtx();
  if (!ctx || !_master || _muted) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = wave;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo !== undefined) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain);
  gain.connect(_master);
  osc.start(t);
  osc.stop(t + dur + 0.01);
}

function noise(dur: number, vol = 0.2, hp = false) {
  const ctx = ensureCtx();
  if (!ctx || !_master || _muted) return;
  const t = ctx.currentTime;
  const bufSize = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  if (hp) {
    const filt = ctx.createBiquadFilter();
    filt.type = "highpass";
    filt.frequency.value = 1000;
    src.connect(filt);
    filt.connect(gain);
  } else {
    src.connect(gain);
  }
  gain.connect(_master);
  src.start(t);
}

export type SfxName =
  | "menuMove" | "confirm" | "cancel" | "hit" | "crit" | "levelUp"
  | "chest" | "warp" | "encounter" | "victory" | "defeat" | "sigil" | "focus"
  | "timingPerfect" | "timingGood" | "stagger" | "reaction" | "poiseBreak";

export function playSfx(name: SfxName) {
  switch (name) {
    case "menuMove": blip(660, 0.05, "square", 0.15); break;
    case "confirm": blip(880, 0.08, "square", 0.2); break;
    case "cancel": blip(440, 0.08, "square", 0.15, 330); break;
    case "hit": noise(0.08, 0.25); blip(220, 0.06, "square", 0.2, 110); break;
    case "crit": noise(0.12, 0.3); blip(440, 0.1, "sawtooth", 0.25, 110); break;
    case "levelUp": blip(523, 0.1, "square", 0.2); setTimeout(() => blip(659, 0.1, "square", 0.2), 80); setTimeout(() => blip(784, 0.15, "square", 0.25), 160); break;
    case "chest": blip(784, 0.08, "triangle", 0.2); setTimeout(() => blip(988, 0.12, "triangle", 0.25), 60); break;
    case "warp": blip(330, 0.15, "sine", 0.2, 660); break;
    case "encounter": blip(110, 0.2, "sawtooth", 0.3, 55); noise(0.15, 0.2); break;
    case "victory": blip(523, 0.1, "square", 0.25); setTimeout(() => blip(659, 0.1, "square", 0.25), 100); setTimeout(() => blip(784, 0.1, "square", 0.25), 200); setTimeout(() => blip(1047, 0.2, "square", 0.3), 300); break;
    case "defeat": blip(220, 0.3, "sawtooth", 0.25, 110); break;
    case "sigil": blip(880, 0.06, "triangle", 0.2); setTimeout(() => blip(1175, 0.1, "triangle", 0.25), 50); break;
    case "focus": blip(1320, 0.04, "square", 0.12); break;
    // Combat-loop juice cues.
    case "timingPerfect": blip(1047, 0.07, "square", 0.25); setTimeout(() => blip(1568, 0.1, "square", 0.28), 55); break;
    case "timingGood": blip(880, 0.07, "square", 0.2); break;
    case "stagger": noise(0.14, 0.3); blip(160, 0.14, "sawtooth", 0.28, 80); break;
    case "reaction": blip(659, 0.06, "square", 0.22); setTimeout(() => blip(988, 0.08, "square", 0.24), 50); setTimeout(() => blip(1319, 0.1, "square", 0.26), 100); break;
    case "poiseBreak": noise(0.1, 0.28, true); blip(330, 0.1, "sawtooth", 0.22, 165); break;
  }
}

export function setSfxMuted(m: boolean) { _muted = m; }
export function isSfxMuted() { return _muted; }
export function initAudio() { ensureCtx(); }