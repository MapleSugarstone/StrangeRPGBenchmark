import { Player, TRACKS, type Ev, type Section, type TrackDef } from './score.ts';

// Sound through the Web Audio API: short generated effects, and six chip voices that play what score.ts writes.
// Nothing here runs until the first key press, and the module loads in Node without a sound card.

type Wave = 'square' | 'triangle' | 'sawtooth' | 'noise';
interface Fx { w: Wave; f: number; to?: number; d: number; v?: number; delay?: number }

const SFX: Record<string, Fx[]> = {
  blip: [{ w: 'square', f: 620, d: 0.02, v: 0.05 }],
  next: [{ w: 'square', f: 520, to: 700, d: 0.05, v: 0.08 }],
  move: [{ w: 'square', f: 440, d: 0.03, v: 0.07 }],
  ok: [{ w: 'square', f: 520, d: 0.04, v: 0.09 }, { w: 'square', f: 780, d: 0.06, v: 0.09, delay: 0.04 }],
  back: [{ w: 'square', f: 400, to: 260, d: 0.07, v: 0.08 }],
  bump: [{ w: 'triangle', f: 110, d: 0.06, v: 0.2 }],
  menu: [{ w: 'square', f: 330, d: 0.04, v: 0.08 }, { w: 'square', f: 495, d: 0.05, v: 0.08, delay: 0.04 }],
  door: [{ w: 'noise', f: 300, d: 0.12, v: 0.12 }],
  chest: [{ w: 'square', f: 392, d: 0.06, v: 0.1 }, { w: 'square', f: 523, d: 0.06, v: 0.1, delay: 0.06 }, { w: 'square', f: 784, d: 0.12, v: 0.1, delay: 0.12 }],
  lift: [{ w: 'triangle', f: 160, to: 320, d: 0.1, v: 0.25 }],
  put: [{ w: 'triangle', f: 240, to: 110, d: 0.1, v: 0.25 }],
  open: [{ w: 'square', f: 262, to: 524, d: 0.15, v: 0.08 }],
  close: [{ w: 'square', f: 524, to: 262, d: 0.15, v: 0.08 }],
  thud: [{ w: 'noise', f: 90, d: 0.25, v: 0.3 }, { w: 'triangle', f: 70, to: 40, d: 0.3, v: 0.35 }],
  float: [{ w: 'triangle', f: 300, to: 900, d: 0.7, v: 0.15 }],
  emote: [{ w: 'square', f: 880, d: 0.05, v: 0.07 }],
  join: [{ w: 'square', f: 523, d: 0.08, v: 0.09 }, { w: 'square', f: 659, d: 0.08, v: 0.09, delay: 0.08 }, { w: 'square', f: 784, d: 0.16, v: 0.09, delay: 0.16 }],
  rest: [{ w: 'triangle', f: 392, d: 0.2, v: 0.2 }, { w: 'triangle', f: 523, d: 0.3, v: 0.2, delay: 0.2 }],
  fight: [{ w: 'sawtooth', f: 220, to: 55, d: 0.3, v: 0.12 }, { w: 'noise', f: 500, d: 0.2, v: 0.1, delay: 0.1 }],
  act: [{ w: 'square', f: 660, d: 0.04, v: 0.07 }],
  eact: [{ w: 'square', f: 196, d: 0.05, v: 0.09 }],
  warn: [{ w: 'square', f: 880, d: 0.07, v: 0.1 }, { w: 'square', f: 880, d: 0.07, v: 0.1, delay: 0.12 }],
  hit: [{ w: 'noise', f: 900, d: 0.07, v: 0.2 }, { w: 'triangle', f: 150, to: 80, d: 0.08, v: 0.2 }],
  rope: [{ w: 'sawtooth', f: 180, to: 240, d: 0.09, v: 0.08 }],
  heal: [{ w: 'triangle', f: 523, to: 784, d: 0.18, v: 0.2 }],
  heavy: [{ w: 'triangle', f: 200, to: 90, d: 0.14, v: 0.28 }],
  light: [{ w: 'triangle', f: 400, to: 800, d: 0.12, v: 0.16 }],
  ko: [{ w: 'square', f: 300, to: 60, d: 0.35, v: 0.1 }],
  win: [{ w: 'square', f: 523, d: 0.09, v: 0.09 }, { w: 'square', f: 659, d: 0.09, v: 0.09, delay: 0.09 }, { w: 'square', f: 784, d: 0.09, v: 0.09, delay: 0.18 }, { w: 'square', f: 1047, d: 0.25, v: 0.09, delay: 0.27 }],
  lose: [{ w: 'square', f: 330, to: 110, d: 0.6, v: 0.1 }],
  buy: [{ w: 'square', f: 988, d: 0.04, v: 0.08 }, { w: 'square', f: 1319, d: 0.1, v: 0.08, delay: 0.05 }],
  equip: [{ w: 'triangle', f: 330, d: 0.05, v: 0.2 }, { w: 'triangle', f: 440, d: 0.08, v: 0.2, delay: 0.05 }],
};

/** The pitch and wave of each speaker's text blip, so a voice can be told with the eyes shut. */
const VOICES: Record<string, [number, Wave]> = {
  gram: [330, 'triangle'], dram: [560, 'square'], loft: [880, 'triangle'], scruple: [500, 'square'], poise: [740, 'square'],
  bailiff: [185, 'sawtooth'], hundredweight: [185, 'sawtooth'], killick: [147, 'triangle'], clerk: [660, 'square'],
  auditor: [123, 'sawtooth'], registrar: [208, 'square'], kid: [988, 'square'], grain: [294, 'square'], lead: [98, 'triangle'],
  dispenser: [440, 'sawtooth'], reader: [262, 'triangle'], trapper: [220, 'square'], aunt: [784, 'triangle'],
};

/** Effects that play over the music: the music drops back while they sound. */
const DUCK: Record<string, number> = { win: 0.9, lose: 1.0, join: 0.6, chest: 0.5, rest: 0.7 };

const hz = (n: number): number => 440 * Math.pow(2, (n - 69) / 12);

export class Audio {
  private ac: AudioContext | null = null;
  private master: GainNode | null = null;
  private mus: GainNode | null = null;
  private echo: GainNode | null = null;
  private wobble: GainNode | null = null;
  private white: AudioBuffer | null = null;
  private lfsr: AudioBuffer | null = null;
  private waves: Record<string, PeriodicWave> = {};
  private name: string | null = null;
  private def: TrackDef | null = null;
  private player: Player | null = null;
  private bus: GainNode | null = null;
  private sec: Section | null = null;
  private secStart = 0;
  private idx = 0;
  private spb = 0.5;
  private timer: number | null = null;
  private lastBlip = 0;
  private intensity = 0;
  private flags: Record<string, number> = {};
  private plays = 0;
  /** The note sounding on each one-note voice, so the next note on that voice can cut it off. */
  private live: Record<string, { g: GainNode; end: number }> = {};
  muted = false;

  /** Browsers start audio only after a key or a click. */
  unlock(): void {
    if (this.ac) { if (this.ac.state === 'suspended') void this.ac.resume(); return; }
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    const ac = new AC();
    this.attach(ac, ac.destination);
  }

  /** Builds the voices on a context and sends every sound to one node. The soundtrack page passes its own. */
  attach(ac: AudioContext, out: AudioNode): void {
    if (this.ac) return;
    this.ac = ac;
    this.master = ac.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(out);
    this.mus = ac.createGain();
    this.mus.gain.value = 0.9;
    this.mus.connect(this.master);
    // One shared echo gives the bell and the breath voice their room.
    const delay = ac.createDelay(1);
    delay.delayTime.value = 0.31;
    const fb = ac.createGain();
    fb.gain.value = 0.33;
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2200;
    this.echo = ac.createGain();
    this.echo.connect(delay);
    delay.connect(lp); lp.connect(fb); fb.connect(delay); lp.connect(this.mus);
    // Two slow drifts in pitch on every oscillator, a few cents wide.
    this.wobble = ac.createGain();
    this.wobble.gain.value = 1;
    for (const [f, cents] of [[0.31, 4], [0.07, 5]]) {
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.frequency.value = f; g.gain.value = cents;
      o.connect(g); g.connect(this.wobble);
      o.start();
    }
    const len = ac.sampleRate;
    this.white = ac.createBuffer(1, len, len);
    const d = this.white.getChannelData(0);
    let x = 12345;
    for (let i = 0; i < len; i++) { x = (x * 1103515245 + 12345) & 0x7fffffff; d[i] = x / 0x3fffffff - 1; }
    // A short shift register loops with a pitch of its own: the metal tick.
    this.lfsr = ac.createBuffer(1, 93 * 8, len);
    const m = this.lfsr.getChannelData(0);
    let reg = 1;
    for (let i = 0; i < 93; i++) { const bit = (reg ^ (reg >> 6)) & 1; reg = (reg >> 1) | (bit << 14); for (let k = 0; k < 8; k++) m[i * 8 + k] = reg & 1 ? 0.8 : -0.8; }
    for (const duty of [0.125, 0.25, 0.5]) {
      const n = 24;
      const re = new Float32Array(n), im = new Float32Array(n);
      for (let k = 1; k < n; k++) im[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty);
      this.waves[String(duty)] = ac.createPeriodicWave(re, im);
    }
    if (this.name) { const n = this.name; this.name = null; this.music(n); }
  }

  private tone(w: Wave, f: number, to: number | undefined, t: number, d: number, v: number): void {
    const ac = this.ac, master = this.master;
    if (!ac || !master || this.muted) return;
    const g = ac.createGain();
    g.gain.setValueAtTime(v, t);
    g.gain.setValueAtTime(v, t + d * 0.6);
    g.gain.linearRampToValueAtTime(0, t + d);
    g.connect(master);
    if (w === 'noise') {
      const src = ac.createBufferSource();
      src.buffer = this.white;
      src.playbackRate.value = Math.max(0.05, f / 1000);
      src.connect(g);
      src.start(t, 0, d);
    } else {
      const o = ac.createOscillator();
      o.type = w;
      o.frequency.setValueAtTime(f, t);
      if (to) o.frequency.linearRampToValueAtTime(to, t + d);
      o.connect(g);
      o.start(t);
      o.stop(t + d + 0.02);
    }
  }

  /** Plays an effect. "blip:gram" is one letter of Gram's speech. */
  sfx(name: string): void {
    const ac = this.ac;
    if (!ac) return;
    const now = ac.currentTime;
    if (name.startsWith('blip')) {
      if (now - this.lastBlip < 0.05) return;
      this.lastBlip = now;
      const [f, w] = VOICES[name.slice(5)] ?? [620, 'square'];
      // Speech wanders a little in pitch, so a long line does not drone.
      this.tone(w, f * (1 + ((this.plays++ * 7) % 5 - 2) * 0.03), undefined, now, 0.025, w === 'triangle' ? 0.14 : 0.05);
      return;
    }
    const fx = SFX[name];
    if (!fx) return;
    // No effect sounds exactly the same twice running.
    const j = 1 + ((this.plays++ * 13) % 7 - 3) * 0.012;
    for (const p of fx) this.tone(p.w, p.f * j, p.to ? p.to * j : undefined, now + (p.delay ?? 0), p.d, p.v ?? 0.1);
    const duck = DUCK[name];
    if (duck && this.mus) {
      this.mus.gain.cancelScheduledValues(now);
      this.mus.gain.setValueAtTime(this.mus.gain.value, now);
      this.mus.gain.linearRampToValueAtTime(0.3, now + 0.04);
      this.mus.gain.setValueAtTime(0.3, now + duck);
      this.mus.gain.linearRampToValueAtTime(0.9, now + duck + 0.4);
    }
  }

  /** Sets something the music listens to: "intensity" from 0 to 1, or a flag such as "weight". */
  tune(k: string, v: number): void {
    if (k === 'intensity') this.intensity = Math.max(0, Math.min(1, v));
    else this.flags[k] = v;
  }

  music(name: string | null): void {
    if (name === this.name) return;
    this.name = name;
    const ac = this.ac;
    if (this.timer !== null) { clearInterval(this.timer); this.timer = null; }
    if (ac && this.bus) {
      // The old track fades under the new one.
      const old = this.bus;
      old.gain.setValueAtTime(old.gain.value, ac.currentTime);
      old.gain.linearRampToValueAtTime(0, ac.currentTime + 0.35);
      window.setTimeout(() => old.disconnect(), 2500);
      this.bus = null;
    }
    this.def = name ? TRACKS[name] ?? null : null;
    this.player = null;
    this.sec = null;
    if (!ac || !this.def || !this.mus) return;
    this.player = new Player(this.def, (Date.now() & 0xffff) + this.plays * 131);
    this.bus = ac.createGain();
    this.bus.gain.value = 1;
    this.bus.connect(this.mus);
    this.secStart = ac.currentTime + 0.1;
    this.timer = window.setInterval(() => this.pump(), 25);
  }

  /** Schedules the notes that fall in the next eighth of a second, or more when the tab is hidden and timers run slow. */
  private pump(): void {
    const ac = this.ac, def = this.def, player = this.player;
    if (!ac || !def || !player) return;
    const until = ac.currentTime + (typeof document !== 'undefined' && document.hidden ? 1.5 : 0.12);
    for (let guard = 0; guard < 64; guard++) {
      if (!this.sec) {
        this.sec = player.next(this.intensity, this.flags);
        this.idx = 0;
        this.spb = 60 / (this.sec.bpm ?? def.bpm);
        if (this.secStart < ac.currentTime) this.secStart = ac.currentTime + 0.02;
      }
      const s = this.sec;
      while (this.idx < s.ev.length && this.secStart + s.ev[this.idx].t * this.spb < until) {
        const e = s.ev[this.idx++];
        if ((e.lay !== undefined && this.intensity < e.lay) || (e.top !== undefined && this.intensity >= e.top)) continue;
        this.play(e, Math.max(ac.currentTime, this.secStart + e.t * this.spb), e.d * this.spb);
      }
      if (this.idx < s.ev.length) return;
      const end = this.secStart + s.beats * this.spb;
      if (end >= until) return;
      this.secStart = end;
      this.sec = null;
    }
  }

  private play(e: Ev, t: number, d: number): void {
    const ac = this.ac, bus = this.bus;
    if (!ac || !bus || this.muted) return;
    const g = ac.createGain();
    g.connect(bus);
    if (e.v !== 'bell') {
      // A chip voice plays one note at a time: a new note takes the channel.
      const ch = e.v === 'noise' && e.n === 3 ? 'thump' : e.v;
      const was = this.live[ch];
      if (was && was.end > t) { was.g.gain.cancelScheduledValues(t); was.g.gain.setTargetAtTime(0, t, 0.003); }
      this.live[ch] = { g, end: t + d };
    }
    const f = hz(e.n);
    const osc = (type: OscillatorType | null, freq: number, stop: number): OscillatorNode => {
      const o = ac.createOscillator();
      if (type) o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (this.wobble) this.wobble.connect(o.detune);
      if (e.bend) { o.detune.setValueAtTime(0, t + d * 0.5); o.detune.linearRampToValueAtTime(e.bend, t + d); }
      o.start(t);
      o.stop(stop);
      return o;
    };
    if (e.v === 'p1' || e.v === 'p2' || e.v === 'tri') {
      const o = osc(e.v === 'tri' ? 'triangle' : null, f, t + d + 0.05);
      if (e.v !== 'tri') o.setPeriodicWave(this.waves[String(e.duty ?? 0.5)] ?? this.waves['0.5']);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(e.g, t + 0.004);
      g.gain.linearRampToValueAtTime(e.g * (e.v === 'tri' ? 0.9 : 0.6), t + Math.max(0.02, d * 0.7));
      g.gain.linearRampToValueAtTime(0, t + d + 0.03);
      o.connect(g);
    } else if (e.v === 'bell') {
      // Two sine waves, one bending the pitch of the other, with the bend dying away first.
      const ring = Math.max(0.6, d * 1.6);
      const car = osc('sine', f, t + ring + 0.05);
      const mod = osc('sine', f * 3.5, t + ring + 0.05);
      const depth = ac.createGain();
      depth.gain.setValueAtTime(f * 1.4, t);
      depth.gain.exponentialRampToValueAtTime(1, t + 0.35);
      mod.connect(depth); depth.connect(car.frequency);
      g.gain.setValueAtTime(e.g, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + ring);
      car.connect(g);
      if (this.echo) g.connect(this.echo);
    } else if (e.v === 'breath') {
      // Noise through a narrow filter at the note, with a faint sine under it.
      const src = ac.createBufferSource();
      src.buffer = this.white; src.loop = true;
      const bp = ac.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 22;
      const ng = ac.createGain();
      ng.gain.value = 6;
      src.connect(bp); bp.connect(ng); ng.connect(g);
      const o = osc('sine', f, t + d + 0.25);
      const og = ac.createGain();
      og.gain.value = 0.3;
      o.connect(og); og.connect(g);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(e.g, t + Math.min(0.12, d * 0.4));
      g.gain.setValueAtTime(e.g, t + d * 0.8);
      g.gain.linearRampToValueAtTime(0, t + d + 0.2);
      src.start(t); src.stop(t + d + 0.25);
      if (this.echo) g.connect(this.echo);
    } else if (e.n === 3) {
      const o = osc('triangle', 95, t + 0.2);
      o.frequency.exponentialRampToValueAtTime(38, t + 0.14);
      g.gain.setValueAtTime(e.g, t);
      g.gain.linearRampToValueAtTime(0, t + 0.16);
      o.connect(g);
    } else {
      const src = ac.createBufferSource();
      const tick = e.n === 0;
      src.buffer = tick ? this.lfsr : this.white;
      src.loop = tick;
      src.playbackRate.value = tick ? 2 : 1;
      const flt = ac.createBiquadFilter();
      flt.type = e.n === 2 ? 'bandpass' : 'highpass';
      flt.frequency.value = e.n === 2 ? 1800 : tick ? 3000 : 7000;
      const len = e.n === 2 ? 0.09 : tick ? 0.025 : 0.04;
      g.gain.setValueAtTime(e.g, t);
      g.gain.linearRampToValueAtTime(0, t + len);
      src.connect(flt); flt.connect(g);
      src.start(t, tick ? 0 : (this.plays++ * 0.37) % 0.5, len + 0.01);
    }
  }
}
