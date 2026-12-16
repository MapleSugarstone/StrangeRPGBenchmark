// Generative chiptune music engine.
// Seeded motifs + modal scales + section evolution so no two loops are identical.
// Pure Web Audio API — no assets, no DOM at module load (AudioContext guarded).

// --- Scales (semitone offsets from root) ---
const SCALES: Record<string, number[]> = {
  lydia: [0, 2, 4, 6, 7, 9, 11],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  minor: [0, 2, 3, 5, 7, 8, 10],
  pentatonic: [0, 2, 4, 7, 9],
  whole_tone: [0, 2, 4, 6, 8, 10],
};

export interface Mood {
  root: number;        // MIDI note number
  scale: number[];     // semitone offsets
  tempo: number;       // BPM
  wave: OscillatorType;
  density: number;     // 0..1 probability of note per step
  decay: number;       // note decay seconds
  bassWave: OscillatorType;
  perc: boolean;       // add percussion layer (boss)
}

// Per-chapter moods. ch1 warm-lamp, ch2 static, ch3 gravity, ch4 choir, ch5 march, ch6 void.
export const CHAPTER_MOODS: Mood[] = [
  { root: 62, scale: SCALES.lydia, tempo: 100, wave: "triangle", density: 0.6, decay: 0.3, bassWave: "triangle", perc: false },
  { root: 60, scale: SCALES.phrygian, tempo: 110, wave: "square", density: 0.7, decay: 0.2, bassWave: "square", perc: false },
  { root: 57, scale: SCALES.dorian, tempo: 80, wave: "triangle", density: 0.5, decay: 0.4, bassWave: "sine", perc: false },
  { root: 55, scale: SCALES.minor, tempo: 95, wave: "sawtooth", density: 0.65, decay: 0.25, bassWave: "triangle", perc: false },
  { root: 58, scale: SCALES.minor, tempo: 130, wave: "square", density: 0.75, decay: 0.15, bassWave: "square", perc: true },
  { root: 50, scale: SCALES.whole_tone, tempo: 70, wave: "sine", density: 0.4, decay: 0.5, bassWave: "sine", perc: false },
];

export const BOSS_MOOD: Mood = {
  root: 53, scale: SCALES.phrygian, tempo: 140, wave: "sawtooth", density: 0.8, decay: 0.12, bassWave: "square", perc: true,
};

// --- Act 2 (The Margin) moods ---
// ch7 draft-space calm (whole-tone, sparse), ch8 filing stacks (low phrygian,
// percussive dread), ch9 approach (near-silence), Act 2 bosses (fast phrygian).
export const MARGIN_MOOD: Mood = {
  root: 57, scale: SCALES.whole_tone, tempo: 66, wave: "sine", density: 0.35, decay: 0.6, bassWave: "sine", perc: false,
};
export const STACKS_MOOD: Mood = {
  root: 50, scale: SCALES.phrygian, tempo: 84, wave: "triangle", density: 0.5, decay: 0.35, bassWave: "square", perc: true,
};
export const BLANK_MOOD: Mood = {
  root: 62, scale: SCALES.whole_tone, tempo: 50, wave: "sine", density: 0.15, decay: 0.9, bassWave: "sine", perc: false,
};
export const ACT2_BOSS_MOOD: Mood = {
  root: 51, scale: SCALES.phrygian, tempo: 148, wave: "sawtooth", density: 0.8, decay: 0.12, bassWave: "square", perc: true,
};

// --- Seeded RNG (mulberry32) ---
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// --- Motif generation ---
interface Motif {
  degrees: number[];   // scale degrees (can be negative for octave down)
  rhythm: number[];    // steps per note
}

function genMotif(rng: () => number, scaleLen: number): Motif {
  const len = 4 + Math.floor(rng() * 5); // 4-8 notes
  const degrees: number[] = [];
  const rhythm: number[] = [];
  let deg = Math.floor(rng() * scaleLen);
  for (let i = 0; i < len; i++) {
    degrees.push(deg);
    // rhythm: mostly 1 step, occasionally 2 (dotted)
    rhythm.push(rng() < 0.75 ? 1 : 2);
    // walk: step up/down/leap
    const r = rng();
    if (r < 0.4) deg += 1;
    else if (r < 0.7) deg -= 1;
    else if (r < 0.85) deg += 2;
    else deg -= 2;
    // clamp to reasonable range
    if (deg < -2) deg = -2;
    if (deg > scaleLen + 2) deg = scaleLen + 2;
  }
  return { degrees, rhythm };
}

// --- Variation operations ---
type VarOp = "transpose" | "invert" | "rhythm" | "octave" | "none";

function applyVariation(motif: Motif, op: VarOp, rng: () => number, scaleLen: number): Motif {
  const m = { degrees: [...motif.degrees], rhythm: [...motif.rhythm] };
  switch (op) {
    case "transpose": {
      const t = rng() < 0.5 ? 1 : -1;
      m.degrees = m.degrees.map(d => d + t);
      break;
    }
    case "invert": {
      // mirror around first note
      const pivot = m.degrees[0];
      m.degrees = m.degrees.map(d => 2 * pivot - d);
      break;
    }
    case "rhythm": {
      // shift rhythm: rotate by 1
      if (m.rhythm.length > 1) {
        const first = m.rhythm.shift()!;
        m.rhythm.push(first);
      }
      break;
    }
    case "octave": {
      m.degrees = m.degrees.map(d => (rng() < 0.5 ? d + scaleLen : d - scaleLen));
      break;
    }
    case "none": break;
  }
  return m;
}

// --- Sequencer ---
export class Sequencer {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private mood: Mood = CHAPTER_MOODS[0];
  private seed = 12345;
  private rng: () => number = mulberry32(12345);
  private motif: Motif = { degrees: [], rhythm: [] };
  private sectionCount = 0;
  private nextNoteTime = 0;
  private stepIndex = 0;
  private timerId: ReturnType<typeof setInterval> | null = null;
  private playing = false;
  private wantsPlaying = false;
  private _muted = false;

  // Lookahead scheduling
  private readonly LOOKAHEAD_MS = 25;   // how often to check
  private readonly SCHEDULE_AHEAD = 0.1; // seconds to schedule ahead

  start(mood: Mood, seed?: number) {
    if (seed !== undefined) this.seed = seed;
    // Re-seed the motif whenever the mood or seed changes (new chapter / boss).
    if (mood !== this.mood || seed !== undefined) {
      this.mood = mood;
      this.rng = mulberry32(this.seed);
      this.sectionCount = 0;
      this.stepIndex = 0;
      this.motif = genMotif(this.rng, mood.scale.length);
    }
    this.wantsPlaying = true;
    this.ensureCtx();
    this.kickTimer();
  }

  // (Re)start the scheduling timer if music should be playing and not muted.
  private kickTimer() {
    if (this.timerId !== null) return;
    if (!this.wantsPlaying || this._muted || !this.ctx) return;
    this.playing = true;
    this.nextNoteTime = this.ctx.currentTime + 0.05;
    this.timerId = setInterval(() => this.schedule(), this.LOOKAHEAD_MS);
  }

  stop() {
    this.wantsPlaying = false;
    this.playing = false;
    if (this.timerId !== null) { clearInterval(this.timerId); this.timerId = null; }
  }

  setMood(mood: Mood, seed?: number) { this.start(mood, seed); }

  // One-shot blip for the Lamp Tuning minigame (same synth as the score).
  blip(midi: number, wave: OscillatorType = "triangle", vol = 0.25, decay = 0.25) {
    if (this._muted) return;
    this.ensureCtx();
    if (!this.ctx) return;
    this.playNote(this.ctx.currentTime + 0.01, midi, wave, decay, vol);
  }

  setMuted(m: boolean) {
    this._muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.5;
    if (m) {
      // Silence now, but remember we want music so unmuting resumes it.
      this.playing = false;
      if (this.timerId !== null) { clearInterval(this.timerId); this.timerId = null; }
    } else {
      this.kickTimer();
    }
  }

  get muted() { return this._muted; }
  get isPlaying() { return this.playing; }

  private ensureCtx() {
    if (this.ctx) return;
    try {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this._muted ? 0 : 0.5;
      this.master.connect(this.ctx.destination);
    } catch { /* no Web Audio */ }
  }

  private schedule() {
    if (!this.ctx || !this.master || !this.playing) return;
    const beatSec = 60 / this.mood.tempo;
    const stepSec = beatSec / 2; // eighth notes
    while (this.nextNoteTime < this.ctx.currentTime + this.SCHEDULE_AHEAD) {
      this.scheduleStep(this.nextNoteTime, stepSec);
      this.nextNoteTime += stepSec;
      this.stepIndex++;
      // Section evolution: every 16 steps (8 beats), apply variation and new motif
      if (this.stepIndex % 16 === 0) {
        this.sectionCount++;
        const ops: VarOp[] = ["transpose", "invert", "rhythm", "octave", "none"];
        const op = ops[Math.floor(this.rng() * ops.length)];
        this.motif = applyVariation(this.motif, op, this.rng, this.mood.scale.length);
        // Every 4 sections, generate a fresh motif
        if (this.sectionCount % 4 === 0) {
          this.motif = genMotif(this.rng, this.mood.scale.length);
        }
      }
    }
  }

  private scheduleStep(time: number, stepSec: number) {
    const { scale, root, wave, density, decay, bassWave, perc } = this.mood;
    const scaleLen = scale.length;
    const motifPos = this.stepIndex % this.motif.rhythm.reduce((a, b) => a + b, 0);
    // Find which motif note we're on
    let acc = 0;
    let noteIdx = 0;
    for (let i = 0; i < this.motif.rhythm.length; i++) {
      acc += this.motif.rhythm[i];
      if (motifPos < acc) { noteIdx = i; break; }
      noteIdx = i;
    }
    const degree = this.motif.degrees[noteIdx % this.motif.degrees.length];

    // Melody: play on some steps based on density
    const isDownbeat = this.stepIndex % 4 === 0;
    if (this.rng() < density || isDownbeat) {
      const semitone = scale[((degree % scaleLen) + scaleLen) % scaleLen] + (degree >= scaleLen ? scaleLen : 0) - (degree < 0 ? scaleLen : 0);
      const midi = root + semitone;
      this.playNote(time, midi, wave, decay * 0.8, 0.18);
    }

    // Bass: on downbeats
    if (isDownbeat) {
      const bassDeg = this.sectionCount % 2 === 0 ? 0 : 2; // alternate root/third
      const bassSemi = scale[bassDeg % scaleLen];
      this.playNote(time, root - 12 + bassSemi, bassWave, decay * 1.2, 0.12);
    }

    // Percussion (boss): noise on beats
    if (perc && this.stepIndex % 2 === 0) {
      this.playNoise(time, 0.05, this.stepIndex % 8 === 0 ? 0.15 : 0.06);
    }
  }

  private playNote(time: number, midi: number, wave: OscillatorType, decay: number, vol: number) {
    if (!this.ctx || !this.master) return;
    const freq = 440 * Math.pow(2, (midi - 69) / 12);
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = wave;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + decay);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(time);
    osc.stop(time + decay + 0.01);
  }

  private playNoise(time: number, decay: number, vol: number) {
    if (!this.ctx || !this.master) return;
    const bufSize = this.ctx.sampleRate * decay;
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + decay);
    src.connect(gain);
    gain.connect(this.master);
    src.start(time);
  }

  dispose() {
    this.stop();
    if (this.ctx) { this.ctx.close(); this.ctx = null; this.master = null; }
  }
}

// Singleton
let _seq: Sequencer | null = null;
export function getSequencer(): Sequencer {
  if (!_seq) _seq = new Sequencer();
  return _seq;
}