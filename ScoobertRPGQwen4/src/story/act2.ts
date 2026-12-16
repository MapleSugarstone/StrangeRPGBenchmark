// Act 2 — The Margin. Chapters 7-9 scripts.
// The twist: the relit light is a CAST — a mold pulled from the Seed-Lamp while it still
// burned. The true first note was filed by the Choir in the Margin — the blank space around
// the world's text, where everything Act 1 "lost" was stored. Wren's lamp is the pen.
// See Notes/Act 2.md and Notes/World Rebuild.md.

import type { Script } from "./dialogue.ts";

// ============ ACT TRANSITION (title screen: ACT II) ============

export const ACT2_PROLOGUE: Script = [
  { who: "NARRATOR", circle: "YOU", text: "The credits should have rolled. Instead, the light over Cinderhold stays even. Too even. A remembered fire breathes. This one does not." },
  { who: "WREN", circle: "NEED", text: "My lamp guttered when I spoke the word. Nobody mentioned it. I mentioned it." },
  { who: "NARRATOR", text: "You step through the Fold's new door — the one that was not there yesterday — and the world's pencil sketch of itself unfolds around you." },
  { who: "MOTE", req: { flag: "heard_mote_breathe" }, text: "You said it too, back at the end. Copied. I kept the word. I did not know where I heard it. Now I do: from the shelf that is warm." },
  { who: "WREN", circle: "GO", text: "Everything the Choir filed was kept, not destroyed. And the first note... the first note was filed too. Let's go get it back." },
  { who: "NARRATOR", text: "MECHANIC: EMBERLIGHT. Your lamp is a pen now. Face a faded tile and press CONFIRM to re-ink it into the world. Knowledge is currency: what you understood in Act 1 becomes EMBERS." },
];

// ============ CHAPTER 7: The Filing Dark ============

export const CH7_OPEN: Script = [
  { who: "NARRATOR", circle: "YOU", text: "The Filing Dark. Cinderhold, drawn in pencil. The sea, crossed out. Everything here is a draft of a place you know — and drafts keep." },
  { who: "WREN", text: "Level one. One skill. No tonics. ...Fine. I remember how this goes. I remember more of how it goes than I did before." },
  { who: "TACET", circle: "SEARCH", text: "ah — a reader! standing in uncited space. hello. hello. please note: I was born from a silenced bar of music, which means I have never once been sure I exist, and I have made peace with it." },
  { who: "WREN", text: "You're... a rest?" },
  { who: "TACET", circle: "FIND", text: "a TACET. a marginalian. I hold the notes the Choir could not sing. there is a Redactor up north who files readers. I have been avoiding him for approximately nine hundred bars." },
  { who: "TACET", text: "may I come? I am very good at holding a silence while you work. it is my only hobby." },
  { partyJoin: "quill", text: "Tacet joins the party! (Errata)" },
];

export const CH7_TAXMAN: Script = [
  { who: "???", text: "TOLL. ...wait. wait. I know that voice. I know that LAMP." },
  { who: "TITHER", text: "Wren. I am — I was — a file clerk. The Choir filed me first because I asked questions in triplicate. Here in the Margin I run the lamp-post. I still toll, but in good conscience. Receipts included." },
  { who: "WREN", text: "You filed our remembrance." },
  { who: "TITHER", text: "I filed what I was ordered to file, and then I was filed for it, and then I read my own ledger, and then I was — are you looking at me like that? I am restored. Mostly. The lamp-post hums when I tell the truth." },
  { who: "TITHER", circle: "SEARCH", text: "Touch the lamp and I will tune it for you. Tuned lamps re-ink whole areas and remember you between visits. That is the Margin's whole customer service. We are very proud of it." },
  { who: "NARRATOR", text: "MECHANIC: LAMP TUNING. At a tuned lamp-post, replay the lamp's note-sequence on the dials. Success re-inks the area, opens shortcuts, and pays EMBERS." },
  { setFlag: "met_taxman_margin", text: "The Tither joins the lamp-post. (Fast travel + tuning)" },
];

export const CH7_BOSS_PRE: Script = [
  { who: "THE REDACTOR", circle: "TAKE", text: "a reader. uncited. unverified. your margins are non-compliant." },
  { who: "TACET", text: "oh no. oh no oh no. that is the Redactor. he files living things. he filed me. I walked out of my own filing, which I am told is unprecedented." },
  { who: "WREN", text: "He seals skills with redactions. Guard when he winds up — a sealed page writes nothing." },
  { who: "THE REDACTOR", text: "compliance is mercy. submission is draft. you are being edited." },
  { battle: { group: ["redactor"], boss: "redactor", winFlag: "beat_redactor", onWin: "ch7_after_boss" } },
];

export const CH7_AFTER_BOSS: Script = [
  { who: "THE REDACTOR", text: "compliance... failed... my ledger... was always... a drawer..." },
  { who: "NARRATOR", circle: "RETURN", text: "The Redactor unwrites himself into a clean blank page — and the page flutters, and lands, and is read. Filed things do not stay filed where a pen has been." },
  { who: "TACET", text: "he filed the SEED'S NAME. I have the receipt. it is a very long receipt. the third syllable is in the STACKS, shelf forty-one, under GRIEF, which the label wore off of." },
  { who: "WREN", circle: "CHANGE", text: "The Choir kept the seed's grief filed. And my lamp... my lamp knew. It guttered because the pen knew it was writing a copy." },
  { who: "NARRATOR", text: "The stacks open to the south. What the Choir kept is still kept. — Chapter 7 complete." },
  { chapterEnd: true },
];

// ============ CHAPTER 8: The Kept Things ============

export const CH8_OPEN: Script = [
  { who: "NARRATOR", circle: "YOU", text: "The Kept Things. Rows and rows of filed Primes: GRAVITY, LIGHT, TIME, MOTION, MEMORY, NAME. The shelves are warm, exactly like the notice said." },
  { who: "TACET", text: "shelf forty-one. GRIEF. the label is gone but the wood remembers what it was labelled. that is the third syllable's address." },
  { who: "KING", circle: "NEED", text: "HALT. Or rather: proceed, at a price. I am the Ledger-King. I was the Choir's file clerk before I was a boss, and my treasury is this index. You have read me before. I remember being read." },
  { who: "WREN", text: "You fought us on the road of echoes. You collect what the Choir dropped." },
  { who: "KING", text: "I collect what the Choir dropped, and I have spent nine hundred bars learning that a treasury of dropped things is a treasury of people. I would like to be on the other side of the ledger. Let me index for you. Margin Stance: I mark, you bear down." },
  { who: "KING", circle: "FIND", text: "my old fight taught you Focus. My new fight teaches you why Focus mattered: every marked thing is a thing someone loved. Use it kindly." },
  { partyJoin: "unwritten_king", text: "The Ledger-King joins the party! (Indexer)" },
];

export const CH8_BOSS_PRE: Script = [
  { who: "NARRATOR", text: "Shelf forty-one is empty — and the emptiness is stacked. Every Prime the Act 1 bosses dropped has been shelved here, and the shelf will not hold them all." },
  { who: "THE HALF-HEARD", circle: "TAKE", text: "[ GRAVITY. LIGHT. MEMORY. NAME. ] — I am what is left when a note is silenced twice. I remember being four bosses. I remember being none." },
  { who: "KING", text: "It uses our old skills. You learned them once. Read it the way you read yourself." },
  { who: "WREN", text: "Downpour, emberlight, strip-shell. I know all three. I taught them to myself." },
  { battle: { group: ["half_written"], boss: "half_written", winFlag: "beat_half_written", onWin: "ch8_after_boss" } },
];

export const CH8_AFTER_BOSS: Script = [
  { who: "THE HALF-HEARD", text: "four bosses... one silence... thank you. thank you for finishing the note." },
  { who: "NARRATOR", circle: "RETURN", text: "The Half-Heard settles onto shelf forty-one like a book finally shelved. The grief on this shelf is not the seed's. It is the Choir's. The Choir grieved too, file clerk that it was." },
  { who: "KING", text: "Then the third syllable is not in the stacks. It is in the HEART. The First Note waits, silenced and not gone, and it has been waiting to be SUNG rather than relit." },
  { who: "NULL7", req: { roster: "null7" }, text: "my hesitation log. I refused to file living things. that refusal is the only map of where the Choir files things. follow the refusal." },
  { who: "WREN", circle: "CHANGE", text: "Two syllables of the seed's name I already know: WARM. HOME. The third is the one that hurts. The third is grief. The seed's name for being unwritten." },
  { who: "NARRATOR", text: "The heart of the Margin opens. — Chapter 8 complete." },
  { chapterEnd: true },
];

// ============ CHAPTER 9: The First Note ============

export const CH9_OPEN: Script = [
  { who: "NARRATOR", circle: "YOU", text: "The First Note. At the heart of the Margin: a blank 8x8 star. Silenced. Not gone. It has been waiting, the way a question waits." },
  { who: "TACET", text: "it is not a copy of the first light. it IS the first light. the copy above is the draft that became canon. you held the pen the whole time and the pen was you." },
  { who: "KING", text: "Three endings are filed here, reader. Choose which one the world keeps. The Margin remembers every edit. There is no undo. There is only ink." },
  { who: "WREN", text: "My lamp remembers loudly. It has been remembering for me all act. Now I write." },
];

export const CH9_BOSS_PRE: Script = [
  { who: "THE SILENT PAGE", circle: "TAKE", text: "[ ... ]" },
  { who: "NARRATOR", text: "The star's fear takes shape: the Silent Page — the unwritten note's dread of being sung wrong. It will unwrite your skills one by one. Win with what was never stripped: your strike, your sigils, your guard, your echoes." },
  { who: "WREN", text: "Every skill it strips, I will carry anyway. The lamp remembers. My strike remembers. Let it try." },
  { battle: { group: ["blank_page"], boss: "blank_page", winFlag: "beat_blank_page", onWin: "ch9_choice" } },
];

export const CH9_CHOICE: Script = [
  { who: "THE SILENT PAGE", text: "[ ... ]" },
  { who: "NARRATOR", circle: "FIND", text: "The fear unwrites itself into a clean page. The blank star hovers at listening height. Your lamp — the pen — waits for the third syllable." },
  {
    who: "WREN", circle: "CHANGE",
    text: "WARM. HOME. And the third... the third is the one that hurts. Say it and the world keeps its scar and its story. Or rewrite it. Or close the book. Choose.",
    choices: [
      { text: "INScribe the third syllable: GRIEF. (merge copy and original)", setFlag: "ending_inscribe" },
      { text: "REWRITE the old draft: undo the Quieting entirely.", setFlag: "ending_rewrite" },
      { text: "CLOSE the book: leave the note a question.", setFlag: "ending_close" },
    ],
  },
];

export const CH9_END_INSCRIBE: Script = [
  { who: "WREN", text: "WARM. HOME. ...GRIEF. — I name you what was filed against you. Be unwritten no more." },
  { who: "NARRATOR", circle: "RETURN", text: "The blank star reads its own name and remembers being warm AND remembers being hurt, and both are the seed. The copy and the original shelve themselves into one star. Above Cinderhold, the light breathes: flicker. lean. catch." },
  { who: "MOTE", text: "It breathes. It was always going to breathe. I just heard it first." },
  { who: "KING", text: "Ledger closed. Treasury emptied into the world where it belongs. I bill you for the apology. It is sincere. It is very expensive. I accept my own currency." },
  { who: "TACET", text: "erratum: the sentence 'the end' has been corrected to 'an ending.' the Margin is now part of the world. new shelves, new drafts, new readers. thank you for citing me." },
  { who: "NARRATOR", text: "ENDING: INSCRIBE — the seed's grief gets a name, and the world keeps its story, scar and all. The Margin stays open. — THE END, ACT II." },
  { chapterEnd: true },
];

export const CH9_END_REWRITE: Script = [
  { who: "WREN", text: "WARM. HOME. GRIEF. — and then I strike it all out, and write the world back the way it was. Before the Quieting. Before the filing. Before any of it." },
  { who: "NARRATOR", circle: "RETURN", text: "The Margin folds itself away like a cleaned desk. Cinderhold relights — the old way, the loud way, the way with all its pain intact. The Quieting never happened. Neither did the heroes it made." },
  { who: "KING", text: "A treasury with nothing dropped in it. I am unemployed, reader. I will miss being read. I will miss being YOU more." },
  { who: "TACET", text: "I was born from a silenced bar. If the bar is unsilenced... I may never have been born. ...please note: I am glad. I am here anyway. Drafts keep." },
  { who: "NARRATOR", text: "ENDING: REWRITE — the old draft becomes canon again. Everything healed in Act 1 is un-healed, and the world is heavy with the pain it used to carry. Bittersweet, and yours. — THE END, ACT II." },
  { chapterEnd: true },
];

export const CH9_END_CLOSE: Script = [
  { who: "WREN", text: "WARM. HOME. ...and the third I will not say. Some questions are load-bearing. Leave the note a question, and the world keeps its scar, and the scar keeps its story." },
  { who: "NARRATOR", circle: "RETURN", text: "You close the book gently. The blank star settles back into its waiting — silenced, not gone, patient as a shelf. The Margin dims to a reading-light and stays that way, for anyone who comes looking." },
  { who: "MOTE", text: "Even. Too even. ...no. Listen. It breathes now. Not because you wrote it. Because it was always going to, and you let it." },
  { who: "TACET", text: "the quietest ending. I approve. I also weep, which for a rest-note is irregular." },
  { who: "NARRATOR", text: "ENDING: CLOSE — the note stays a question; the lamp goes out; the world keeps its scar and its story. The Margin remains, dim and open, for the next reader. — THE END, ACT II." },
  { chapterEnd: true },
];

export const ACT2_SCRIPTS: Record<number, { open: Script; bossPre: Script; afterBoss: Script }> = {
  7: { open: CH7_OPEN, bossPre: CH7_BOSS_PRE, afterBoss: CH7_AFTER_BOSS },
  8: { open: CH8_OPEN, bossPre: CH8_BOSS_PRE, afterBoss: CH8_AFTER_BOSS },
  9: { open: CH9_OPEN, bossPre: CH9_BOSS_PRE, afterBoss: CH9_END_INSCRIBE }, // choice + ending run after the win (game.ts)
};

// Named Act 2 scripts addressable by NPC/lamp id.
export const ACT2_NAMED: Record<string, Script> = {
  quill: CH7_OPEN,
  taxman_margin: CH7_TAXMAN,
  end_inscribe: CH9_END_INSCRIBE,
  end_rewrite: CH9_END_REWRITE,
  end_close: CH9_END_CLOSE,
  prologue: ACT2_PROLOGUE,
};