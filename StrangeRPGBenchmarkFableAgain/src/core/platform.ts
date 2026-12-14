/** What the game needs from its host: storage and sound. The web build and the headless runner each supply one. */
export interface Platform {
  load(key: string): string | null;
  store(key: string, value: string): void;
  remove(key: string): void;
  sfx(name: string): void;
  music(name: string | null): void;
  /** Tells the music something about the game: how tense a fight is, or whether Tare holds a weight. */
  tune?(key: string, value: number): void;
}

/** A host with in-memory storage and no sound, for tests and the simulator. */
export function memoryPlatform(): Platform & { data: Map<string, string>; sounds: string[]; track: string | null } {
  const data = new Map<string, string>();
  const p = {
    data,
    sounds: [] as string[],
    track: null as string | null,
    load: (k: string) => data.get(k) ?? null,
    store: (k: string, v: string) => { data.set(k, v); },
    remove: (k: string) => { data.delete(k); },
    sfx: (n: string) => { if (p.sounds.length < 200) p.sounds.push(n); },
    music: (n: string | null) => { p.track = n; },
  };
  return p;
}
