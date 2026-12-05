// Keyboard state as logical buttons. Flows poll it once a frame.
export type Btn = 'up' | 'down' | 'left' | 'right' | 'a' | 'b' | 'wait' | 'tab' | 'mute';

const MAP: Record<string, Btn> = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right',
  z: 'a', Z: 'a', Enter: 'a', x: 'b', X: 'b', Escape: 'b', ' ': 'wait', Tab: 'tab', m: 'mute', M: 'mute',
};

const held = new Set<Btn>();
const pressed = new Set<Btn>();
/** Printable characters and "Backspace" typed this frame, for the one text field in the game. */
export const typed: string[] = [];
let typing = false;
export const setTyping = (on: boolean): void => { typing = on; typed.length = 0; };

export function attach(target: Window): void {
  target.addEventListener('keydown', (e) => {
    if (typing) {
      if (e.key.length === 1) typed.push(e.key);
      else if (e.key === 'Backspace') typed.push('Backspace');
      if (e.key === 'Enter') pressed.add('a');
      if (e.key === 'Escape') pressed.add('b');
      e.preventDefault();
      return;
    }
    const b = MAP[e.key];
    if (!b) return;
    e.preventDefault();
    if (!held.has(b)) pressed.add(b);
    held.add(b);
  });
  target.addEventListener('keyup', (e) => { const b = MAP[e.key]; if (b) held.delete(b); });
  target.addEventListener('blur', () => held.clear());
}

export const down = (b: Btn): boolean => held.has(b);
export const hit = (b: Btn): boolean => pressed.has(b);
/** Confirm: Z, Enter, or Space. */
export const ok = (): boolean => pressed.has('a') || pressed.has('wait');
export const back = (): boolean => pressed.has('b');
export function endFrame(): void { pressed.clear(); typed.length = 0; }
/** Forget presses so one key press cannot answer two prompts. */
export function eat(): void { pressed.clear(); }
export function dir(): [number, number] | null {
  if (held.has('up')) return [0, -1];
  if (held.has('down')) return [0, 1];
  if (held.has('left')) return [-1, 0];
  if (held.has('right')) return [1, 0];
  return null;
}
