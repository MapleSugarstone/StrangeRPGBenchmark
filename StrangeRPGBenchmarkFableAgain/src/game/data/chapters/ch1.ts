import type { MapDef } from '../../world/map.ts';
import { CAVE, INSIDE, SETTLE } from './themes.ts';

export const settleRows = [
  '           TT           ',
  '    #####  TT  #####    ',
  '  ###,,,,..TT..YY,,###  ',
  ' ##,,,,,,..TTy.,,,,N,## ',
  ' #,RRRRR,..uu..,RRRRR,# ',
  ' #,HWHDH,..::..,H.d.H,# ',
  ' #,L,,|,,..::..,HCCCHQ# ',
  ' #,,,,|,,..:c..,,,s,,,# ',
  ' #,,q,|,..h:zi...,,,,,# ',
  ' #,,1-+----kn-o.---2,,# ',
  ' #,4,,4,..j|mw...,|,,,# ',
  ' #,4,,4,,..|:..,,,|,,,# ',
  ' #,,,,,,,..|:..,RRRRR,# ',
  ' #,RRRRR,..|:..,HWHDH,# ',
  ' #,HWHgH,..|:..,,,,v,,# ',
  ' #,,,,,,,.f|:..,,,b,,,# ',
  ' ##,,F,,,..3:..,,F,,a## ',
  '  ###,,,,..::..,,,,###  ',
  '    #####EEEEEE#####    ',
  '                        ',
];

/** Raises a block of house tiles by one row and leaves taut ropes where its bottom row was. */
export function lift(rows: string[], x0: number, x1: number, y0: number, y1: number): string[] {
  const g = rows.map((r) => r.split(''));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) g[y - 1][x] = rows[y][x];
  for (let x = x0; x <= x1; x++) g[y1][x] = '|';
  return g.map((r) => r.join(''));
}

export const settle2Rows = lift(lift(lift(settleRows, 3, 7, 4, 5), 3, 7, 13, 14), 16, 20, 12, 13);

export const settleUnder = { u: 'U', c: ':', z: ':', m: ':', k: 'S', o: 'O', v: 'V', g: 'J', '1': 'P', '2': 'P', '3': 'P', '4': 'A' };

export const maps: MapDef[] = [
  {
    id: 'gramhouse', light: 0.55, name: "Gram's house", base: '.', tiles: INSIDE, music: 'settle',
    rows: [
      'HHHHWHHHHHHH',
      'HM.c.A.Q.mKH',
      'Ht.....q...H',
      'H.e..rr....H',
      'H..........H',
      'HXB.......XH',
      'HHHHHxHHHHHH',
    ],
    under: { x: 'D' },
    exits: { x: 'settle:g:down' },
    actors: [{ id: 'gram', spr: 'gram', at: 'q', dir: 1, if: '!in.gram&!ch1_done' }],
  },
  {
    id: 'settle', name: 'Settle', base: '.', tiles: SETTLE, space: 'sky,23,1', music: 'settle', zone: 'floor',
    rows: settleRows,
    under: settleUnder,
    exits: { g: 'gramhouse:x:up' },
    use: { o: 'well', '1': 'post1', '2': 'post2', '3': 'post3', '4': 'rings' },
    signs: { y: 'liftsign' },
    triggers: { u: 'lift' },
    actors: [
      { id: 'killick', spr: 'killick', at: 'k', v: 's', talk: 'killick' },
      { id: 'dreg', spr: 'dreg', at: 'd', talk: 'dreg' },
      { id: 'baker', spr: 'baker', at: 'b', dir: 3, talk: 'baker' },
      { id: 'kid', spr: 'kid', at: 'q', talk: 'kid' },
      { id: 'oldman', spr: 'folk:7', at: 'f', talk: 'oldman', roam: 1 },
      { id: 'woman', spr: 'folk:3', at: 'a', dir: 2, talk: 'woman', roam: 1 },
      { id: 'bailiff', spr: 'bailiffnpc', at: 'c', v: 's', talk: 'bailiffwait', if: 'well_open&!bailiff_gone' },
      { id: 'reserve', spr: 'reserve', at: 'z', v: 's', if: 'never' },
      { id: 'ladleobj', spr: 'item', at: 'm', if: 'never', ghost: true },
    ],
  },
  {
    id: 'settle2', name: 'Settle', base: '.', tiles: SETTLE + ' L:laundry,9,0,s', space: 'sky,23,1', music: 'quiet', zone: 'floor', rise: 9,
    rows: settle2Rows,
    under: { ...settleUnder, g: 'D' },
    use: { o: 'well', '1': 'post_after', '2': 'post_after', '3': 'post_after', '4': 'rings' },
    signs: { y: 'liftsign' },
    triggers: { u: 'lift' },
    actors: [
      { id: 'killick', spr: 'killick', at: 'k', v: 's', talk: 'killick2' },
      { id: 'dreg', spr: 'dreg', at: 'd', talk: 'dreg' },
      { id: 'baker', spr: 'baker', at: 'b', dir: 3, talk: 'baker2' },
      { id: 'kid', spr: 'kid', at: 'q', talk: 'kid2' },
      { id: 'oldman', spr: 'folk:7', at: 'f', talk: 'oldman2' },
      { id: 'woman', spr: 'folk:3', at: 'a', dir: 2, talk: 'woman2' },
      { id: 'ovenfly', spr: 'ovenprop', at: 'v', if: 'never', ghost: true },
    ],
  },
  {
    id: 'sounding1', light: 0.1, name: 'The Sounding', base: '.', tiles: CAVE + ' N:bones,3,1,s M:mural,3,8,s', music: 'cave', zone: 'floor', area: 'sounding1',
    back: 'sky,3,2 rock,3,2 floor,28,13', enter: 's1_enter',
    rows: [
      '####################',
      '#########a##########',
      '#########.##########',
      '#######.....########',
      '######.1....N#######',
      '######...L...#######',
      '#######.....########',
      '#########m##########',
      '####......##########',
      '###..,..,...########',
      '###.,..o..g.=...####',
      '###..,....###.s.####',
      '####.._..####...####',
      '#############.######',
      '###########....#####',
      '#########..2....M###',
      '########..,..c.eE###',
      '########....,..#####',
      '##########.#########',
      '##########b#########',
    ],
    under: { a: '|', E: '`' },
    triggers: { m: 's1_motes', g: 's1_stone', s: 's1_sinker' },
    chests: { c: 'item:broth:2' },
    exits: { b: 'sounding2:a:down', a: 'settle:w:down?!reserve_got', E: 'cache1:a:right' },
    actors: [
      { id: 'mote1', spr: 'mote', at: '1', v: 'h', ghost: true, roam: 3, glow: true },
      { id: 'mote2', spr: 'mote', at: '2', v: 'h', ghost: true, roam: 3, glow: true },
    ],
  },
  {
    id: 'sounding2', light: 0.1, name: 'The Sounding, lower', base: '.', tiles: CAVE + ' K:crack,3,2,s M:mural,3,8,s G:weights,2,9,s', music: 'cave', zone: 'floor', area: 'sounding2',
    back: 'sky,3,2 rock,3,2 floor,28,13', enter: 's2_enter',
    rows: [
      '###########################',
      '##########a################',
      '#########...###############',
      '###...............#########',
      '###..8.....,......#########',
      '###......,........#########',
      '###~~~%~~~~~~~~=~~####M####',
      '###...............##....x##',
      '###.!..........,hhk.t....##',
      '###......r.....chh##...w.##',
      '###....,...g.;....#########',
      '#########+#################',
      '########...################',
      '########...################',
      '#########b#################',
    ],
    under: { r: 'L', k: 'K', w: 'G' },
    use: { r: 's2_lamp', k: 'crack1', w: 'twostone' },
    triggers: { g: 's2_gate', h: 'crack_hint', t: 'side1' },
    chests: { c: 'gear:pebble', x: 'gear:sixfinger' },
    exits: { a: 'sounding1:b:up', b: 'reserve:a:down' },
  },
  {
    id: 'reserve', light: 0.12, name: 'The Reserve', base: '.', tiles: CAVE, music: 'cave', zone: 'floor',
    back: 'sky,3,2 rock,3,2 floor,28,13',
    rows: [
      '################',
      '######.a.#######',
      '#####.....######',
      '####.......#####',
      '####ttttttt#####',
      '####.......#####',
      '####...l...#####',
      '####..ps...#####',
      '####..YrY..#####',
      '####..I.I..#####',
      '####.......#####',
      '######.u.#######',
      '################',
    ],
    under: { u: 'U' },
    triggers: { t: 'lead_fight' },
    exits: { a: 'sounding2:b:up?!lead_met' },
    actors: [
      { id: 'lead', spr: 'lead', at: 'l', v: 's', if: '!reserve_got' },
      { id: 'reserve', spr: 'reserve', at: 'r', v: 's', if: '!reserve_got' },
    ],
  },
];

export const script = `
# intro
@music settle
@face gram tare
GRAM: Up. Rope check.
@walk gram e
@face gram tare
GRAM: Belt first. Hold still, chick.
@sfx equip
@wait 24
GRAM: Fourteen. Fifteen. Sixteen. One a year.
GRAM: Quit wriggling. Without it you'd be over the roof by now.
@choice q_belt It pinches. | When do I get a lighter one?
@if q_belt=0
GRAM: It's sixteen stones on a strap. It's meant to pinch.
@else
GRAM: Everybody else's is lighter. Everybody else weighs something.
@end
GRAM: And your line. Reef knot. Left over right, right over left.
@sfx rope
@knot reef
GRAM: Three posts before the soup goes cold. Come on.
@join gram
@note Arrows: move. Z: talk or check. X: menu.

# post1
@if p1
- The knot is tight.
@else
@set p1
@add posts
@run postsay
@end

# post2
@if p2
- The knot is tight.
@else
@set p2
@add posts
@run postsay
@end

# post3
@if p3
- The knot is tight.
@else
@set p3
@add posts
@run postsay
@end

# postsay
@if !in.gram
- The knot is tight.
@stop
@end
@if posts=1
GRAM: Bowline, pulled down hard. Good. That's one.
@end
@if posts=2
GRAM: That's two. Somebody's been at this one with a granny knot. I'll have words.
@end
@if posts=3
GRAM: Three. Three posts, eleven houses, one well. All down.
GRAM: Soup, then. Go and tell Killick it's on. He'll not come. Tell him anyway.
@set soup_call
@end

# post_after
- The rope is as tight as a rope gets.

# bailiff_arrives
@wait 20
@shake 10
GRAM: That's the lift. Nobody's due.
@cam u
@drop bailiff u
@wait 30
@walk dreg h &
@walk baker i &
@walk woman j &
@walk bailiff c slow
@camback
@walk tare n &
@walk gram m
@waitall
@face tare bailiff
@face gram bailiff
BAILIFF: By the Fourth Schedule of Recovery, this office is DESCENDED!!
BAILIFF: Settle!! Eleven houses, one well, one anchorite. Four thousand stone at loan. In arrears!!
BAILIFF: Remit by noon. Failing which, this office collects the security.
BAILIFF: Security pledged: Item One.
@wait 20
@face dreg tare
@face baker tare
@face woman tare
@face kid tare
@face gram tare
@wait 50
@emote tare ?
KILLICK: The item stays.
@face bailiff killick
BAILIFF: The anchorite addresses this office out of Schedule!!
KILLICK: I sign for this village. That is my seat.
KILLICK: There is a reserve. It is in the Sounding. The Sounding is down the well.
BAILIFF: Then fetch it up!! Noon. This office waits. This office is EXCELLENT at waiting!!
@face gram killick
GRAM: Down the well. At my age.
KILLICK: Tare goes. Gram holds the rope.
@face tare killick
@choice q_item What is Item One? | Why did they all look at me?
KILLICK: The well is open. Noon is close.
@face gram tare
GRAM: You heard him, chick. Hook your line to mine.
@set well_open
@walk dreg d &
@walk baker b &
@walk woman a

# well
@if ch1_done
- The rope is gone. The Sounding is shut.
@stop
@end
@if reserve_got
- The rope is coiled at the rim.
@stop
@end
@if well_open
@choice q_well Climb down. | Not yet.
@if q_well=0
@map sounding1 a
@end
@else
GRAM: Water's on odd days. Today's even. Leave the bucket.
@end

# liftsign
- LIFT. ASSESSORS AND THEIR OFFICERS. BY SCHEDULE.

# lift
@if ch1_done
@choice q_lift Go up. | Not yet.
@if q_lift=0
@card CHAPTER 2 | Knot
@ch 2
@map knot a up
@end
@end

# dreg
@if has_twostone&!knot.fist
DREG: That's my two-stone. Stamp and all. Where was... no. Don't tell me.
DREG: One knot I know. It's for a weighted line. Hold still.
@sfx rope
@knot fist
@stop
@end
@if ch1_done
DREG: Going up? Buy rope. Buy more than you think.
@else
@if well_open
DREG: The Sounding. Huh. Take broth. And a mallet, if you've the grains.
@if !dreg_ask
DREG: And look. My two-stone went down the well Tuesday. Bucket rope and all.
DREG: Shop weight. I've sold by guess since. It'll have rolled east. Things do, down there.
@set dreg_ask
@end
@else
DREG: Rope, stone, broth. Rope's cheap this year. Stone isn't.
@end
@end
@shop settle

# baker
@if !baker_1
@set baker_1
BAKER: Morning. Don't lean on the oven. It's what holds the house down.
@else
BAKER: A loaf's a grain. It was half a grain when a loaf weighed something.
@end

# baker2
BAKER: Fifteen years of bread in that oven. It'll be over the clouds by now.

# kid
@if !kid_1
@set kid_1
KID: Ma ties me to the post till rope check's done. I can nearly reach the well from here.
@else
KID: You've got no shadow. I looked. Ma says it's rude to say.
@end

# kid2
@if !kid_2
@set kid_2
KID: Ma says I stay tied all day now.
@else
KID: Gram had a shadow. It went up after her. A bit slower. I watched it.
@end

# woman
@if !woman_1
@set woman_1
WOMAN: Light year. We took three stones off the roof beam to make the payment.
@else
WOMAN: Gram says my knots are a disgrace. She does them over when she thinks I'm out.
@if in.gram
GRAM: You're never out.
@end
@end

# woman2
WOMAN: She checked my ropes every morning for thirty years. Who checks them now?

# oldman
@if !old12
@set old12
OLD MAN: Used to be a twelfth house, just there. They fell behind.
OLD MAN: Went up one night with the washing still on the line.
@else
OLD MAN: Past the west post. Four rings, still in the grass. Look at the rope ends, if you've an eye.
@end

# rings
@if !rings_seen
@set rings_seen
- An iron ring, set in the grass. Three more make a square the size of a house.
- Each ring has a hand of rope left on it. The cuts are clean.
@if in.gram
GRAM: Leave it, chick. That's not rope check.
@end
@else
- A hand of rope on an iron ring. One cut, on the slant.
@end

# killick12
@choice q_12 The rings by the west post. | Nothing.
@if q_12=0
KILLICK: Twelve houses. I sat here. I watched.
KILLICK: The cuts are from inside. A knife, out of the window. Four times.
KILLICK: They did not fall behind. They paid. Then they cut.
@wait 30
KILLICK: I keep one knot of theirs. It holds the heavy end.
@sfx rope
@knot anchor
@end

# oldman2
OLD MAN: That's how the twelfth house started. One went up, then the rest of them.

# killick
@if soup_call&!well_open
KILLICK: The ropes hum. It is a good sound.
KILLICK: Tell her I heard.
@run bailiff_arrives
@stop
@end
@if old12&rings_seen&!knot.anchor
@run killick12
@stop
@end
@if well_open
KILLICK: The well is open.
@else
KILLICK: The ropes hum. It is a good sound.
@end

# killick2
@if old12&rings_seen&!knot.anchor
@run killick12
@stop
@end
KILLICK: The lift is there. I am here.

# bailiffwait
BAILIFF: This office waits!! Observe how well!!

# s1_enter
@once s1_seen
GRAM: Founder work. Older than the village. Older than the debt.
GRAM: Stay on my line. Things live down here that never paid for their weight.

# s1_motes
@once s1_motes
@emote gram !
GRAM: Dust motes. Weigh next to nothing, so they go first. Swat them.
@tip Lighter units act sooner. The row at the top shows who acts next.
@tip Under each unit: a health bar, then its weight. Light units stand higher on the screen.
@battle c1_tut1
GRAM: See? Nothing to them.

# s1_stone
@once s1_stone
GRAM: Gate's down. Founder plates want weight on them. Any weight will do.
@note Z facing a stone: lift it. Z again: set it down. Tap an arrow to turn.

# s1_sinker
@once s1_sinker
@emote gram !
GRAM: Sinker. Twelve stone of beetle. Don't trade knocks with it.
GRAM: Take the weight off it, chick. You can carry what it can't.
@tip Heavy units hit hard and are hard to hurt. They act later.
@tip Shoulder moves 3 weight from anyone onto Tare. It is quick, so Tare acts again soon.
@tip A lighter Sinker hits softer and is easier to hurt.
@battle c1_tut2
GRAM: That's the way. Its weight's as good in your arms as on its back.

# s2_enter
@if crack1_open
@tile k .
@end
@if has_twostone
@tile w .
@end
@once s2_seen
GRAM: That plank won't take a loaded back. Empty hands, or it goes.

# crack_hint
@once crack_hint
@if in.gram
GRAM: Draft. Off that wall. Walls don't breathe, chick.
@else
- Cold air comes off the east wall.
@end

# crack1
- The stone is cracked through, top to bottom. Cold air comes out.
@choice q_crack Push. | Leave it.
@if q_crack=0
@sfx thud
@shake 8
@tile k .
@set crack1_open
@if in.gram
GRAM: Sixty years I've told people not to lean on things.
@end
@end

# side1
@once side1
@if in.gram
@emote gram !
GRAM: Lime's grown over something. And a Sinker's sat on the lime.
@end
@battle c1_side
@if in.gram
GRAM: All that for a lump. Go on. See what it was keeping.
@end

# twostone
- A shop weight, stamped 2. A bucket rope is still tied to it.
@sfx lift
@tile w .
@set has_twostone
@if dreg_ask
- Dreg's two-stone.
@else
- Somebody up top will be selling by guess.
@end

# mural1
- Figures cut in the stone, in a row, standing on a line. Each has six fingers.
- A rope goes up from every figure. The ropes meet at a ring near the roof. The ring is empty.
@if in.gram
GRAM: Founders. Don't touch. Everything they made is still on.
@end

# mural2
- The same row of figures. Here the line over their heads is cut deeper.
- The last figure has been chiselled out. Its outline is left, and inside the outline, nothing.
@if in.gram
GRAM: Somebody didn't like that one. Or liked it too well to leave.
@end

# s2_gate
@once s2_gate
GRAM: This plate wants more than a pebble. Fetch the big one.

# s2_lamp
- The lamp is warm. Everyone sits a minute.
@rest
@save
@if in.gram&!t_gram1
@choice q_sit Get up. | Sit a while.
@if q_sit=1
@set t_gram1
GRAM: Your mother had that look. Staring at a lamp like it owed her.
GRAM: Don't ask. I'll tell it wrong.
@wait 40
GRAM: She could carry anything. Then one spring she couldn't hold a cup down.
GRAM: You were three weeks. That's all of it. Up. My knees have set.
@end
@end

# lead_fight
@once lead_met
@cam lead
LEAD: Depth: 212.
GRAM: It talks.
LEAD: Depth: 212. Depth: 212.
GRAM: It's a plumb weight. Founder make. Reads depth, guards the block. It won't want us near.
@camback
@tip When an enemy winds up a move, the move lands on its next turn. Brace halves it.
@tip The Lead reels its weight back in. Shoulder some off and it hits softer for a while.
@battle c1_boss
LEAD: Depth: 0.
@spr lead lead h
GRAM: Depth nothing. Good. Stay there.
@walk gram p
@face gram reserve
GRAM: Founder mark. That's the Reserve, then. Size of a loaf.
@emote gram !
GRAM: Won't shift. Not a hair. There's a house and a half in that.
@walk tare s
@face tare reserve
@choice q_res Let me. | Stand back, Gram.
@sfx heavy
@hide reserve
@spr tare tare s
@wait 30
@face gram tare
GRAM: Well.
GRAM: Sixteen years I've buckled that belt to keep you on the floor. And you pick that up like bread.
GRAM: Don't grin. Lift's behind the pipes. It only runs loaded, and today that's you.
@set reserve_got
@walk tare u &
@walk gram u
@waitall
@map settle w
@spr tare tare s
@run noon

# noon
@face tare bailiff
BAILIFF: Noon!! Present the remittance.
@walk dreg h &
@walk baker i &
@walk woman j &
@walk gram m &
@walk tare n
@waitall
@face tare bailiff
@face gram bailiff
@sfx heavy
@spr tare tare n
@show reserve z
@wait 30
BAILIFF: One block, Founder mark. Weighed!! Entered!!
BAILIFF: It covers the INTEREST!!
GRAM: The interest.
BAILIFF: Principal outstanding: four thousand stone. This office is EXACT!! To the grain!!
BAILIFF: By the Ninth Schedule of Upwardness, this office calls weight from the nearest LISTED holder!!
@wait 30
@face bailiff tare
@wait 50
@face bailiff gram
@emote gram !
GRAM: Oh, you jumped-up little
@sfx float
@spr gram gram d
@alt gram -10
@face tare gram
@alt tare -5
@alt gram -16
KILLICK: I have the belt. I hold one.
GRAM: Then hold that one.
GRAM: Chick. Let go of my rope.
@choice q_gram Hold on. | Hold on tighter.
GRAM: Stubborn. You get that from me.
GRAM: I'm untying my end. Soup's on the hook. Don't let it catch.
@sfx rope
@leave gram
@float gram
@alt tare 0
@shake 6
@wait 50
@drop ladleobj m soft
@wait 30
@face tare ladleobj
@hide ladleobj
@keepsake ladle
BAILIFF: Called and entered!! Settle stands one holder lighter.
BAILIFF: Remit the principal by the next bell. Failing which, this office collects Item One.
BAILIFF: This office ASCENDS!!
@hide reserve
@walk bailiff u slow
@float bailiff
@set bailiff_gone
@shake 14
@map settle2 @
@wait 30
@face tare down
BAKER: The houses. Look at the houses.
DREG: Every rope's gone taut. One holder lighter, and the whole place knows it.
@walk tare w
@face tare down
@dark 4
@wait 40
@dark 8
@wait 40
@choice q_wait She'll come down. | She can't come down, can she.
KILLICK: Nobody comes down.
@wait 60
@sfx float
@show ovenfly v
@tile v ,
@cam ovenfly
@float ovenfly &
@wait 60
BAKER: The oven! That's my oven!
@camback
BAKER: Fifteen years of bread in that.
KILLICK: The village is lighter. Light things leave.
@wait 40
@dark 4
@wait 40
@dark 0
@walk tare n
@face tare killick
KILLICK: The page is in the Counting-house. The Counting-house is at the top of the Tether.
KILLICK: Every debtor may read their page. That is the rule.
@choice q_page Then I'll read it. | Will she be on it?
KILLICK: Settle is on it. All of Settle.
KILLICK: This is my plumb. Take it.
KILLICK: A plumb points at the heaviest thing there is. Here, that is me.
@keepsake plumb
KILLICK: The lift is there. I am here.
@set ch1_done
@save
`;
