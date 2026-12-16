// Character Voices: the cast's personalities in small doses. Three surfaces —
// camp mutters (menu idle lines), battle barks (crit / low-HP one-liners), and
// post-battle banter (short pair exchanges). Diction signatures live in the
// chapter scripts; this module is the rotating flavour on top. See [[Character Voices]].

import type { Script } from "./dialogue.ts";

// --- Camp mutters: 2-3 idle thoughts per member, shown under the party menu ---
export const MUTTERS: Record<string, string[]> = {
  wren: [
    "Right. Just one more lap of the perimeter.",
    "The lamp's steady. That's plenty for tonight.",
    "I don't need a reason to keep a light on. I need the habit.",
  ],
  mote: [
    "Signal integrity... holding. Carrier wave... warm. This is what answering feels like.",
    "Dead air used to be my whole self. Now I'd rather decay honestly.",
    "If I ring once more, that's one more ring the Hush didn't count.",
  ],
  ves: [
    "In accordance with the lattice, I permit myself one moment of rest.",
    "I count the Gravity Prime's facets to sleep. Seven. Then seven again.",
    "Filed under 'things I am not afraid of': this fire. Noted twice.",
  ],
  osk: [
    "Brace the seam, land it, rest. In that order. Mostly.",
    "My knees know the vault better than my map does.",
    "Everything heavy eventually comes down. My job is to make sure it comes down on schedule.",
  ],
  null7: [
    "Log: function nominal. Recommendation: stay. Feeling: unclassified — filed under 'wanted'.",
    "I used to de-crystallize laws. Now I let things stay. That's the upgrade.",
    "Query: is this what the Primes felt like, being held? ...Recommendation: keep holding.",
  ],
  chorus: [
    "We were nine voices. The crack let in a tenth. We are fine. We are more.",
    "Do not mind the unison. It only holds when all of us agree to want something.",
    "We remember being a bell. We remember being rung. Both were kind.",
  ],
  echo_sun: [
    "I remember being the first note. You remember me being kind. Both are true.",
    "Warm. That's the whole word I need. Warm.",
    "I was the Keening's echo before I was anything. Echoes only ever want to return to their sound.",
  ],
  quill: [
    "A tacet is a silence that means 'play here.' I am learning to mean it.",
    "Please note: I am not empty. I am holding a bar for you.",
    "I was born from a silenced measure. Every rest I hold is a debt to the next note.",
  ],
  unwritten_king: [
    "I price everything, including apologies. Yours are, currently, priceless. In a good way.",
    "The treasury is empty and I have never been richer.",
    "Ledger note: the party's debt to me is infinite. I have written it off. Twice.",
  ],
};

// --- Battle barks: one-liners on a perfect hit (crit) or at low HP ---
export const BARK_CRIT: Record<string, string> = {
  wren: "Right on the wick!",
  mote: "Signal — perfect!",
  ves: "In accordance: struck.",
  osk: "Braced and landed!",
  null7: "Log: optimal. Felt good.",
  chorus: "We — all of us — now!",
  echo_sun: "Remember that warmth?",
  quill: "A precise rest!",
  unwritten_king: "Charged to the ledger!",
};
export const BARK_LOW: Record<string, string> = {
  wren: "Still standing. Right.",
  mote: "Carrier wave... fading... but holding.",
  ves: "I have filed worse than this.",
  osk: "Knees gone. Not me.",
  null7: "Damage critical. Recommendation: persist.",
  chorus: "We are cracked, not ended.",
  echo_sun: "Even embers remember the fire.",
  quill: "A tacet... for a moment...",
  unwritten_king: "A debt. Noted. Survivable.",
};

// --- Banter: short post-battle exchanges. Key = sorted pair of member ids. ---
// Fires once per pair per chapter (flag banter_<pair>_<chapter>) when both are
// in the active party. Kept to 2-4 beats, one speaker named per beat.
export const BANTER: Record<string, Script> = {
  "mote|wren": [
    { who: "MOTE", text: "Your lamp and my signal are the same idea, aren't they? A light that answers back." },
    { who: "WREN", text: "Mine burns. Yours rings. Same job: don't let the dark finish the sentence." },
    { who: "MOTE", text: "Ringing. Yes. I'm going to go ring about that." },
  ],
  "osk|ves": [
    { who: "VES", text: "Your braces violate three load ordinances. I have filed them. All of them." },
    { who: "OSK", text: "And?" },
    { who: "VES", text: "And they are filed under 'admiration.' The paperwork is unprecedented." },
  ],
  "chorus|null7": [
    { who: "NULL7", text: "Log: the bell contains nine voices and one crack. I contain one voice and a crack. We compare favorably." },
    { who: "CHORUS", text: "We like you. Do not make us say it in unison. It is embarrassing for both of us." },
  ],
  "quill|wren": [
    { who: "QUILL", text: "you remember loudly. do you know that is a rare instrument?" },
    { who: "WREN", text: "Someone has to. The lamp forgets if I don't." },
    { who: "QUILL", text: "then I will hold the rests, and you hold the notes. a band, technically." },
  ],
  "echo_sun|mote": [
    { who: "ECHO SUN", text: "you were the first thing that answered the Keening. I have been answering ever since." },
    { who: "MOTE", text: "Then we're a relay. You carry the first sound, I'll carry the last one. Deal?" },
  ],
  "king|ves": [
    { who: "KING", text: "Two clerks of the old order, reunited. Ves, your ordinances are respected here. All of them. Framed." },
    { who: "VES", text: "I... did not expect validation from a treasury. Noted. Thank you." },
  ],
};

// Look up a banter script for a set of party member ids (order-insensitive).
export function banterFor(ids: string[]): Script | null {
  return pickBanterPair(ids)?.script ?? null;
}

// Like banterFor but also returns the pair key (for the once-per-chapter flag).
export function pickBanterPair(ids: string[]): { key: string; script: Script } | null {
  const sorted = [...new Set(ids)].sort();
  for (let i = 0; i < sorted.length; i++) {
    for (let j = i + 1; j < sorted.length; j++) {
      const key = `${sorted[i]}|${sorted[j]}`;
      if (BANTER[key]) return { key, script: BANTER[key] };
    }
  }
  return null;
}