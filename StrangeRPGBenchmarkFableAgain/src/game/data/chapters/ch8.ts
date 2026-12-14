import type { MapDef } from '../../world/map.ts';
import { HEAP, HEAPTOWN } from './themes.ts';
import { HEAP_BACK } from './ch7.ts';

// Volume two, chapter 8: the Settlement. A dark copy of Settle on the heap, where things answer only what weighs what they weigh.

/** Settle's own plan, with the twelfth house standing on its four rings and no Tether. */
export const townRows = [
  '                        ',
  '    #####..a...#####    ',
  '  ###,,,,......,,,,###  ',
  ' ##,,,,,,..p9..,,,,N,## ',
  ' #,RRRRR,..::..,RRRRR,# ',
  ' #,HWHDH,..::..,H.d.H,# ',
  ' #,,,,|,,..::..,HCCCH5# ',
  ' #,,,,|,,..:...,,j@,,,# ',
  ' yz,q,|,...:ci...,,,,,# ',
  ' #,,1-+----keno.---2,,# ',
  ' #,RRRRR..,|:....,|,,,# ',
  ' #,HWHhH,..|:..,,,|,,,# ',
  ' #,,,,m,,..|:..,RRRRR,# ',
  ' #,RRRRR,..|:..,HWHDH,# ',
  ' #,HWHDH,..|:..,,,,v,8# ',
  ' #,,,,,,,.t|:..,,,,,,,# ',
  ' ##,,0,,,..3:..,,f,,,## ',
  '  ###,,,,..g:..,,,,###  ',
  '    #####..b...#####    ',
  '                        ',
];

/** Lowers a house by one row: the top row becomes ground and every row below it shows the row that was above. */
function sink(rows: string[], x0: number, x1: number, y0: number, y1: number): string[] {
  const g = rows.map((r) => r.split(''));
  for (let y = y1; y > y0; y--) for (let x = x0; x <= x1; x++) g[y][x] = rows[y - 1][x];
  for (let x = x0; x <= x1; x++) g[y0][x] = ',';
  return g.map((r) => r.join(''));
}

/** The village after the fight at the well: every house a row deeper, and the pot gone under. */
const sunkRows = [[3, 7, 4, 5], [16, 20, 4, 6], [3, 7, 10, 11], [16, 20, 12, 13], [3, 7, 13, 14]]
  .reduce((r, [x0, x1, y0, y1]) => sink(r, x0, x1, y0, y1), townRows)
  .map((r, y) => (y === 6 ? r.slice(0, 16) + 'HWHWH' + r.slice(21) : r).replace('t', '.'));

const townUnder = { p: 'P', k: 'S', o: 'O', h: 'J', v: 'V', t: 'Q', i: 'M', m: ',', z: ',', q: ',', j: ',', '1': 'P', '2': 'P', '3': 'P' };

export const maps: MapDef[] = [
  {
    id: 'settlement', light: 0.6, sky: 'heap', name: 'The Settlement', base: '.', tiles: HEAPTOWN, space: 'sky,24,3', music: 'settlement', zone: 'par',
    back: HEAP_BACK, enter: 'town_enter', rise: -8, becomes: 'net_down:settlement2',
    rows: townRows,
    under: townUnder,
    use: { p: 'post_talk', v: 'oven_talk', t: 'pot_talk', i: 'bell_talk', k: 'seat_talk', o: 'well_talk', '1': 'post_plain', '2': 'post_plain', '3': 'post_plain' },
    exits: { a: 'chute:k:up', y: 'heapwest:a:left', b: 'heapsouth:a:down', h: 'house12:a:right' },
    actors: [
      { id: 'shop', spr: 'remshop', at: 'd', v: 's', talk: 'shop8' },
      { id: 'rkid', spr: 'remkid', at: 'q', v: 's', talk: 'rkid_talk' },
      { id: 'net', spr: 'hwnet', at: 'n', v: 's', talk: 'net_fight', if: 'net_up' },
      { id: 'bailiff', spr: 'bailiffnpc', at: 'a', if: 'never', ghost: true },
    ],
  },
  {
    id: 'settlement2', light: 0.6, sky: 'heap', name: 'The Settlement', base: '.', tiles: HEAPTOWN, space: 'sky,24,3', music: 'quiet', zone: 'par',
    back: HEAP_BACK, rise: -8,
    rows: sunkRows,
    under: townUnder,
    use: { p: 'v2_post_after', v: 'oven_after', i: 'bell_talk', k: 'seat_talk', o: 'well_open', '1': 'post_plain', '2': 'post_plain', '3': 'post_plain' },
    exits: { a: 'chute:k:up', y: 'heapwest:a:left', b: 'heapsouth:a:down' },
    actors: [
      { id: 'rkid', spr: 'remkid', at: 'q', v: 's', talk: 'rkid_talk' },
      { id: 'shop', spr: 'remshop', at: 'j', v: 's', talk: 'shop8b' },
      { id: 'bailiff', spr: 'bailiffnpc', at: 'n', v: 's', talk: 'bailiff_net', if: 'hw_stays' },
    ],
  },
  {
    // Three pans have to weigh the same, and the stones that push the crates are needed on the last pan.
    id: 'house12', light: 0.55, name: 'The twelfth house', base: '.', tiles: HEAP, music: 'settlement', zone: 'par', back: HEAP_BACK, enter: 'house_in', puzzle: 'g',
    rows: [
      '###########',
      'da8of.....#',
      '#G###.#.#.#',
      '#g###3#2#w#',
      '#x###.#.###',
      '#####w#w###',
      '###########',
    ],
    under: { d: '`' },
    triggers: { g: 'house_done' },
    chests: { x: 'gear:fourropes' },
    exits: { d: 'settlement:m:down' },
  },
  {
    id: 'heapwest', light: 0.55, sky: 'heap', name: 'The heap, west', base: '.', tiles: HEAP, space: 'sky,24,3', music: 'settlement', zone: 'par', area: 'heap1',
    back: HEAP_BACK, enter: 'heap_enter', rise: -12,
    rows: [
      '####################',
      '######.....#########',
      '####...,.....#######',
      '###..9....,....#####',
      '##..x......N.....###',
      '##......,.........ae',
      '###..............###',
      '####..,......5..####',
      '#####...........####',
      '####....r....,.#####',
      '###......@......####',
      '####..,.......c.####',
      '######.......#######',
      '####################',
    ],
    under: { r: 'L' },
    use: { r: 'west_lamp' },
    chests: { c: 'item:tonic:2' },
    exits: { e: 'settlement:z:right' },
    actors: [{ id: 'sixteen', spr: 'sixteen', at: 'x', v: 's', talk: 'sixteen_talk', if: '!in.sixteen&!belt_back' }],
  },
  {
    id: 'heapsouth', light: 0.55, sky: 'heap', name: 'The heap, south', base: '.', tiles: HEAP, space: 'sky,24,3', music: 'settlement', zone: 'par', area: 'heap2',
    back: HEAP_BACK, enter: 'heap_enter', rise: -12,
    rows: [
      '#########e##########',
      '########.a.#########',
      '######.......#######',
      '#####...,......#####',
      '####.....r......####',
      '###..N...........###',
      '###.......,..q...###',
      '####ssssssssssss####',
      '#####..........#####',
      '######...c....######',
      '########....########',
      '####################',
    ],
    under: { r: 'L' },
    use: { r: 'south_lamp' },
    triggers: { s: 'side8' },
    chests: { c: 'gear:makeweight' },
    exits: { e: 'settlement:g:up' },
    actors: [{ id: 'cow', spr: 'remcow', at: 'q', v: 's', talk: 'cow_talk' }],
  },
];

export const script = `
# town_enter
@if net_up&!net_seen
@run net_stands
@end
@once town_seen
@music settlement
NOUGHT: Twelve roofs. Not a lamp. And look, One. Somebody stirs that pot. Not somebody.
@choice q_w1 This is Settle. | Who lives here?
@if q_w1=0
NOUGHT: Not yours. The weight of yours. Everything ever called from it, put down in the same places.
@else
NOUGHT: Nobody. Remainders. What a thing weighed, with the thing gone up.
@end
NOUGHT: They do not talk to Nought. Never have. Try the post. It has a number cut in it.

# post_talk
@if carry=8
POST: Post. One. Eight ropes, once. None now.
@if !weigh_in
@set weigh_in
POST: Same weight, same word. No other way here.
POST: Well. One. Under it, one book. On it, one hundredweight. Net.
POST: Level things, three. One oven. One house. One belt.
POST: Then the well. Not before.
NOUGHT: It answered. Sixteen years and not a word for Nought. You weigh what it weighs. No more to it.
@note Tare learns Weigh In: in a fight, Tare takes up or sets down weight to match one unit.
@note Things here answer when Tare carries exactly their number.
@else
POST: Level things, three. One oven. One house. One belt.
@end
@else
- A post with two lines cut in it, and a number: 8. It does not answer.
@if !post_hint
@set post_hint
NOUGHT: Not rude. Not listening. Nought thinks it wants its number.
@end
@end

# v2_post_after
POST: Level. Then not level. One well, open.

# post_plain
- A post. The rope that was tied here is still tied here. Nothing is on the other end.

# rkid_talk
@if carry=2
SMALL ONE: Post. One. Hands, two. Ma's orders.
@else
- A small one, holding the post with both hands. A 2 is chalked on its back.
@end

# seat_talk
- A stone seat, worn to fit one man. Dark, and warm, and nobody in it.

# shop8
@if !shop8_seen
@set shop8_seen
SHOP: Shop. One. Contents: some. Prices: yes.
NOUGHT: That one talks to anybody. No weight needed. Only grains.
@end
@run shop_menu

# shop8b
SHOP: Shop. One. Contents: under. Prices: same.
@run shop_menu

# shop_menu
@choice q_shop Stock | Lots
@if q_shop=0
@shop heap
@else
@run lots
@end

# lots
@if lot_roof&lot_nets&lot_name&lot_laugh
SHOP: Lots: none. Shelf: bare. Good.
@stop
@end
@if !lots_seen
@set lots_seen
SHOP: Lots, unclaimed. Four. All from above. Payee: nobody yet.
NOUGHT: No way up for a lot. Not until today. Your line is still pegged at the top, One.
@end
@if !lot_roof
SHOP: Lot. One roof. From: Flotsam. Carriage: 600.
@choice q_lot Send it up, 600 | Leave it
@if q_lot=0
@if grains<600
SHOP: Grains: short. Lot: here.
@else
@pay 600
@set lot_roof
@add lots_sent
- Tare ties the roof to the plumb line and lets go. It goes up, slowly, the right way round.
@sfx rope
@wait 30
@if lots_sent=1
NOUGHT: Never saw a thing leave. Not once. Nought will watch the next one too.
@end
@end
@end
@end
@if !lot_nets
SHOP: Lot. Forty nets. From: Knot. Carriage: 500.
@choice q_lot Send it up, 500 | Leave it
@if q_lot=0
@if grains<500
SHOP: Grains: short. Lot: here.
@else
@pay 500
@set lot_nets
@add lots_sent
- Forty nets in one knot. Tare ties them to the line. They go up.
@sfx rope
@wait 30
@if lots_sent=1
NOUGHT: Never saw a thing leave. Not once. Nought will watch the next one too.
@end
@end
@end
@end
@if !lot_name
SHOP: Lot. One name, struck. From: the Stacks. Carriage: 400.
@choice q_lot Send it up, 400 | Leave it
@if q_lot=0
@if grains<400
SHOP: Grains: short. Lot: here.
@else
@pay 400
@set lot_name
@add lots_sent
- A strip of page with one line ruled out. Tare ties it on. It goes up faster than the roof did.
@sfx rope
@wait 30
@if lots_sent=1
NOUGHT: Never saw a thing leave. Not once. Nought will watch the next one too.
@end
@end
@end
@end
@if !lot_laugh
SHOP: Lot. One laugh, a child's. From: Settle. Carriage: 300.
@choice q_lot Send it up, 300 | Leave it
@if q_lot=0
@if grains<300
SHOP: Grains: short. Lot: here.
@else
@pay 300
@set lot_laugh
@add lots_sent
- A jar with its lid tied down. Something in it knocks twice. Tare ties it on. It goes up.
@sfx rope
@wait 30
@if lots_sent=1
NOUGHT: Never saw a thing leave. Not once. Nought will watch the next one too.
@end
@end
@end
@end

# oven_talk
@if lv_oven
OVEN: Eleven loaves. One oven. Level.
@stop
@end
@if carry=11
OVEN: Eleven loaves. One oven. Warm.
OVEN: One baker, absent. Forty years. One morning.
@set lv_oven
@sfx ok
OVEN: Loaf. One. For the road.
@give stew 1
@run level_check
@if net_up&!net_seen
@run net_stands
@end
@else
- An oven, dark and solid. It is warm. Two lines are cut over the door, and a number: 11.
@end

# oven_after
OVEN: Eleven loaves. One oven. Deep.

# pot_talk
@set pot_seen
@if pot_done
POT: Pot. One. Empty. Good.
@stop
@end
@if !keep.ladle
- A pot with a 3 on it. Something stirs it and has no ladle. It uses a hand that is not there.
@stop
@end
@if carry=3
POT: Pot. One. Soup, cold. Ladle, none.
- Tare holds out Gram's ladle. It is the right ladle.
@sfx heal
@wait 30
POT: Ladle. One. Soup, warm. Bowls, two.
@rest
@set pot_done
@give tonic 2
NOUGHT: Not broth. Better. Nought will not say so near the broth.
@else
- A pot with a 3 on it. Something stirs it and has no ladle. It uses a hand that is not there.
@end

# bell_talk
@set bell_seen
@if bell_done
- The bell. The doors it opened are still open.
@stop
@end
@if carry=5
- Tare pulls where the rope would be. It rings.
@sfx chest
@shake 6
@wait 30
- Twelve doors open. Nobody comes out. The doors stay open.
@set bell_done
BELL: Bell. One. Rope check. Twelve of twelve.
@grains 120
@else
- A bell with no tower and no rope. A 5 is cast into the rim.
@end

# well_talk
@if net_up
- The well. The cap has stood up off it.
@stop
@end
- A well, capped. The cap has a man's shape, lying down. It weighs more than the village.

# level_check
@if lv_oven&lv_house&in.sixteen&!net_up
@set net_up
@shake 24
@wait 20
- Somewhere in the village, something heavy stands up.
@end

# net_stands
@set net_seen
@cam net
@wait 40
- Every roof in the village stands at one height. The pot has stopped.
NET: !!
@camback
NOUGHT: Not him. No voice in it. Only what he weighed.

# net_fight
NET: !!
@if hw_kept&!hw_came
@set hw_came
@shake 10
@show bailiff a
@walk bailiff c
@face bailiff net
HUNDREDWEIGHT: THIS OFFICE HELD THE OTHER END!! This office CLIMBED DOWN it!!
HUNDREDWEIGHT: That is this office's MASS!! Seized in the fall!! Without a Schedule!!
NET: !!
HUNDREDWEIGHT: It has kept the PUNCTUATION!!
@hide bailiff
@join hundredweight
@note Hundredweight fights beside you until this is settled.
@end
@tip Its guard is thick. A hit at par ignores guard and lands double, so Weigh In before Tare hits.
@tip Before Come Down it weighs itself against one of you, and it comes down on that one at par. Brace, or change a weight before it lands.
@tip It cannot weigh less than 16, and each Seize adds 4 to it. Sixteen always weighs 16. Take its weight down to 16 and Sixteen is at par with it.
@if in.hundredweight
@battle c8_boss4
@else
@battle c8_boss
@end
@hide net
@set net_down
@shake 30
@dark 8
@wait 30
@if in.hundredweight
@leave hundredweight
@set hw_stays
@end
@map settlement2 c down
@dark 0
@wait 20
- The village is out of level. Every house has gone down a storey. The pot has gone under.
NOUGHT: Not level, not kept. That is the heap's one rule. Nought forgot to say.
@if hw_stays
HUNDREDWEIGHT: This office is HEAVY!! This office had FORGOTTEN!!
- He stands in his own weight to the ankles, and does not try to get out.
HUNDREDWEIGHT: This office will mind the well. It has minded one before!!
@end
@choice q_w2 We sank them. | The well is open.
@if q_w2=0
NOUGHT: Not for good. Nothing here is for good. That is in the book, Nought thinks. Under there.
@end
SIXTEEN: Year three. "Don't look down. Look where you're going."
@note The well is open. Face it to go down, or to sound it first.

# bailiff_net
HUNDREDWEIGHT: This office is PRESENTLY ATTACHED!! To itself!!

# well_open
@choice q_well Go down. | Sound it. | Not yet.
@if q_well=1
@sound well
@stop
@end
@if q_well=2
@stop
@end
@if !c9_open
@set c9_open
NOUGHT: Down, then. Nought read what is at the bottom. Nought has not told you. Not yet.
@card CHAPTER 9 | The Estate
@ch 9
@end
@map founding a down

# house_in
@once house_in
NOUGHT: Four ropes, all whole. Nobody cut these. Not on this side.
@note Three pans, two lines on each. The gate opens when all three weigh the same.

# house_done
@once lv_house
@sfx ok
- The floor settles. Outside, four ropes go taut together.
HOUSE: House. One. Twelfth of twelve. Level.
@run level_check

# heap_enter
@once c8_tut
NOUGHT: Not remainders. Demands. The window stopped, and now these come up. Not all Nought's doing.
@tip Par: two units of the same weight are at par. A hit between them is doubled and ignores guard. Both ways.
@tip A Demand weighs itself against one of you, then claims from that one at par. Change that member's weight first.
@tip Weigh In sets Tare to a unit's weight. Two lines by a unit show it is at par with whoever is choosing.
@battle c8_tut
NOUGHT: Nothing in them. Nought looked.

# sixteen_talk
@if carry=16
SIXTEEN: Year one. "There. Now you'll stay where I put you."
SIXTEEN: Year four. "Stand up straight. It's only a stone."
SIXTEEN: Year nine. "Hold still. You've grown and it hasn't."
NOUGHT: Not a person. Sixteen stones. Somebody put them on one at a time. Nobody throws those away.
@choice q_x1 You were mine. | Come on, then.
SIXTEEN: Year sixteen. "That's the last one. I've no room for more."
@wait 20
SIXTEEN: Year two. "Up. Rope check."
@hide sixteen
@join sixteen
@note Sixteen joined. Sixteen always weighs 16 and wears nothing but a charm.
SIXTEEN: Year twelve. "You'll grow into it."
@knot fisherman
@run level_check
@else
- A small shape made of stones, sitting. Sixteen of them. It looks at the belt Tare is not wearing.
@if !x_hint
@set x_hint
NOUGHT: No number cut in it. No need. Count them, One.
@end
@end

# west_lamp
- A lamp from some porch. The porch came down with it.
@rest
@save
@if in.sixteen&!t_west
@choice q_sit Get up. | Sit a while.
@if q_sit=1
@set t_west
SIXTEEN: Year seven. "No, you can't take it off to swim."
SIXTEEN: Year eleven. "Sixty years I've checked ropes. You I check twice."
NOUGHT: Nobody ever buckled a thing on Nought. Not to keep Nought down. Not to keep Nought.
SIXTEEN: Year five. "Sit. There's soup."
NOUGHT: Not Nought's soup. Nought will sit anyway.
@end
@end

# south_lamp
- A lamp on its side. It burns sideways.
@rest
@save

# side8
@once side8
NOUGHT: A wardrobe, a wardrobe, and one that copies. Not friendly. Not anything.
@battle c8_side

# cow_talk
@set cow2_seen
@if cow2_done
COW: Cow. One. Line, one. Home, soon.
@stop
@end
@if knot.cowhitch
COW: Cow. One. Barn, none. Still chewing.
- She smells the knot on Tare's line, and gets up, and stands against Tare's side.
@set cow2_done
COW: Hitch. One. Farmer's. Good.
@gear oddbell
@else
COW: Cow. One. Barn, none. Still chewing.
- She does not look up.
@end
`;
