import type { FB } from './core/fb.ts';
import { textW, wrap } from './core/font.ts';
import type { Input } from './core/input.ts';

// Small drawing helpers shared by every menu. Text always sits at least 2 px inside a border.

export const PAD = 3;

/** A bordered black panel. */
export function panel(fb: FB, x: number, y: number, w: number, h: number, border = 2): void {
  fb.box(x, y, w, h, border, 0);
}

/** A panel with a title set into its top border. */
export function titled(fb: FB, x: number, y: number, w: number, h: number, title: string, border = 2, tc = 1): void {
  panel(fb, x, y + 3, w, h - 3, border);
  if (title) {
    const tw = textW(title);
    fb.rect(x + 4, y, tw + 5, 9, 0);
    fb.text(title, x + 6, y + 1, tc);
  }
}

export function textR(fb: FB, s: string, xRight: number, y: number, c: number): void {
  fb.text(s, xRight - textW(s), y, c);
}

export function textC(fb: FB, s: string, cx: number, y: number, c: number): void {
  fb.text(s, Math.round(cx - textW(s) / 2), y, c);
}

/** Draws wrapped text and returns the number of lines drawn. */
export function para(fb: FB, s: string, x: number, y: number, w: number, c: number, maxLines = 99): number {
  const lines = wrap(s, w);
  const n = Math.min(lines.length, maxLines);
  for (let i = 0; i < n; i++) fb.text(lines[i], x, y + i * 8, c);
  return n;
}

/** Cuts a string to fit a width. */
export function fit(s: string, w: number): string {
  if (textW(s) <= w) return s;
  let out = s;
  while (out.length > 1 && textW(out + '.') > w) out = out.slice(0, -1);
  return out + '.';
}

export interface ListState { sel: number; top: number }

/** Moves a list cursor with up and down and keeps it in view. Returns true when it moved. */
export function listMove(st: ListState, input: Input, n: number, rows: number): boolean {
  if (n <= 0) return false;
  const before = st.sel;
  if (input.rep('up')) st.sel = (st.sel + n - 1) % n;
  if (input.rep('down')) st.sel = (st.sel + 1) % n;
  if (st.sel >= n) st.sel = n - 1;
  if (st.sel < st.top) st.top = st.sel;
  if (st.sel >= st.top + rows) st.top = st.sel - rows + 1;
  if (st.top > Math.max(0, n - rows)) st.top = Math.max(0, n - rows);
  return st.sel !== before;
}

export interface Row { label: string; right?: string; dim?: boolean; color?: number }

/** Draws a scrolling list with a cursor. Each row is 8 px tall. */
export function list(fb: FB, x: number, y: number, w: number, rows: number, items: Row[], st: ListState, active = true): void {
  for (let i = 0; i < rows; i++) {
    const k = st.top + i;
    if (k >= items.length) break;
    const it = items[k];
    const yy = y + i * 8;
    const c = it.dim ? 3 : it.color ?? 1;
    if (k === st.sel && active) fb.text('▸', x, yy, 8);
    fb.text(fit(it.label, w - 8 - (it.right ? textW(it.right) + 3 : 0)), x + 6, yy, k === st.sel && active && !it.dim ? 8 : c);
    if (it.right) textR(fb, it.right, x + w, yy, c);
  }
  if (st.top > 0) fb.text('▴', x + w - 4, y - 5, 2);
  if (st.top + rows < items.length) fb.text('▾', x + w - 4, y + rows * 8 - 3, 2);
}

/** A bar made of a filled part and a dim part. */
export function bar(fb: FB, x: number, y: number, w: number, frac: number, c: number, back = 3): void {
  fb.rect(x, y, w, 2, back);
  const n = Math.max(0, Math.min(w, Math.round(w * frac)));
  if (frac > 0 && n === 0) fb.rect(x, y, 1, 2, c);
  else fb.rect(x, y, n, 2, c);
}
