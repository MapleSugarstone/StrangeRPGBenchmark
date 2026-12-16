// Dev-only: print sprites as ASCII to eyeball the silhouettes.
import { sprite, PAL, type SpriteKind } from "../sprites.ts";

const CH = [".", "#", "+", "*"]; // -1 transparent, 0 dark, 1 main, 2 accent

function show(kind: SpriteKind, seed: number | string, palName: string) {
  const pal = (PAL as any)[palName];
  const s = sprite(kind, seed, pal);
  console.log(`\n${kind} ${String(seed)} (${palName}):`);
  for (let y = 0; y < 8; y++) {
    let row = "";
    for (let x = 0; x < 8; x++) row += CH[s[y * 8 + x] + 1];
    console.log("  " + row);
  }
}

// creatures: one per archetype + a few random seeds
const kinds: SpriteKind[] = ["creature", "hero", "npc", "boss", "tree", "rock", "water", "wall", "floor", "grass", "door", "chest", "sign", "item", "sigil", "lamp"];
for (const k of kinds) {
  const pal = k === "creature" ? "enemyA" : k === "hero" ? "wren" : k === "npc" ? "npc" : k === "boss" ? "radiant" : k;
  if (k === "creature") {
    for (let seed = 0; seed < 12; seed++) show(k, seed, pal);
  } else {
    show(k, 7, pal);
    show(k, 23, pal);
  }
}