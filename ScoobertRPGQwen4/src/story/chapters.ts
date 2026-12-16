// Chapter scripts. Each chapter's main story beat follows Dan Harmon's 8-step circle,
// tagged with `circle` fields so the Fun Metrics rubric can audit coverage.
// The overarching arc across chapters follows Campbell's Hero's Journey (see Notes/Chapters.md).
//
// World: THE HUSH & the KEENING (see Notes/World Rebuild.md). Before there was a universe
// there was the Hush — a perfect silence. Then the Keening: the first sound, which cracked
// the silence open and crystallized into six Primes (Gravity, Light, Time, Motion, Memory,
// Name). The Hush sends Archivists — the Choir — to file the Keening away as an error, and
// they have been quieting the Primes one by one (the Quieting). At the center hangs the
// Seed-Lamp: the Keening's ember. Relight it, or the note fades and the universe never happens.
// Internal ids, flags, map keys, and save fields are unchanged — only names and lore moved.

import type { Script } from "./dialogue.ts";

// ============ CHAPTER 1: The Lamp That Remembers ============
// Hero's Journey: Ordinary World -> Call to Adventure

export const CH1_OPEN: Script = [
  { who: "NARRATOR", circle: "YOU", text: "Cinderhold sleeps under a sky that forgot the stars. You are Wren, Ember-Keeper of the last lamp. Your flame remembers things. Lately, it remembers loudly." },
  { who: "WREN", circle: "YOU", text: "Three districts dark tonight. The Quieting eats another light every week. If the lamp goes out, so do we." },
  { who: "MAYOR", circle: "NEED", text: "Wren! The Tither's Office out on the road of echoes. It files our REMEMBRANCE now. Pay in memory, or pay in nothing at all." },
  { 
    who: "WREN", 
    circle: "NEED", 
    text: "I'll go. My lamp flickers when it hears static. Something out there is unwriting the road.",
    choices: [
      { text: "I'll fight the Quieting.", setFlag: "brave_path", effect: "courage" },
      { text: "Maybe someone else should go...", setFlag: "hesitant_path", effect: "doubt" },
      { text: "What's in it for me?", setFlag: "selfish_path", effect: "gain" }
    ]
  },
  { who: "MAYOR", circle: "GO", text: "Take this tonic. And Wren — listen to what the old things say. They remember being real." },
];

export const CH1_SHRINE: Script = [
  { who: "SHRINE ECHO", circle: "SEARCH", text: "...light... remember us... the Tither counts what we were..." },
  { who: "WREN", text: "The shrine is an echo of a place the Quieting already took. My lamp is reading it like a page." },
  { who: "NARRATOR", text: "MECHANIC: ECHO-READING. Walk into shimmering spots to hear what happened there. Echoes hint at hidden things." },
];

export const CH1_MEET_MOTE: Script = [
  { who: "???", circle: "SEARCH", text: "...ring... ring... the decay won't take me... who remembers me..." },
  { who: "WREN", text: "A chorus-mote? You're a splinter of the Keening that took the shape of a bell, aren't you? My lamp says you're made of leftover song." },
  { who: "MOTE", circle: "FIND", text: "Vesper. Designation: leftover echo. The Choir filed my note. You carry a flame that remembers the first sound. Carry me to the lamp." },
  { who: "WREN", text: "Then we're both ringing the same note. Come with me, Vesper?" },
  { who: "MOTE", req: { flag: "brave_path" }, text: "You said you'd fight it out there. A mote of leftover song believes you. That is a kind of fuel." },
  { partyJoin: "mote", setFlag: "quest_broadcast_started", text: "Vesper joins the party!" },
];

export const CH1_BOSS_PRE: Script = [
  { who: "TITHER", circle: "TAKE", text: "HALT. This road is unwritten. Toll: one childhood, payable in installments of regret." },
  { who: "WREN", text: "Your ledger is made of forgetting. My lamp burns what remembers. Let's balance the books." },
  { battle: { group: ["taxman"], boss: "taxman", winFlag: "beat_taxman", onWin: "ch1_after_boss" } },
];

export const CH1_AFTER_BOSS: Script = [
  { who: "TITHER", text: "Receipt... rejected... I remember... I was a note once..." },
  { who: "NARRATOR", circle: "RETURN", text: "The Tither's Office dissolves into moths of static. But the Quieting deepens: the road home now hums a hymn the Choir sings." },
  { who: "WREN", circle: "CHANGE", text: "The Choir isn't just eating the road. It's eating the SEED-LAMP's story. Vesper heard it too — the first light was unwritten from the inside." },
  { who: "MOTE", text: "To relight a lamp, first learn its note. The Glass Quarter keeps the first lesson." },
  { chapterEnd: true },
];

// ============ CHAPTER 2: Sigils in the Static ============
// Refusal of the Call -> Meeting the Mentor

export const CH2_OPEN: Script = [
  { who: "NARRATOR", circle: "YOU", text: "The Glass Quarter. Buildings flicker between the sound they were and the silence the Choir imagines. Halix is reading facets into the air itself." },
  { who: "VES", circle: "NEED", text: "You're the ember-keeper. Good. Sigils are how you argue with reality. Combine glyph-drops into sigils: buffs, tools, keys." },
  { 
    who: "WREN", 
    text: "I'd rather tend lamps than rewrite laws.",
    choices: [
      { text: "Teach me anyway.", setFlag: "eager_student", effect: "learn" },
      { text: "This feels wrong.", setFlag: "reluctant", effect: "resist" },
      { text: "Can sigils help people?", setFlag: "compassionate", effect: "care" }
    ]
  },
  { who: "VES", circle: "GO", text: "Refusal noted. Filed. Ignored. The Antiphon prays at the bell tower tonight. Come, or stay static forever." },
];

export const CH2_TUTORIAL: Script = [
  { who: "NARRATOR", circle: "SEARCH", text: "MECHANIC: SIGIL CRAFTING. Open the menu (press M in town) and combine glyph drops: A+B = Ward Sigil, A+C = Flare Sigil, B+C = Anchor Sigil. Sigils become battle items and unlock fusion later." },
  { who: "VES", circle: "SEARCH", text: "Glyphs drop from static-kin. Collect three kinds and I'll teach you the first binding." },
];

export const CH2_VES_JOIN: Script = [
  { who: "VES", circle: "FIND", text: "You bind cleaner than the Warden-Priests did. They had quills. You have a lamp that argues back." },
  { who: "VES", text: "Count me in. Someone should keep the party's laws tidy." },
  { who: "VES", req: { flag: "hesitant_path" }, text: "You hesitated at the call. Good. The Wardens who bound the light in the old drafts never hesitated — and look where that left the sky." },
  { partyJoin: "ves", text: "Halix joins the party!" },
];

export const CH2_BOSS_PRE: Script = [
  { who: "ANTIPHON", circle: "TAKE", text: "BEHOLD. The first sound was a draft. We are editing. The final cut: silence, and gratitude for it." },
  { who: "WREN", text: "You can't edit a sound into silence. Halix says reality has footnotes. I say my lamp has opinions." },
  { battle: { group: ["static_sermon"], boss: "static_sermon", winFlag: "beat_sermon", onWin: "ch2_after_boss" } },
];

export const CH2_AFTER_BOSS: Script = [
  { who: "ANTIPHON", text: "Draft... rejected... the sound... had a name..." },
  { who: "NARRATOR", circle: "RETURN", text: "The bell tower powers down. In the quiet, the whole quarter remembers color at once. It is beautiful. It is also a target." },
  { who: "VES", circle: "CHANGE", text: "The Choir noticed us. Next they'll send gravity itself to nap on us. Osk braces the Bracing Vault — if we can wake the floor." },
  { chapterEnd: true },
];

// ============ CHAPTER 3: The Gravity That Naps ============
// Crossing the Threshold

export const CH3_OPEN: Script = [
  { who: "NARRATOR", circle: "YOU", text: "The Bracing Vault. Gravity here sleeps in shifts. Half the vault is ceiling to someone else. Osk drills repetitions upside-down." },
  { who: "OSK", circle: "NEED", text: "The Sleepless Gate seals the way to the Choir's belly. Only someone who can wake gravity passes. My knees used to be able to. Now they nap too." },
  { 
    who: "WREN", 
    text: "We flip gravity in the vault. Glow-tiles are switches. Walk on them, and up becomes a rumor.",
    choices: [
      { text: "I'll wake the floor.", setFlag: "confident", effect: "dare" },
      { text: "What if I fall forever?", setFlag: "fearful", effect: "fear" },
      { text: "Can Osk come too?", setFlag: "inclusive", effect: "party" }
    ]
  },
  { who: "OSK", circle: "GO", text: "Then let's fall upward together. Try not to scream. It echoes." },
];

export const CH3_TUTORIAL: Script = [
  { who: "NARRATOR", circle: "SEARCH", text: "MECHANIC: GRAVITY FLIP. Step on glow-tiles (g) to rotate the vault's gravity. Some doors only open upside-down. The boss arena can be entered from the ceiling." },
  { who: "OSK", circle: "SEARCH", text: "Grav-mites carry glyph-c. My old captain kept one as a paperweight. She said weight is just attention the world gives you." },
];

export const CH3_OSK_JOIN: Script = [
  { who: "OSK", circle: "FIND", text: "You woke the floor. I owe the ceiling an apology. Count me in — someone should land first." },
  { who: "OSK", req: { flag: "fearful" }, text: "You were afraid of the fall. I fell for nine chapters straight. Fear is just gravity with opinions. Come down with me anyway." },
  { partyJoin: "osk", text: "Osk joins the party!" },
];

export const CH3_BOSS_PRE: Script = [
  { who: "SOMNUS", circle: "TAKE", text: "Zzz... no entry... the Choir filed the door under 'later'... zzz..." },
  { who: "OSK", text: "Everything sleeps so the Choir doesn't have to fight. Wake it up, Wren. Gently. It's a doorman, not a villain." },
  { battle: { group: ["somnus"], boss: "somnus", winFlag: "beat_somnus", onWin: "ch3_after_boss" } },
];

export const CH3_AFTER_BOSS: Script = [
  { who: "SOMNUS", text: "...gate... open... dreamer... remembers... the sound had a NAME..." },
  { who: "NARRATOR", circle: "RETURN", text: "Somnus dissolves into a warm nap. Beyond the gate: the Choir's belly, where names go to be filed. Your lamp dims in respect." },
  { who: "WREN", circle: "CHANGE", text: "The Choir de-crystallizes what it files — shell, memory, emotion, name. We need a weapon that strips back. A decommissioned Archivist unit knows how." },
  { chapterEnd: true },
];

// ============ CHAPTER 4: The Choir of Stripped Names ============
// Belly of the Whale -> The Ordeal

export const CH4_OPEN: Script = [
  { who: "NARRATOR", circle: "YOU", text: "The belly of the whale-song. Names drift past like fish. NULL-7 hangs in the current, rusting, counting the filed." },
  { who: "NULL7", circle: "NEED", text: "UNIT NULL-7. FORMERLY ARCHIVIST, GUILD 9. DE-CRYSTALLIZED INSTEAD OF FILING. I hesitated because I remember what filing costs." },
  { 
    who: "WREN", 
    text: "Hesitation is a feature. The Choir has none. That's why we win.",
    choices: [
      { text: "Recommission with us.", setFlag: "recommission", effect: "accept" },
      { text: "What did filing cost?", setFlag: "curious", effect: "ask" },
      { text: "You're safe here.", setFlag: "protective", effect: "shelter" }
    ]
  },
  { who: "NULL7", circle: "GO", text: "Logically unsound. Joining anyway. The First Archivist holds the seed's last name. We take it back." },
];

export const CH4_TUTORIAL: Script = [
  { who: "NARRATOR", circle: "SEARCH", text: "MECHANIC: CONCEPT COMBAT. In battle, VOID skills strip concepts from foes: Strip Shell lowers defense permanently for the fight; Unmake hits harder the fewer concepts remain. Bosses feel it most." },
  { who: "NULL7", circle: "SEARCH", text: "Name thieves wear stolen names poorly. Strip them, and they forget how to fight wearing them." },
];

export const CH4_NULL7_JOIN: Script = [
  { who: "NULL7", circle: "FIND", text: "I hesitate no longer. Recommissioning log: purpose found. I will strip what eats the sound." },
  { who: "NULL7", req: { flag: "selfish_path" }, text: "Earlier you asked what's in it for you. Honest. I kept a ledger too. Yours is closed in your favor. Do not make me reopen it." },
  { partyJoin: "null7", text: "NULL-7 joins the party!" },
];

export const CH4_BOSS_PRE: Script = [
  { who: "FIRSTARCHIVIST", circle: "TAKE", text: "YOU ARE A LAMP THAT REMEMBERS. WE ARE THE SILENCE THAT FILES. KNEEL AND BE FOOTNOTE." },
  { who: "WREN", text: "Your song has a gap where the seed's name should be. NULL-7 says that gap is a wound. We're here to close it." },
  { battle: { group: ["first_voice"], boss: "first_voice", winFlag: "beat_first_voice", onWin: "ch4_after_boss" } },
];

export const CH4_AFTER_BOSS: Script = [
  { who: "FIRSTARCHIVIST", text: "...gap... closing... the name was... warm... it was... HOME..." },
  { who: "NARRATOR", circle: "RETURN", text: "The First Archivist unravels into daylight. The seed's name is half-recovered: a syllable of warmth. But the Ledger-King sits on the road back, taxing the light." },
  { who: "OSK", circle: "CHANGE", text: "The Choir's reward for us: they promote themselves. The Ledger-King collects what the Choir filed. The Ninth Bell of Many might help — nine voices, one cracked bell-body." },
  { chapterEnd: true },
];

// ============ CHAPTER 5: The Chorus of Many ============
// The Reward -> The Road Back

export const CH5_OPEN: Script = [
  { who: "NARRATOR", circle: "YOU", text: "The Road of Echoes hums with nine voices sharing one cracked bell. The Ninth Bell meets you at the border of its own song." },
  { who: "CHORUS", circle: "NEED", text: "WE ARE MANY. WE WERE A GUILD, A CITY, A MARRIAGE, A MUTINY. THE CHOIR FILED OUR NAMES BUT NOT OUR HARMONY. HELP US RING THE SEED BACK." },
  { 
    who: "WREN", 
    text: "A party of many, then. Swap who fights when the fight turns.",
    choices: [
      { text: "Ring with us.", setFlag: "harmony", effect: "join" },
      { text: "What was your name?", setFlag: "remember", effect: "ask" },
      { text: "The King taxes light...", setFlag: "warning", effect: "caution" }
    ]
  },
  { who: "CHORUS", circle: "GO", text: "THE LEDGER-KING BLOCKS THE ROAD. HE TAXES THE LIGHT. WE WILL OUT-RING HIS TOLL." },
];

export const CH5_TUTORIAL: Script = [
  { who: "NARRATOR", circle: "SEARCH", text: "MECHANIC: PARTY-SWAP TACTICS. Swap your active trio from the party menu (M). Press C in battle to shift stance. Matching a foe's weakness with the right stance (Anchor vs gravity, Reaver vs void) grants +25% damage that round." },
  { who: "CHORUS", circle: "SEARCH", text: "Echo storms guard the king's ledger. They are just grief with good acoustics." },
];

export const CH5_CHORUS_JOIN: Script = [
  { who: "CHORUS", circle: "FIND", text: "WE JOIN. MANY VOICES, ONE LAMP. RING." },
  { who: "CHORUS", req: { flag: "remember" }, text: "YOU ASKED FOR OUR NAME. WE HAD ONE. IT IS 'US' NOW. RING IT WITH US AND WE WILL REMEMBER IT AGAIN." },
  { partyJoin: "chorus", text: "The Ninth Bell joins the party!" },
];

export const CH5_BOSS_PRE: Script = [
  { who: "KING", circle: "TAKE", text: "I AM THE LEDGER-KING. I COLLECT WHAT THE CHOIR FILED. YOUR REMEMBRANCE IS CURRENCY. YOUR LAMP IS CHANGE." },
  { who: "NULL7", text: "Ledgers fail. Concepts endure. Strike the coin from his hand." },
  { battle: { group: ["unwritten_king"], boss: "unwritten_king", winFlag: "beat_unwritten_king", onWin: "ch5_after_boss" } },
];

export const CH5_AFTER_BOSS: Script = [
  { who: "KING", text: "My treasury... unwritten... perhaps... I was unwritten first..." },
  { who: "NARRATOR", circle: "RETURN", text: "The Ledger-King bows himself into blankness. The seed's name is nearly whole: WARM-HOME. One syllable remains, held by the Unsung itself." },
  { who: "CHORUS", circle: "CHANGE", text: "The final road is up. The Seed-Lamp waits, guttering and listening. Whatever happens there, Wren, happens for everyone who remembered." },
  { chapterEnd: true },
];

// ============ CHAPTER 6: Relight the Seed-Lamp ============
// Resurrection -> Return with the Elixir

export const CH6_OPEN: Script = [
  { who: "NARRATOR", circle: "YOU", text: "The Seed-Lamp Chamber. Not dead — unwritten. The first light hangs like a period at the end of a sentence the universe is still reading." },
  { who: "WREN", circle: "NEED", text: "My lamp is the last thing that remembers the Keening. If I step into the Seed-Lamp, I become the match." },
  { who: "MOTE", text: "Wren. Signal integrity: holding. I'm scared. Ring anyway?" },
  { 
    who: "WREN", 
    circle: "GO", 
    text: "I'm scared too. That's why the light will mean something.",
    choices: [
      { text: "I'll relight the lamp.", setFlag: "sacrifice", effect: "hero" },
      { text: "We do this together.", setFlag: "unity", effect: "party" },
      { text: "What happens to me?", setFlag: "worried", effect: "fear" }
    ]
  },
];

export const CH6_TUTORIAL: Script = [
  { who: "NARRATOR", circle: "SEARCH", text: "MECHANIC: SYNTHESIS. Fuse sigils + crystallized law into RESONANCE skills in the menu: Ward+Void = Null-Ward (absorb one concept-hit), Flare+Echo = Dawn Chorus (full-party heal), Anchor+Light = Gravity of Home (guaranteed first strike)." },
  { who: "NULL7", circle: "SEARCH", text: "Final approach. Hush fragments guard the corona. They are what's left of things the light forgot. Forgive them quickly. It is efficient." },
];

export const CH6_ECHO_JOIN: Script = [
  { who: "ECHO", circle: "FIND", text: "...I am the echo of the seed... the part that remembered being warm... take me..." },
  { partyJoin: "echo_sun", text: "The Seed's Echo joins the party!" },
];

export const CH6_BOSS_PRE: Script = [
  { who: "UNSUNG", circle: "TAKE", text: "...you came to light me... i am the unwriting... i am the page before the first word..." },
  { who: "WREN", text: "Then be the page. I'll bring the word." },
  { battle: { group: ["hollow_sun"], boss: "hollow_sun", winFlag: "beat_hollow_sun", onWin: "ch6_ending" } },
];

export const CH6_ENDING: Script = [
  { who: "UNSUNG", text: "...word received... thank you... for remembering me back..." },
  // Ending variants — exactly one plays, keyed by the chapter-6 choice flag.
  { who: "NARRATOR", circle: "RETURN", req: { flag: "sacrifice" }, text: "Wren hands the lamp's last light to the seed and walks home a little dimmer. Cinderhold never asks for it back. That is the difference between a town and a fuel source." },
  { who: "NARRATOR", circle: "RETURN", req: { flag: "unity" }, text: "No one relights the seed alone. Vesper rings, Halix reads the lattice, Osk holds the ladder, NULL-7 logs the miracle, the Ninth Bell hums the frequency. The town lifts the light together, and it holds." },
  { who: "NARRATOR", circle: "RETURN", req: { flag: "worried" }, text: "Wren keeps the lamp burning low, just in case. Some nights that feels like fear. Some nights it feels like honesty. Cinderhold learns to live with both, and calls it hope." },
  { who: "NARRATOR", circle: "RETURN", text: "The Seed-Lamp relights. Not as it was — as it is now: remembered. Colors flood back with a slight delay, like an echo finding its voice." },
  { who: "WREN", circle: "CHANGE", text: "Cinderhold's lamps come on one by one. Vesper becomes a broadcast again. Halix writes new laws. Osk naps on duty. NULL-7 files a report recommending feeling. The Ninth Bell sings the weather." },
  { who: "SEED'S ECHO", text: "Every ending is a lamp someone remembers to light. Yours included, Wren." },
  { who: "NARRATOR", setFlag: "lamp_guttered", text: "One detail the town does not mention: when the word left your mouth, the lamp did not blaze. It guttered. Once. Like a pen flinching on the page. Then it was light, and the town cheered, and nobody brought up the guttering." },
  { who: "MOTE", setFlag: "heard_mote_breathe", text: "One more thing, and then I'll stop. A remembered fire should breathe. Flicker. Lean. Catch. The light over Cinderhold is even. It is copied. …Where did I hear that word? I don't know." },
  { text: "THE END — thank you for playing Hollow Sun." },
  { chapterEnd: true },
];

export const CHAPTER_SCRIPTS: Record<number, { open: Script; bossPre: Script; afterBoss: Script }> = {
  1: { open: CH1_OPEN, bossPre: CH1_BOSS_PRE, afterBoss: CH1_AFTER_BOSS },
  2: { open: CH2_OPEN, bossPre: CH2_BOSS_PRE, afterBoss: CH2_AFTER_BOSS },
  3: { open: CH3_OPEN, bossPre: CH3_BOSS_PRE, afterBoss: CH3_AFTER_BOSS },
  4: { open: CH4_OPEN, bossPre: CH4_BOSS_PRE, afterBoss: CH4_AFTER_BOSS },
  5: { open: CH5_OPEN, bossPre: CH5_BOSS_PRE, afterBoss: CH5_AFTER_BOSS },
  6: { open: CH6_OPEN, bossPre: CH6_BOSS_PRE, afterBoss: CH6_ENDING },
};

// Named one-off scripts addressable by NPC id.
export const NAMED_SCRIPTS: Record<string, Script> = {
  mayor: CH1_OPEN,
  shrine_echo: CH1_SHRINE,
  mote_recruit: CH1_MEET_MOTE,
  ves: CH2_TUTORIAL,
  ves_recruit: CH2_VES_JOIN,
  osk_recruit: CH3_OSK_JOIN,
  null7_recruit: CH4_NULL7_JOIN,
  chorus_recruit: CH5_CHORUS_JOIN,
  echo_recruit: CH6_ECHO_JOIN,
  // chapter tutorials, reachable as echo spots on each chapter map
  ch3_tutorial_echo: CH3_TUTORIAL,
  ch4_tutorial_echo: CH4_TUTORIAL,
  ch5_tutorial_echo: CH5_TUTORIAL,
  ch6_tutorial_echo: CH6_TUTORIAL,
  fold_keeper: [
    { who: "FOLD KEEPER", text: "The Fold bends between chapters. Doors here open where chapters are waiting. Step through when you're ready." },
  ],
};