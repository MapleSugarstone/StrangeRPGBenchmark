// Parses script.txt into scenes. The format is described at the top of that file.
import raw from './script.txt';

export type Node =
  | { t: 'say'; who: string; text: string; to: boolean }
  | { t: 'hint'; text: string }
  | { t: 'cmd'; name: string; args: string[] }
  | { t: 'choice'; opts: { text: string; label: string }[] }
  | { t: 'label'; name: string };

export const SCENES: Record<string, Node[]> = {};
export const SCRIPT_ERRORS: string[] = [];

(function parse(): void {
  let cur: Node[] | null = null;
  let id = '';
  let choice: { t: 'choice'; opts: { text: string; label: string }[] } | null = null;
  const lines = (raw as string).split(/\r?\n/);
  lines.forEach((line0, n) => {
    const line = line0.trim();
    if (!line || line.startsWith('#')) return;
    if (line.startsWith('== ')) {
      id = line.slice(3).trim();
      if (SCENES[id]) SCRIPT_ERRORS.push(`line ${n + 1}: scene ${id} is defined twice`);
      cur = SCENES[id] = [];
      choice = null;
      return;
    }
    if (!cur) { SCRIPT_ERRORS.push(`line ${n + 1}: text before the first scene`); return; }
    if (line === '?') { choice = { t: 'choice', opts: [] }; cur.push(choice); return; }
    if (line.startsWith('> ')) {
      const m = /^> (.*) => (\w+)$/.exec(line);
      if (!m || !choice) { SCRIPT_ERRORS.push(`line ${n + 1}: bad choice line in ${id}`); return; }
      choice.opts.push({ text: m[1], label: m[2] });
      return;
    }
    choice = null;
    if (line.startsWith('= ')) { cur.push({ t: 'label', name: line.slice(2).trim() }); return; }
    if (line.startsWith('! ')) { const p = line.slice(2).trim().split(/\s+/); cur.push({ t: 'cmd', name: p[0], args: p.slice(1) }); return; }
    if (line.startsWith('(') && line.endsWith(')')) { cur.push({ t: 'hint', text: line.slice(1, -1) }); return; }
    let m = /^STONE> (.*)$/.exec(line);
    if (m) { cur.push({ t: 'say', who: 'STONE', text: m[1], to: true }); return; }
    m = /^\[([^\]]+)\]: (.*)$/.exec(line);
    if (m) { cur.push({ t: 'say', who: '[' + m[1] + ']', text: m[2], to: false }); return; }
    m = /^([A-Z0-9]+): (.*)$/.exec(line);
    if (m) { cur.push({ t: 'say', who: m[1], text: m[2], to: false }); return; }
    SCRIPT_ERRORS.push(`line ${n + 1}: cannot read "${line}" in ${id}`);
  });
})();

export const SPEAKERS = ['ICE', 'STONE', 'LEE', 'K', 'US', 'AGAIN', 'COUNT', 'MOUNTAIN', 'SEATED', 'KING', 'BRACE', 'THOLE', 'ONE', 'GIRL', 'STOOD'];
