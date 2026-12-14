export type Key = 'up' | 'down' | 'left' | 'right' | 'a' | 'b' | 'c';

/** Key state for one tick. The platform calls press and release, and the app calls endFrame after each update. */
export class Input {
  held = new Set<Key>();
  hit = new Set<Key>();
  private age: Partial<Record<Key, number>> = {};

  press(k: Key): void {
    if (!this.held.has(k)) { this.hit.add(k); this.age[k] = 0; }
    this.held.add(k);
  }
  release(k: Key): void { this.held.delete(k); }
  pressed(k: Key): boolean { return this.hit.has(k); }
  down(k: Key): boolean { return this.held.has(k); }

  /** True on the press and again at a steady rate while the key stays down. Menus use it for the cursor. */
  rep(k: Key): boolean {
    if (this.hit.has(k)) return true;
    const a = this.age[k] ?? 0;
    return this.held.has(k) && a > 18 && a % 5 === 0;
  }

  endFrame(): void {
    this.hit.clear();
    for (const k of this.held) this.age[k] = (this.age[k] ?? 0) + 1;
  }

  clear(): void { this.held.clear(); this.hit.clear(); }
}
