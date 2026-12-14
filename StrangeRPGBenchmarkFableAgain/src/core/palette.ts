// The master palette. Every pixel on screen is one of these 32 colors. Each hue is a short ramp from light to dark.
export const HEX = [
  '#000000', // 0 black
  '#f0ece0', // 1 paper
  '#a4a4b0', // 2 gray
  '#54546a', // 3 slate
  '#e0484c', // 4 red
  '#8c2c40', // 5 wine
  '#f08c3c', // 6 orange
  '#8c5a38', // 7 brown
  '#f4d04c', // 8 yellow
  '#a88c34', // 9 brass
  '#5cc064', // 10 green
  '#2c7850', // 11 pine
  '#58d0d0', // 12 cyan
  '#2c8890', // 13 teal
  '#5080f0', // 14 blue
  '#2c3c98', // 15 navy
  '#9c5ce0', // 16 violet
  '#5c3090', // 17 plum
  '#f084b0', // 18 pink
  '#a83c78', // 19 berry
  '#e0c090', // 20 sand
  '#6878a0', // 21 steel
  '#a0e8c0', // 22 mint
  '#a8d8f8', // 23 ice
  '#2a2a3c', // 24 ink
  '#4e3222', // 25 umber
  '#5c4c20', // 26 bronze
  '#1c4a36', // 27 moss
  '#1a4c58', // 28 deep
  '#1c2460', // 29 midnight
  '#341c58', // 30 dusk
  '#541c30', // 31 maroon
];

export const C = {
  black: 0, paper: 1, gray: 2, slate: 3, red: 4, wine: 5, orange: 6, brown: 7, yellow: 8, brass: 9,
  green: 10, pine: 11, cyan: 12, teal: 13, blue: 14, navy: 15, violet: 16, plum: 17, pink: 18, berry: 19,
  sand: 20, steel: 21, mint: 22, ice: 23, ink: 24, umber: 25, bronze: 26, moss: 27, deep: 28, midnight: 29,
  dusk: 30, maroon: 31,
} as const;

export const RGB: number[][] = HEX.map((h) => [
  parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16),
]);

/** One step darker along the color's own ramp. The bottom of a ramp stays put. */
export const DOWN = [0, 2, 3, 24, 5, 31, 7, 25, 9, 26, 11, 27, 13, 28, 15, 29, 17, 30, 19, 31, 7, 3, 11, 21, 24, 25, 26, 27, 28, 29, 30, 31];

/** One step lighter. The top of a ramp stays put. */
export const UP = [0, 1, 1, 2, 4, 4, 6, 6, 8, 8, 10, 10, 12, 12, 14, 14, 16, 16, 18, 18, 20, 23, 22, 23, 3, 7, 9, 11, 13, 15, 17, 5];

/** Night: each warm color becomes a cold one of about the same brightness. */
export const NIGHT = [0, 23, 21, 3, 17, 30, 19, 29, 23, 21, 13, 28, 12, 13, 14, 15, 16, 17, 16, 17, 21, 21, 12, 23, 24, 24, 24, 28, 28, 29, 30, 30];

/**
 * Color tables for a light level. SHADE[tint][level][color]: level 3 is glare, 2 is lit, 1 is dim, 0 is dark.
 * Tint 0 dims along each ramp. Tint 1 is night, which goes cold before it goes dark.
 */
export const SHADE: number[][][] = [
  [DOWN.map((d) => DOWN[d]), DOWN, HEX.map((_h, i) => i), UP],
  [NIGHT.map((n) => DOWN[n]), NIGHT, HEX.map((_h, i) => i), UP],
];
