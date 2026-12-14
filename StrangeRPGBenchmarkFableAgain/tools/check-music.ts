// Writes ten minutes of every track without a sound card and checks what a listener would notice:
// notes out of a voice's range, too many voices at once, gains out of bounds, and sections that repeat.
// Usage: node tools/check-music.ts
import { Player, TRACKS, type Ev, type VoiceId } from '../src/audio/score.ts';

const RANGE: Record<VoiceId, [number, number]> = { p1: [45, 98], p2: [45, 98], tri: [24, 62], bell: [52, 104], breath: [43, 92], noise: [0, 3] };
const MINUTES = 10;
let bad = 0;
const fail = (s: string): void => { bad++; console.log('FAIL: ' + s); };

console.log('track      sections distinct  most-repeated  notes/min  voices  seconds/section');
for (const id of Object.keys(TRACKS)) {
  const def = TRACKS[id];
  for (const [intensity, weight] of [[0.1, 0], [0.9, 1]]) {
    const p = new Player(def, 7 + Math.round(intensity * 10));
    const seen = new Map<string, number>();
    let t = 0, n = 0, notes = 0, maxVoices = 0, clash = 0;
    while (t < MINUTES * 60) {
      const s = p.next(intensity, { weight });
      const spb = 60 / (s.bpm ?? def.bpm);
      const ev = s.ev.filter((e) => !((e.lay !== undefined && intensity < e.lay) || (e.top !== undefined && intensity >= e.top)));
      const key = ev.map((e) => e.v + Math.round(e.t * 8) + ':' + e.n).join(' ');
      if (!s.still) seen.set(key, (seen.get(key) ?? 0) + 1);
      for (const e of ev) {
        const [lo, hi] = RANGE[e.v];
        if (e.n < lo || e.n > hi) fail(`${id}: ${e.v} plays note ${e.n}, outside ${lo} to ${hi}`);
        if (!(e.g > 0 && e.g <= 0.5)) fail(`${id}: ${e.v} gain ${e.g}`);
        if (e.t < 0 || e.t + e.d > s.beats + 1e-6) fail(`${id}: ${e.v} note runs past the section end`);
        // Voices sounding when this note starts.
        const live = new Set<VoiceId>();
        for (const o of ev) if (o.t <= e.t + 1e-6 && o.t + o.d > e.t + 1e-6) live.add(o.v);
        maxVoices = Math.max(maxVoices, live.size);
      }
      // A new note on a voice cuts the old one off. Two notes on one voice at the same instant waste one of them.
      const last: Partial<Record<VoiceId, Ev>> = {};
      for (const e of ev) {
        if (e.v === 'bell' || (e.v === 'noise' && e.n === 3)) continue;
        const q = last[e.v];
        if (q && Math.abs(q.t - e.t) < 1e-6) clash++;
        last[e.v] = e;
      }
      notes += ev.length;
      t += s.beats * spb;
      n++;
    }
    let most = 0;
    for (const v of seen.values()) most = Math.max(most, v);
    if (most > 4) fail(`${id}: one section came round ${most} times in ${MINUTES} minutes`);
    if (maxVoices > 6) fail(`${id}: ${maxVoices} voices at once`);
    if (clash > notes * 0.03) fail(`${id}: ${clash} of ${notes} notes start on a voice that is starting another note`);
    console.log(`${(id + ' ' + intensity).padEnd(11)}${String(n).padStart(7)}${String(seen.size).padStart(9)}${String(most).padStart(15)}${String(Math.round(notes / MINUTES)).padStart(11)}${String(maxVoices).padStart(8)}${(t / n).toFixed(1).padStart(16)}`);
  }
}
console.log(bad ? `music check failed: ${bad}` : 'music ok');
if (bad) process.exit(1);
