// Act 2 puzzles: text-space mechanisms, not box pushing. The Margin is the
// world's draft, so its puzzles are about READING: riddles, word order, and
// re-inking sigils. Each puzzle is solvable from its own clues; failures cost
// nothing but time (the lamp never punishes curiosity).
//
// Kinds:
//  - "riddle":   pick the right answer from options.
//  - "grammar":  order words into a sentence (the Margin's native tongue).
//  - "sigil":    toggle a 3x3 grid to match the target pattern.
//  - "ink":      pick which faded tiles to re-ink (subset choice).

export type PuzzleKind = "riddle" | "grammar" | "sigil" | "ink";

export interface Puzzle {
  id: string;
  kind: PuzzleKind;
  title: string;
  prompt: string;
  // riddle:
  options?: string[];
  answer?: number;
  // grammar:
  words?: string[];        // presented in shuffled order
  solution?: string[];     // correct order
  // sigil:
  target?: number[];       // 9 bits, row-major, 1 = re-inked
  // ink:
  tiles?: string[];        // candidate tiles (shown as labels)
  inkAnswer?: number[];    // indices into tiles that must be re-inked
  // rewards
  embers?: number;
  item?: string;
  flag?: string;           // set on solve (defaults to "solved_" + id)
  lore?: string;           // echo line heard on solve
}

export const PUZZLES: Record<string, Puzzle> = {
  // --- Act 1: one per chapter, reachable as props ---
  ch2_sigil: {
    id: "ch2_sigil", kind: "sigil", title: "The Static Sigil",
    prompt: "The glyph in the wall is half-inked. Match the pattern the static remembers.",
    target: [1, 0, 1, 0, 1, 0, 1, 0, 1],
    embers: 0, item: "tonic", flag: "solved_ch2_sigil",
    lore: "The static parts. Somewhere, a broadcast completes.",
  },
  ch3_riddle: {
    id: "ch3_riddle", kind: "riddle", title: "The Dozing Riddle",
    prompt: "I fall up when the vault wakes. I am heavy when the lamp is lit. I am the reason the ceiling is a floor. What am I?",
    options: ["Gravity", "Guilt", "A memory of weight"],
    answer: 0,
    embers: 0, flag: "solved_ch3_riddle",
    lore: "The vault agrees. For a moment, up is a direction you trust.",
  },
  ch4_grammar: {
    id: "ch4_grammar", kind: "grammar", title: "The Choir's Sentence",
    prompt: "The Choir sings a sentence it cannot finish. Order the words. The Margin is grammar made visible.",
    words: ["the", "keening", "was", "never", "quiet"],
    solution: ["the", "keening", "was", "never", "quiet"],
    embers: 0, flag: "solved_ch4_grammar",
    lore: "A hush, for the first time in nine chapters, that means yes.",
  },
  ch5_sigil: {
    id: "ch5_sigil", kind: "sigil", title: "The Tactician's Sigil",
    prompt: "An old battle-glyph, worn down to a smear. Re-ink what the tactics remember.",
    target: [0, 1, 0, 1, 1, 1, 0, 1, 0],
    embers: 0, flag: "solved_ch5_sigil",
    lore: "The glyph sharpens. Every move you made in the tactics chapter was a stroke of it.",
  },
  ch6_riddle: {
    id: "ch6_riddle", kind: "riddle", title: "The Unsung Riddle",
    prompt: "The Choir files what the world forgets. What does the world file that the Choir forgets?",
    options: ["Grief", "The seed's name", "Nothing — the filing is one-way"],
    answer: 1,
    embers: 0, flag: "solved_ch6_riddle",
    lore: "The seed's name. Filed. The blank star in the Margin has been waiting to be read.",
  },

  // --- Act 2: the Margin's own mechanisms ---
  margin_ink: {
    id: "margin_ink", kind: "ink", title: "The Filing Dark",
    prompt: "Four faded tiles block the shore. Re-ink the ones the draft insists on keeping. Crossed-out things stay crossed out.",
    tiles: ["the sea", "the lamp", "the door", "the sea again"],
    inkAnswer: [1, 2],
    embers: 2, flag: "solved_margin_ink",
    lore: "The lamp and the door hold. The sea stays crossed out — it was never the point.",
  },
  margin_grammar: {
    id: "margin_grammar", kind: "grammar", title: "The Kept Things",
    prompt: "On shelf forty-one, a sentence was filed mid-thought. Rebuild it. The third syllable hides in the word order.",
    words: ["grief", "is", "the", "seed's", "third", "syllable"],
    solution: ["grief", "is", "the", "seed's", "third", "syllable"],
    embers: 2, flag: "solved_margin_grammar",
    lore: "The sentence assembles. Shelf forty-one reads itself aloud, and the grief on it is not yours to carry anymore.",
  },
  margin_sigil: {
    id: "margin_sigil", kind: "sigil", title: "The First Note",
    prompt: "The blank star's sigil, half-erased. Re-ink the pattern the silenced note remembers being.",
    target: [1, 1, 1, 1, 0, 1, 1, 1, 1],
    embers: 3, flag: "solved_margin_sigil",
    lore: "The sigil completes: a ring with a heart missing. The sun's name for being unwritten — not empty, just patient.",
  },
};