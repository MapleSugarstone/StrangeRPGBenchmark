// Dev-only sprite audit: verify all sprites are 8x8 with <=3 distinct colors.
// Run with: node --experimental-strip-types src/sim/spriteAudit.ts

import { sprite, PAL, type SpriteKind } from "../sprites.ts";

interface AuditResult {
  name: string;
  pass: boolean;
  issue?: string;
}

let failures = 0;
function check(name: string, ok: boolean, issue?: string) {
  if (!ok) failures++;
  console.log(`[${ok ? "PASS" : "FAIL"}] ${name}${issue ? ": " + issue : ""}`);
}

function auditSprite(kind: string, seed: number, palette: any): AuditResult {
  // Skip string palettes (like PAL.black)
  if (typeof palette === "string") {
    return { name: `${kind}:${seed}`, pass: true };
  }
  
  const pixels = sprite(kind as SpriteKind, seed, palette);
  
  // Check dimensions (should be 8x8 = 64 pixels)
  if (pixels.length !== 64) {
    return { name: `${kind}:${seed}`, pass: false, issue: `wrong size: ${pixels.length} pixels` };
  }
  
  // Count distinct non-transparent colors (values 0, 1, 2)
  // Transparent is -1, so we only count >= 0
  const usedColors = new Set<number>();
  for (const p of pixels) {
    if (p >= 0) usedColors.add(p);
  }
  
  // Max 3 colors total (0, 1, 2) - this is the palette size
  if (usedColors.size > 3) {
    return { name: `${kind}:${seed}`, pass: false, issue: `too many colors: ${usedColors.size} distinct` };
  }
  
  return { name: `${kind}:${seed}`, pass: true };
}

function main() {
  console.log("=== Hollow Sun sprite audit ===\n");
  
  const kinds = ["creature", "hero", "tree", "rock", "water", "wall", "floor", "door", "chest", "npc", "boss", "item", "sigil"];
  const paletteNames = Object.keys(PAL);
  
  let total = 0;
  let passed = 0;
  
  for (const palName of paletteNames) {
    const pal = PAL[palName as keyof typeof PAL];
    for (const kind of kinds) {
      for (let seed = 0; seed < 5; seed++) {
        total++;
        const result = auditSprite(kind, seed * 1000 + palName.length, pal);
        if (result.pass) {
          passed++;
        } else {
          check(result.name, false, result.issue);
        }
      }
    }
  }
  
  console.log(`\nAudited ${total} sprites: ${passed} passed, ${failures} failed`);
  
  if (failures > 0) {
    process.exit(1);
  } else {
    console.log("ALL SPRITES VALID");
  }
}

main();