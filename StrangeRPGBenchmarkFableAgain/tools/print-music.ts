// Prints the first sections of a track as note names, one voice a line, to read a tune without hearing it.
// Usage: node tools/print-music.ts <track> [sections] [intensity] [weight]
import { Player, TRACKS, type VoiceId } from '../src/audio/score.ts';

const [id = 'settle', count = '3', intensity = '0.3', weight = '0'] = process.argv.slice(2);
const def = TRACKS[id];
if (!def) { console.log('tracks: ' + Object.keys(TRACKS).join(' ')); process.exit(1); }
const NAMES = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b'];
const name = (n: number): string => NAMES[n % 12] + (Math.floor(n / 12) - 1);
const DRUM = ['tick', 'hat', 'snare', 'thump'];
const p = new Player(def, 11);
for (let k = 0; k < +count; k++) {
  const before = p.cur;
  const s = p.next(+intensity, { weight: +weight });
  console.log(`-- ${before}: ${s.beats} beats at ${Math.round(s.bpm ?? def.bpm)} a minute${s.still ? ', left as written' : ''}`);
  for (const v of ['p1', 'bell', 'breath', 'p2', 'tri', 'noise'] as VoiceId[]) {
    const ev = s.ev.filter((e) => e.v === v && !((e.lay !== undefined && +intensity < e.lay) || (e.top !== undefined && +intensity >= e.top)));
    if (!ev.length) continue;
    console.log(v.padEnd(7) + ev.map((e) => `${+e.t.toFixed(2)}:${v === 'noise' ? DRUM[e.n] : name(e.n)}${e.bend ? '~' : ''}`).join(' '));
  }
}
