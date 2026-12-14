// Lists dialogue lines that break the writing guide in Notes/writing.md, so a person can look at each one.
// Usage: node tools/lint-text.ts [--all]
import { SCENES } from '../src/game/data/world.ts';
import { LOOKS } from '../src/game/data/looks.ts';
import { REMARKS } from '../src/game/data/remarks.ts';

const BANNED = /\b(whisper|shimmer|destiny|ancient|something shifted|a part of me|i guess|testament|tapestry|journey|echo(es|ed)?)\b/i;
const PIVOT = /\b(is|are|was|were|it's|that's|this is) not\b.*\.\s+(it|that|this|they)\b|\bnot just\b|\bnot only\b|\brather than\b/i;
const SIMILE = /\blike an? \w+|\bas if\b|\bas though\b/i;
const rows: string[] = [];
const all = process.argv.includes('--all');
let n = 0, long = 0, words = 0;
const by: Record<string, { n: number; words: number }> = {};

function check(where: string, who: string, text: string): void {
  n++;
  const w = text.split(/\s+/).length;
  words += w;
  const b = (by[who || '(narration)'] ??= { n: 0, words: 0 });
  b.n++; b.words += w;
  const why: string[] = [];
  if (text.length > 100) { why.push('long ' + text.length); long++; }
  if (BANNED.test(text)) why.push('banned word');
  if (PIVOT.test(text)) why.push('negation pivot');
  if (SIMILE.test(text)) why.push('comparison');
  if (/[—–;]/.test(text)) why.push('dash or semicolon');
  if (why.length || all) rows.push(`${where} ${who ? who.toUpperCase() + ': ' : '- '}${text}${why.length ? '   <= ' + why.join(', ') : ''}`);
}

for (const id of Object.keys(SCENES)) for (const op of SCENES[id]) if (op.o === 'say') check(id, op.who, op.text);
for (const k of Object.keys(LOOKS)) for (const l of LOOKS[k]) if (l[0] !== '@') check('look:' + k, '', l);
for (const who of Object.keys(REMARKS)) for (const k of Object.keys(REMARKS[who])) for (const l of REMARKS[who][k]) check('remark', who, l.replace(/^\*/, ''));

console.log(rows.join('\n'));
console.log(`\n${n} lines, ${words} words, ${long} over 100 characters, ${rows.length} flagged`);
const top = Object.entries(by).sort((a, b) => b[1].n - a[1].n).slice(0, 14);
console.log('lines by speaker: ' + top.map(([k, v]) => `${k} ${v.n} (${(v.words / v.n).toFixed(1)} words)`).join(', '));
