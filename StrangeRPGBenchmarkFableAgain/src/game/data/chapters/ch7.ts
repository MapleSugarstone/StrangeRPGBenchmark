import type { MapDef } from '../../world/map.ts';
import { HEAP, LENDER } from './themes.ts';

// Volume two, chapter 7: the Verso. Tare leaves the core by the back wall, alone, and meets the security that came first.

export const HEAP_BACK = 'sky,24,3 rock,24,3 floor,24,3';

export const maps: MapDef[] = [
  {
    // The core, a year on. The plumb Tare let down never landed, and it does not point at the bead.
    id: 'core2', light: 0.3, sky: 'deep', name: 'The core', base: '.', tiles: LENDER + ' D:door,9,8,s R:rope,9,20,s', music: 'quiet', zone: 'pull',
    back: 'vault,2,8 metal,3,21 metal,3,21',
    rows: [
      '#######d########',
      '#......e.......#',
      '#...I......I...#',
      '#..............#',
      '#......B.......#',
      '#......p.......#',
      '#..............#',
      '#.r............#',
      '#..............#',
      '#......a.......#',
      '################',
    ],
    under: { d: 'D', r: 'R' },
    use: { d: 'v2_door', r: 'v2_rope' },
    actors: [{ id: 'plumb', spr: 'plumbobj', at: 'p', v: 's', talk: 'v2_plumb', if: '!v2_plumb' }],
  },
  {
    id: 'verso1', light: 0.62, sky: 'heap', name: 'The far skin', base: '.', tiles: HEAP, space: 'sky,24,3', music: 'verso', zone: 'heap', area: 'verso1',
    back: HEAP_BACK, enter: 'verso_enter', rise: -10,
    rows: [
      '#########a##########',
      '########...#########',
      '#######..,..########',
      '######ttttttt#######',
      '#####.........######',
      '####..N....,...#####',
      '####...........#####',
      '#####....r....######',
      '######.......#######',
      '#####..,......######',
      '####uuuuuuuuuuu#####',
      '###......X......####',
      '###..,.......c..####',
      '####......K....#####',
      '#####....,....######',
      '######.......#######',
      '########.b.#########',
      '####################',
    ],
    under: { r: 'L' },
    use: { r: 'verso_lamp' },
    triggers: { t: 'v_first', u: 'v_second' },
    chests: { c: 'item:stew:2' },
    exits: { a: 'core2:e:down', b: 'chute:a:down' },
  },
  {
    id: 'chute', light: 0.62, sky: 'heap', name: 'The lip of the chute', base: '.', tiles: HEAP, space: 'sky,24,3', music: 'verso', zone: 'heap',
    back: HEAP_BACK, enter: 'chute_enter', rise: -16,
    rows: [
      '########.a.#########',
      '######.......#######',
      '#####....,....######',
      '####...........#####',
      '####..r.....,..#####',
      '####...........b####',
      '####...kn..sl..#####',
      '####~~~~~~~~~~~#####',
      '####~~~~~~~~~~~#####',
      '####################',
    ],
    under: { r: 'L', s: 'P', b: '`' },
    use: { r: 'chute_lamp', s: 'snd_chute' },
    triggers: { b: 'chute_gate' },
    exits: { a: 'verso1:b:up', b: 'floatroom:a:right?in.nought', l: 'settlement:a:down?teller_done' },
    actors: [
      { id: 'nought', spr: 'nought', at: 'n', v: 'd', dir: 0, talk: 'nought_talk', if: '!in.nought' },
      { id: 'line', spr: 'cableobj', at: 'l', if: 'teller_done', ghost: true },
    ],
  },
  {
    // A float cancels a stone on the thin walk, lightens the crate enough to push, and comes off again on the plate.
    id: 'floatroom', light: 0.62, name: 'The side shaft', base: '.', tiles: HEAP, music: 'verso', zone: 'heap', back: HEAP_BACK, enter: 'float_in', puzzle: 'g',
    rows: [
      '###############',
      'da.o.%%%.f...##',
      '#####~~~####.##',
      '#######;..2..##',
      '###########+###',
      '###########g###',
      '###########b###',
    ],
    under: { d: '`', b: '`' },
    triggers: { g: 'float_done' },
    exits: { d: 'chute:b:left', b: 'verso2:a:down' },
  },
  {
    id: 'verso2', light: 0.55, sky: 'heap', name: 'Under the skin', base: '.', tiles: HEAP, space: 'sky,24,3', music: 'verso', zone: 'heap', area: 'verso2',
    back: HEAP_BACK, enter: 'under_enter', rise: -12,
    rows: [
      '#########a##########',
      '#######.....########',
      '######...,...#######',
      '#####.........######',
      '####..K....N...#####',
      '####...........#####',
      '#####....r....######',
      '######.......###..c#',
      '#####.........ss...#',
      '####...........###.#',
      '####..,...X....#####',
      '#####.........######',
      '######...I...#######',
      '#######.....########',
      '#########b##########',
      '####################',
    ],
    under: { r: 'L' },
    use: { r: 'under_lamp' },
    triggers: { s: 'side7' },
    chests: { c: 'grains:140' },
    exits: { a: 'floatroom:b:up', b: 'window:a:down' },
  },
  {
    id: 'window', light: 0.5, name: 'The paying-out window', base: '.', tiles: HEAP, music: 'quiet', zone: 'heap', back: 'vault,9,8 metal,3,24 floor,24,3',
    rows: [
      '################',
      '#..K..ZqZ..K...#',
      '#..............#',
      '#......n.......#',
      '#tttttttttttttt#',
      '#..............#',
      '#....h.........#',
      '#..............#',
      '#......a.......#',
      '#######x########',
    ],
    triggers: { t: 'teller_scene' },
    exits: { x: 'verso2:b:up' },
    actors: [
      { id: 'teller', spr: 'teller', at: 'q', v: 's', talk: 'teller_after' },
      { id: 'house', spr: 'househeap', at: 'h', v: 's', talk: 'house_look', if: 'house_fell' },
    ],
  },
];

export const script = `
# v2_intro
@once v2_intro
@music quiet
@if ending=1
@page ONE YEAR ON | Entry: Item One, at the core. Holding. | Entry: Settle, on the ground. Paid. | Entry: one plumb, let down a year ago. | Not yet landed.
@end
@if ending=2
@page ONE YEAR ON | Entry: Settle, adrift. Owes nothing. | Entry: one item, stepped off at the casing. | Entry: reason given, one plumb. | Let down a year ago. Not yet landed.
@end
@if ending=3
@page ONE YEAR ON | Entry: one holder of thirty-one, | brought up by kite. | Entry: reason given, one plumb. | Let down a year ago. Not yet landed.
@end
@save

# v2_plumb
@set v2_plumb
- Killick's plumb. It hangs in the middle of the room, on nothing.
- It does not point at the bead. It points at the back wall.
@hide plumb
@keepsake plumb
- It pulls toward the wall the whole time Tare holds it.

# v2_rope
- A rope end comes in through the casing. Somebody has tied tags to it.
@if gram_kept
- A tag in a square hand: "Soup keeps. You don't. Come down."
@end
@if hw_kept
- A tag, stamped twice: "THIS OFFICE HOLDS THE OTHER END!!"
@end
@if grain_kept
- A tag with one grain glued to it: "Found this. Yours if you want it."
@end
@if ounce_kept
- A tag with tooth marks in it. No writing.
@end
- A tag in rope tar: "Nine out of ten. Come back and I'll say why not ten."

# v2_door
- A door in the back wall. A handprint is pressed into it. Six fingers.
@if !v2_plumb
@stop
@end
@if tare_wt>0
- It does not move for a hand with weight in it.
@choice q_v2w Set it all down.
@sfx light
@set tare_wt 0
@look
- Tare puts the weight on the sill. It stays where it is put.
@end
- Tare's hand covers five of the six. The door opens anyway.
@sfx thud
@card VOLUME TWO | Carried Forward
@card CHAPTER 7 | The Verso
@set tare_wt 0
@map verso1 a down

# verso_enter
@once verso_seen
- The far side. Out here everything comes down.

# v_first
@once v_first
@shake 8
- Something small lands on Tare's shoulder and stays there.
@tip On the far side nothing floats. Weight that lands on you stays on you.
@tip Tare can hold 60 here. Heft hits harder the more Tare carries.
@battle c7_solo1
- Three more grains than before. Tare holds them without trying.

# v_second
@once v_second
@tip A Dead Weight breaks up when it goes down, and each of you gets 5 of it.
@tip Brace before it breaks and none of it sticks to you.
@battle c7_solo2

# verso_lamp
- A lamp, fallen with its post. It still burns. Tare rests beside it.
@rest
@save

# chute_enter
@once chute_seen
@walk tare k
@face tare right
@face nought tare
NOUGHT: Hello, One. Nobody comes by the door.
@choice q_n1 Who are you? | One?
@if q_n1=0
NOUGHT: Nought. Item Nought. Nobody says the Item part down here.
@else
NOUGHT: Item One. Not you? Nought was the one before. They count from nought.
@end
@face nought down
NOUGHT: Look. A roof. Not from your side, by the tiles.
NOUGHT: No hurry here, One. Nothing lands twice.
@choice q_n2 Where does it go? | How long have you watched?
@if q_n2=0
NOUGHT: Down. Nobody has been to the bottom. Not Nought. No line that long.
@else
NOUGHT: Sixteen years. Nought kept count. Not much else to keep.
NOUGHT: Where it goes, nobody knows. No line that long.
@end
@face nought tare
NOUGHT: That is a plumb. That is not a small thing. Let it down, One.
@set chute_ask
@note The brass post at the lip takes a line. Face it and press Z to sound the chute.

# nought_talk
@if !chute_ask
@run chute_enter
@stop
@end
NOUGHT: The post, One. Nought cannot reach the notch. Not with this hand.

# snd_chute
@if !chute_ask
- A brass post at the lip, with a notch cut for a line.
@stop
@end
@sound chute
@run chute_after

# chute_after
@if snd_chute<1
@if !in.nought
NOUGHT: Not deep yet. No shame in it. Let it down again.
@end
@stop
@end
@once nought_join
@face nought tare
NOUGHT: Twenty fathom and no floor. Nought thought not.
NOUGHT: The window is down the side. Not down the middle. Nobody knows the way but Nought.
@choice q_n3 Come with me. | Hold this end.
NOUGHT: No rope fits Nought. Never has. Six fingers and not one knot.
NOUGHT: Nought will hold it, then. Not tied. Held.
@hide nought
@join nought
@set v2line
@note Nought joined. Nought can hold 6, and what Nought wears counts toward it.
@if own.sixfinger
NOUGHT: That glove. Not lost, then. That one is Nought's. Nobody else has the hand for it.
@note The Six-finger Glove fits Nought.
@end
NOUGHT: This is how Nought holds a line. Not a real knot. It has never slipped.
@knot zeppelin
@shake 12
NOUGHT: Not good. A lump sum. Those do not fall, One. They climb.
@tip On the far side a unit that holds more than its limit sinks. At its third turn like that, it is buried.
@tip Nought can hold 6. Tare can hold 60. Shoulder and Take It All move weight off Nought.
@tip An enemy sinks the same way. A Lump Sum can hold 24. Give it more and wait.
@tip While another of you weighs 3 or less, the line holds a sinking member up. Each turn of that costs the holder a tenth of its health.
@battle c7_tut
NOUGHT: Under. Nothing to carry off. Tidy.

# chute_gate
@if !in.nought
- A sill with two lines cut in it. Past it, a shaft goes down the side.
@end

# chute_lamp
- A lamp on a chain, let down from somewhere. Nobody is on the other end.
@rest
@save
@if in.nought&!t_chute
@choice q_sit Get up. | Sit a while.
@if q_sit=1
@set t_chute
NOUGHT: Four hundred years at the core. Nothing to do but hold. Nought counted the bolts. Not many.
NOUGHT: Then the casing wore thin and Nought walked out. Nobody stopped it. Nobody was there.
@choice q_s1 Why come down here? | Sixteen years ago.
@if q_s1=0
NOUGHT: Down was the one way not locked.
@else
NOUGHT: Sixteen. They wanted a new one up there, after. Nought did not know. Not then.
@choice q_s2 That was me.
NOUGHT: Not your doing. Not Nought's either.
NOUGHT: Nought is sorry all the same. Not a word Nought ever had a use for.
@end
@end
@end

# float_in
@once float_in
NOUGHT: The side shaft. Nought got through it once. Not quickly.
@note A float weighs less than nothing. Carry one, or face a crate and press Z to tie it on.

# float_done
@once float_done
- A loop of line is tied round the gate post. A reef knot, tied wrong on purpose.
@knot thief

# under_enter
@once under_seen
NOUGHT: Under the skin. The window is not far. You will hear it before you see it.

# under_lamp
- A lamp, burning under a drift of grain. Nought digs it out.
@rest
@save
@if !t_under
@choice q_sit Get up. | Sit a while.
@if q_sit=1
@set t_under
NOUGHT: Nought never ate. Not once. Nobody told Nought it was a thing people did.
@if has.broth>0
@choice q_s3 Give Nought some broth. | Keep it.
@if q_s3=0
@take broth 1
@sfx heal
@wait 30
NOUGHT: Oh. No. No, that is. Is there no more?
NOUGHT: Nought understands the roofs now. Somebody up there is not having this.
@end
@end
@end
@end

# side7
@once side7
NOUGHT: Two lump sums and a chit. Not ours. They do not know that.
@battle c7_side
NOUGHT: Nothing owed. Nought said so.

# teller_scene
@once teller_seen
@walk tare n
@face tare up
TELLER: Paid: one roof. From: Flotsam. Payee: the Estate.
TELLER: Paid: forty nets. From: Knot. Payee: the Estate.
TELLER: Paid: one laugh, a child's. From: Settle. Payee: the Estate.
NOUGHT: It reads every one. Never stops. Nought knows them by heart, and not by choice.
@choice q_t1 Who is the Estate? | Stop paying.
@if q_t1=0
TELLER: Payee: the Estate. From: all holders. Paid: all of it.
NOUGHT: Nobody ever came for any. Not once in sixteen years.
@else
TELLER: Paid: one request. From: bearer. Payee: nobody. Not honored.
@end
TELLER: Paid: one item. From: Settle. Payee: the Estate. Item not presented.
TELLER: Paid: nothing. From: bearer. Payee: this window. Present the item.
@tip The Teller pays a roof, 16 weight, to Tare. Then nets, 10, to your lightest. A braced member takes neither.
@tip Close of Business hits harder for each weight a member carries over its own.
@tip The Teller stands at 30 and can hold 56. It files a small load away. Set Down 27 or more at once and the load comes down on it.
@tip A boss you stop is ready for the next try. Its next wind-up cannot be stopped.
@battle c7_boss
@set teller_done
TELLER: Paid:
@wait 40
TELLER: Paid:
NOUGHT: Not reading. It never did that. Not in four hundred years.
@shake 24
@show house h
@drop house h
@set house_fell
@cam house
@wait 30
TELLER: Paid: one house. From: Settle. Payee: the Estate. Instalment missed. Paid in kind.
NOUGHT: No. That one was not due. One, that is a house from your side.
@camback
@choice q_t2 Whose house?
NOUGHT: Nought cannot tell. Nobody in it. Never is. Only the weight comes.
NOUGHT: A stopped window still pays, One. Not in grains. In whatever is nearest.
@dark 8
@wait 30
@map chute k up
@dark 0
@wait 20
NOUGHT: There. Under the fall. Twelve roofs and not one lamp. Nought never went. No reason to.
@choice q_t3 Now there is.
- Tare takes the rope end out of Nought's hand and ties it round Nought's wrist.
@sfx rope
@wait 30
NOUGHT: Not a knot Nought knows.
NOUGHT: It holds. Nothing ever held on Nought. Not a rope. Not a name.
- Tare pegs the plumb line at the post and lets the rest down. They go down it hand under hand.
@card CHAPTER 8 | The Settlement
@ch 8
@map settlement a down

# teller_after
@if teller_done
TELLER: Paid:
@else
TELLER: Paid: one roof. From: Flotsam. Payee: the Estate.
@end

# house_look
- A house, dark and solid, sunk a storey into the floor.
- One bed. One pot. One mirror. The pot is warm.
`;
