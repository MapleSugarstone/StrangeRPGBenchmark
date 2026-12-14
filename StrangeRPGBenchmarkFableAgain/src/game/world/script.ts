import type { Save } from '../types.ts';

// The scene language. One scene is a list of lines:
//   # id            starts a scene
//   GRAM: text      a spoken line
//   - text          a line with no speaker
//   @cmd args       a command
//   @if cond / @else / @end   a block
// Conditions join tests with "&". A test is a flag name, with an optional "!" in front or a comparison after it.

export type Op =
  | { o: 'say'; who: string; text: string }
  | { o: 'cmd'; c: string; a: string[]; raw: string }
  | { o: 'jmp'; to: number }
  | { o: 'jf'; cond: string; to: number };

export function parseScenes(src: string, into: Record<string, Op[]> = {}): Record<string, Op[]> {
  let ops: Op[] | null = null;
  let id = '';
  const blocks: { jf: number; jmp: number }[] = [];
  for (const rawLine of src.split('\n')) {
    const line = rawLine.trim();
    if (!line || line.startsWith('//')) continue;
    if (line.startsWith('# ')) {
      if (blocks.length) throw new Error('scene ' + id + ' has an open @if');
      id = line.slice(2).trim();
      if (into[id]) throw new Error('scene ' + id + ' is defined twice');
      ops = [];
      into[id] = ops;
      continue;
    }
    if (!ops) throw new Error('line outside a scene: ' + line);
    if (line.startsWith('@')) {
      const sp = line.indexOf(' ');
      const c = sp < 0 ? line.slice(1) : line.slice(1, sp);
      const raw = sp < 0 ? '' : line.slice(sp + 1).trim();
      if (c === 'if') { blocks.push({ jf: ops.length, jmp: -1 }); ops.push({ o: 'jf', cond: raw, to: -1 }); continue; }
      if (c === 'else') {
        const b = blocks[blocks.length - 1];
        if (!b) throw new Error('@else without @if in ' + id);
        b.jmp = ops.length;
        ops.push({ o: 'jmp', to: -1 });
        (ops[b.jf] as { to: number }).to = ops.length;
        continue;
      }
      if (c === 'end') {
        const b = blocks.pop();
        if (!b) throw new Error('@end without @if in ' + id);
        if (b.jmp >= 0) (ops[b.jmp] as { to: number }).to = ops.length;
        else (ops[b.jf] as { to: number }).to = ops.length;
        continue;
      }
      ops.push({ o: 'cmd', c, a: raw ? raw.split(/\s+/) : [], raw });
      continue;
    }
    if (line.startsWith('- ')) { ops.push({ o: 'say', who: '', text: line.slice(2) }); continue; }
    const m = /^([A-Z0-9_?' ]{1,16}):\s*(.*)$/.exec(line);
    if (!m) throw new Error('cannot read line in ' + id + ': ' + line);
    ops.push({ o: 'say', who: m[1].trim().toLowerCase(), text: m[2] });
  }
  if (blocks.length) throw new Error('scene ' + id + ' has an open @if');
  return into;
}

function value(s: Save, k: string, carry: number): number {
  if (k === 'ch') return s.ch;
  if (k === 'grains') return s.grains;
  if (k === 'carry') return carry;
  if (k === 'lv') return s.party.tare?.lv ?? 1;
  if (k.startsWith('has.')) return s.inv[k.slice(4)] ?? 0;
  if (k.startsWith('gear.')) return s.gear[k.slice(5)] ?? 0;
  if (k.startsWith('own.')) { const id = k.slice(4); return (s.gear[id] ?? 0) + Object.values(s.party).filter((m) => m.load === id || m.rig === id || m.charm === id).length; }
  if (k.startsWith('in.')) return s.roster.includes(k.slice(3)) ? 1 : 0;
  if (k.startsWith('act.')) return s.active.includes(k.slice(4)) ? 1 : 0;
  if (k.startsWith('keep.')) return s.keepsakes.includes(k.slice(5)) ? 1 : 0;
  if (k.startsWith('knot.')) return s.knots.includes(k.slice(5)) ? 1 : 0;
  if (k.startsWith('tied.')) return s.tied.includes(k.slice(5)) && s.knots.includes(k.slice(5)) ? 1 : 0;
  return s.flags[k] ?? 0;
}

/** Evaluates a condition against the save. An empty condition is true. */
export function cond(s: Save, expr: string | undefined, carry = 0): boolean {
  if (!expr) return true;
  for (const part of expr.split('&')) {
    const t = part.trim();
    if (!t) continue;
    const m = /^(!?)([a-zA-Z0-9_.]+)\s*(>=|<=|=|>|<)?\s*(-?\d+)?$/.exec(t);
    if (!m) throw new Error('bad condition: ' + expr);
    const v = value(s, m[2], carry);
    let ok: boolean;
    if (!m[3]) ok = v !== 0;
    else {
      const n = +(m[4] ?? 0);
      ok = m[3] === '=' ? v === n : m[3] === '>' ? v > n : m[3] === '<' ? v < n : m[3] === '>=' ? v >= n : v <= n;
    }
    if (m[1]) ok = !ok;
    if (!ok) return false;
  }
  return true;
}
