// The game's music as an album for the benchmark's menu page. The page loads this script in a hidden frame,
// reads window.soundtrack, and plays each track on its own AudioContext.
import { Audio } from './audio/audio.ts';

interface Change { id: string; label: string; toggle?: boolean; steps?: string[]; value?: boolean | number }

// What the music listens to in the game: whether Tare holds a weight, and how a fight stands.
const WEIGHT: Change = { id: 'weight', label: 'Tare holds a weight', toggle: true, value: false };
const FIGHT: Change = { id: 'fight', label: 'Fight', steps: ['Opening', 'Turning', 'Nearly over'], value: 0 };

const ALBUM: [string, string, Change[]][] = [
  ['title', 'Item One', [WEIGHT]],
  ['settle', 'Rope Check', [WEIGHT]],
  ['cave', 'The Sounding', [WEIGHT]],
  ['boss1', 'Sounding Lead', [FIGHT]],
  ['quiet', 'One Holder Lighter', [WEIGHT]],
  ['knot', 'Knot', [WEIGHT]],
  ['battle', 'To the Grain', [FIGHT]],
  ['boss2', 'Hundredweight', [FIGHT]],
  ['drift', 'No Floor', [WEIGHT]],
  ['boss3', 'The Dredge', [FIGHT]],
  ['house', 'By the Tick', [WEIGHT]],
  ['boss4', 'The Registrar', [FIGHT]],
  ['lender', 'The Lender', [WEIGHT]],
  ['boss5', 'The Auditor', [FIGHT]],
  ['fall', 'The Fall', [WEIGHT]],
  ['final', 'The Call', [FIGHT]],
  ['verso', 'Verso', []],
  ['sounding', 'Twenty Fathom', []],
  ['boss7', 'Paid: From: Payee:', [FIGHT]],
  ['settlement', 'Remainders', []],
  ['boss8', 'Net', [FIGHT]],
  ['estate', 'Clause 12', []],
  ['final2', 'The Sum', [FIGHT]],
  ['morning', 'Twelve Houses', []],
];

const audio = new Audio();

(window as unknown as { soundtrack: unknown }).soundtrack = {
  tracks: ALBUM.map(([id, title, changes]) => ({ id, title, changes })),
  start(id: string, ctx: AudioContext, out: AudioNode): void {
    audio.attach(ctx, out);
    const fight = ALBUM.find((a) => a[0] === id)?.[2].includes(FIGHT);
    audio.tune('intensity', fight ? 0.1 : 0.2);
    audio.tune('weight', 0);
    audio.music(null);
    audio.music(id);
  },
  change(id: string, value: unknown): void {
    if (id === 'weight') audio.tune('weight', value ? 1 : 0);
    if (id === 'fight') audio.tune('intensity', [0.1, 0.5, 0.9][Number(value) || 0]);
  },
};
