/** FNV-1a hash of a string to an unsigned 32-bit number. */
export function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Advances the seed held in an object and returns a number in [0, 1). The state stays plain data so it can be cloned. */
export function rnd(st: { seed: number }): number {
  st.seed = (st.seed + 0x6d2b79f5) | 0;
  let t = st.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export class RNG {
  seed: number;
  constructor(seed: number | string) {
    this.seed = typeof seed === 'string' ? hash(seed) : seed | 0;
  }
  f(): number { return rnd(this); }
  int(n: number): number { return Math.floor(this.f() * n); }
  pick<T>(a: readonly T[]): T { return a[this.int(a.length)]; }
  chance(p: number): boolean { return this.f() < p; }
}
