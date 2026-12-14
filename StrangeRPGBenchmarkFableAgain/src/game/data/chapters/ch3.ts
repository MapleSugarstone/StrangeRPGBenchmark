import type { MapDef } from '../../world/map.ts';
import { DRIFT } from './themes.ts';

const SKY_BACK = 'sky,23,1 cloud,3,2 cloud,3,2';

export const maps: MapDef[] = [
  {
    id: 'roofrest', name: 'A roof', base: 'R', tiles: DRIFT, sky: 'drift', space: 'sky,23,1', music: 'drift', zone: 'sky', back: SKY_BACK, enter: 'roof_rest',
    rows: [
      '       TT       ',
      '       TT       ',
      '   RRRRTTRRRR   ',
      '   RRRRRRRRRR   ',
      '   RRaRRRRkRR   ',
      '   RRRRRRRRRR   ',
      '   HHWHHHHWHH   ',
    ],
    actors: [{ id: 'loft', spr: 'loft', at: 'k', v: 'h', if: 'never' }],
  },
  {
    id: 'drift', name: 'The Drift', base: '.', tiles: DRIFT, sky: 'drift', space: 'sky,23,1', music: 'drift', zone: 'sky', area: 'drift', back: SKY_BACK, rise: 5,
    enter: 'drift_enter',
    rows: [
      '                      ',
      '                 ..b  ',
      '                 ...  ',
      '                 ...  ',
      '                  .   ',
      '                 ...  ',
      '  ...........    ...  ',
      '  ....c......>>>>...  ',
      '  ...........    ...  ',
      '    t                 ',
      '    v                 ',
      '    v                 ',
      '    v                 ',
      '    v                 ',
      '    v                 ',
      ' .......              ',
      ' ..*....              ',
      ' ...a...              ',
      ' .......              ',
    ],
    triggers: { t: 'drift_fight' },
    chests: { c: 'item:bladder:2' },
    exits: { b: 'flotsam:a:up' },
  },
  {
    id: 'flotsam', name: 'Flotsam', base: ',', tiles: DRIFT, sky: 'drift', space: 'sky,23,1', music: 'drift', zone: 'sky', back: SKY_BACK, enter: 'flotsam_enter', rise: 7,
    rows: [
      '          b           ',
      '         ,,,          ',
      '   MRRRA ,,, iRRAY    ',
      '   RRRRR-,,,-RRfRR    ',
      '   RRqRR ,,, RkRRj    ',
      '     |    ,    |      ',
      ' RRuRRXl ,,, RRRRRRR  ',
      ' RCCCRRR-,,,-RRRRgRR  ',
      ' RRRRRRR ,,, RRRtttR  ',
      '     |    ,    |      ',
      '   zRRRR ,h, RRDRR    ',
      '   RRcRR-,,,-RRRRR    ',
      '   RRRRB ,,, MRRRR    ',
      '          ,           ',
      '         ,,,          ',
      '         ,a,          ',
    ],
    under: { q: 'R', u: 'R', g: 'R', t: 'R', c: 'R', k: 'R', f: 'R' },
    triggers: { t: 'grain_found' },
    chests: { c: 'item:stew:1' },
    exits: { a: 'drift:b:down', b: 'gyre:a:up' },
    actors: [
      { id: 'aunt', spr: 'folk:21', at: 'u', v: 'd', talk: 'aunt' },
      { id: 'paid1', spr: 'folk:16', at: 'q', v: 'd', talk: 'paid1' },
      { id: 'farmer', spr: 'folk:12', at: 'f', v: 'd', talk: 'farmer' },
      { id: 'cow', spr: 'cownpc', at: 'k', v: 'n', talk: 'cow', if: 'cow_home' },
      { id: 'paidkid', spr: 'kid2', at: 'h', v: 'd', talk: 'paidkid', roam: 2, ghost: true },
      { id: 'grain', spr: 'grain', at: 'g', v: 'h', talk: 'grain_talk', if: '!grain_done' },
    ],
  },
  {
    id: 'gyre', name: 'The Gyre', base: '.', tiles: DRIFT, sky: 'drift', space: 'sky,23,1', music: 'drift', zone: 'gyre', area: 'gyre', back: SKY_BACK,
    enter: 'gyre_enter', rise: 6,
    rows: [
      '         b            ',
      '        #+#           ',
      '      .......   .....',
      '      ...;...---..y..',
      '      .......   ....x',
      '       v ^            ',
      '       v ^            ',
      '       v ^            ',
      '       v ^            ',
      '  ...............     ',
      '  .8....r........<<<. ',
      '  ............q..   . ',
      '       v            . ',
      '       v            . ',
      '       v            .   .....',
      '  ...........    ....   ..e..',
      ' Nn...a......,,,,....---m....',
      '  ...........    ....   .....',
    ],
    under: { r: 'L', N: '`', q: 'P' },
    use: { r: 'gyre_lamp', q: 'snd_gyre' },
    triggers: { m: 'cow_fight' },
    chests: { x: 'gear:spoon' },
    exits: { a: 'flotsam:b:down', b: 'kitchen:a:up', N: 'cache3:a:right' },
    actors: [
      { id: 'stormkite', spr: 'kitenpc', at: 'y', talk: 'kite_fight', if: '!kite_got' },
      { id: 'cowlost', spr: 'cownpc', at: 'e', v: 's', if: 'cow_ask&!cow_won' },
    ],
  },
  {
    id: 'kitchen', light: 0.7, name: "Half of Gram's kitchen", base: ',', tiles: DRIFT, sky: 'drift', space: 'sky,23,1', music: 'quiet', zone: 'sky', back: SKY_BACK,
    enter: 'gram_found',
    rows: [
      '  HHHHHHH       ',
      '  HQ,A,,,,      ',
      '  H,,,,,,,,     ',
      '  H,,g,,p,,   e ',
      '  HXB,,,,,      ',
      '  HH,,m,,       ',
      '    ,n,         ',
      '    ,a,         ',
    ],
    exits: { a: 'gyre:b:down?!dredge_met' },
    actors: [
      { id: 'gram2', spr: 'gram2', at: 'g', v: 'd', dir: 3, if: '!in.gram2&!gram_cut' },
      { id: 'paid2', spr: 'folk:18', at: 'p', v: 'd', dir: 2, talk: 'paid2' },
      { id: 'dredge', spr: 'dredge', at: 'e', v: 's', if: 'never', ghost: true },
      { id: 'beltobj', spr: 'belt', at: 'm', if: 'never', ghost: true },
      { id: 'grain', spr: 'grain', at: 'a', v: 'h', if: 'never', ghost: true },
    ],
  },
];

export const script = `
# roof_rest
@once roof_seen
@music drift
DRAM: Above the cloud. Never been above the cloud.
DRAM: Somebody's roof. No house under it. Just a roof, tied on.
@if in.ounce
@emote ounce z
@wait 20
DRAM: Cat's shed on the blanket.
@keepsake whisker
@end
@rest
@wait 30
@drop loft k soft
@face loft tare
@face tare loft
LOFT: Morning, hons! Oh, look at you. All that weight. You poor things.
LOFT: I'm Loft. I'm Paid. Owe nothing, weigh nothing, sleep on the ceiling.
DRAM: We're looking for people. Called people. Tare's gran. My brother.
LOFT: Then you want Flotsam. Everybody washes up at Flotsam.
LOFT: You'll have to untie from the cable, mind. It's the one thing up here that stays put.
@choice q_untie Untie. | Is it safe?
@if q_untie=1
LOFT: Oh, no. But it's lovely.
@end
LOFT: Hold my kite line. Don't look for down, hon. There isn't one.
@sfx rope
@knot kite
@join loft
@map drift a up

# drift_enter
@once drift_seen
LOFT: Mind the currents. They'll carry a light thing wherever they're going.
LOFT: Carry something heavy and they can't shift you. There's ballast in that crate.
@note A current pushes Tare along unless Tare carries 2 or more. Z facing the crate: take a stone.

# drift_fight
@once drift_fight
@emote loft !
LOFT: Jelly! And a salvager behind it. Don't let it sting your weight out, hon.
@tip Above the clouds there is no floor. A unit at 0 weight floats.
@tip A floating unit cannot use heavy moves. After two of its turns it drifts out of the fight.
@tip Your party is on one line. Nobody drifts off while one of you still has weight. A Sandbag gives weight back.
@tip It works on enemies too. Gust and Knock Off take their weight. One at 0 drifts away.
@battle c3_tut
LOFT: There. You float beautifully. For beginners.

# flotsam_enter
@once flotsam_seen
LOFT: Flotsam! Forty roofs and, most days, a cow. Mind the gaps, hon.

# aunt
@if kite_got&!knot.bowline
AUNT: That's her. Look at the state of her. Who's been feeding her?
AUNT: Sit still. Bowline. So nothing pulls you lower than you mean to go.
@sfx rope
@knot bowline
@stop
@end
AUNT: Loft's brought heavy ones. Sit down before you go through something.
@if !kite_ask
AUNT: While you're heavy. My storm kite slipped her line in the Gyre. Red. Mind the teeth.
@set kite_ask
@end
@shop flotsam

# farmer
@if cow_home&!knot.cowhitch
FARMER: You sent her back. She came in over the roofs. Wiped her feet.
FARMER: I've one knot. It's for a cow. It'll do for you.
@sfx rope
@knot cowhitch
@stop
@end
@if cow_home
FARMER: She's eating the thatch. I don't mind. It isn't my thatch.
@stop
@end
@if !cow_ask
@set cow_ask
FARMER: Forty roofs and I'm the one with the cow. Was. She's out in the Gyre on a long line.
FARMER: I'd pull her in. I've nothing to pull with. Look. Hands go right up.
@else
FARMER: Long line. Tied to my chimney. Other end's a cow, if nobody's had her.
@end

# paidkid
@if !paidkid_1
@set paidkid_1
KID: Da says hold the rope when it's windy. It's always windy. My hand's gone rope-shaped.
@else
KID: Are you heavy? Can I see? Stand on my foot.
@end

# cow_fight
@if !cow_ask
@stop
@end
@once cow_won
@emote loft !
LOFT: That's a cow, hon. On a tow line. Those two have her halfway to market.
@tip The cow is nobody's enemy. Hits on her are wasted, and she kicks.
@battle c3_cow
- The cow turns round on her line and walks it back the way it came, hoof over hoof.
@walk cowlost m
@hide cowlost
LOFT: She knows the way. Cows do.
@set cow_home

# kite_fight
- A red kite, snapping at its own tail. Its line is wound round a post.
@choice q_kite Take the line. | Leave it.
@if q_kite=0
@tip Kite-rays live up here and never drift away. Rope one and hit it through the rope.
@battle c3_kite
@hide stormkite
@set kite_got
- The kite folds up small. It is still warm.
@if kite_ask
LOFT: Auntie's! She'll be unbearable. Come on.
@end
@end

# paid1
@if !paid1_1
@set paid1_1
PAID: Owed four hundred stone. Now I owe nothing. Can't keep a spoon on the table, mind.
@else
@if knot.anchor
PAID: Settle? We had the west plot. Four ropes. I cut the last from the window myself.
PAID: Is the old man still sat in his chair?
@else
PAID: I still lay a place. The plate won't stay down. I lay it anyway.
@end
@end

# paid2
PAID: Soup's good. She makes you say please. Up here. Please.

# cow
- A cow. It grazes on the roof and does not look up.

# grain_talk
GRAIN: Sack of sand, two grains. Sack of anything, two grains. That's the price.

# grain_found
@once grain_found
@face grain tare
DRAM: Grain?
GRAIN: Dram. You got tall. Two years. That's about four fingers.
@if bet_done
DRAM: I went out to nine. Your knot's still on the cleat.
GRAIN: Course it is. You tied it.
@end
DRAM: You're alive. You're here. What's in the sacks?
GRAIN: Ballast. Sand off the Paid. Collectors give two grains a sack.
DRAM: Collectors. The ones who scrape people.
GRAIN: Somebody sells to them. Two grains a sack. I eat.
GRAIN: Asked once who pays the collectors. Nobody. They pay. Up, somewhere.
COLLECTOR: Who are the heavy ones, Grain? Belt on the little one is sixteen sacks, easy.
GRAIN: Leave them. They're with me.
COLLECTOR: Sixteen sacks, Grain.
@tip Salvagers hook weight off you and sell it. Brace stops anyone moving your weight.
@battle c3_grain
GRAIN: That's my buyers gone. Twelve grains a week, that was.
DRAM: You sold your neighbors' weight.
GRAIN: They'd stopped using it.
@set grain_met

# gyre_enter
@once gyre_seen
LOFT: The Gyre. Everything the Call ever took goes round and round in here.
LOFT: Updrafts all through it. In a fight they'll have a grain off everybody, over and over.

# gyre_lamp
- A lamp from somebody's porch. Everyone rests under it.
@rest
@save
@if in.loft&in.dram&!t_loft1
@choice q_sit Get up. | Sit a while.
@if q_sit=1
@set t_loft1
LOFT: Dram, hon. What's it like? Heavy.
DRAM: It's. I don't know. It's standing up.
LOFT: Mm. I thought I'd remember.
@wait 40
LOFT: Anyway! Who wants to see a knot I can do with my feet?
@if in.ounce
@emote ounce !
- Ounce sets a dead jelly on Loft's knee. It rolls off, upward.
LOFT: Oh, bless. It keeps trying to give me things.
@end
@end
@end

# gram_found
@once gram_found
@cam gram2
GRAM: Bowl. Next. Bowl. Next. You. You've had two.
@camback
@walk tare n
@face tare gram2
@face gram2 tare
@emote gram2 !
GRAM: Chick.
GRAM: You're thin. You're tied wrong. Who tied this?
DRAM: Me. Seven out of ten.
GRAM: Five. Hold still.
@sfx rope
@choice q_home We came to take you home. | You're all right.
GRAM: Home's down. I've nothing to go down with. Not a grain.
GRAM: Kitchen came up after me. Half of it. Pot still had the soup in.
GRAM: Sit. Eat. Then I'll say a thing I should have said sixteen years back.
@wait 30
GRAM: The belt. One stone a year. I said it was to keep you safe.
GRAM: You'd no weight of your own to keep. They took it before you could walk. All of it. I stood there.
@choice q_who Who took it? | Where is it?
GRAM: Up. It all goes up. That's as much as I'll say with soup on.
@wait 20
@shake 20
@show dredge e
@cam dredge
PAID: Collectors! It's the Dredge! It's come to scrape Flotsam!
@camback
GRAM: Not my kitchen it won't. Not twice.
@join gram2
@active gram2
@set dredge_met
@tip The Dredge rakes weight off everyone and wears it. At 34 it dumps the lot on you.
@tip It skims anyone left floating. Shoulder weight back off the Dredge and Unload it where it is needed.
@tip Gram weighs nothing and owes nothing. Nobody can move her weight, and she never drifts off. She cannot hold the line down either.
@battle c3_boss
@hide dredge
@shake 10
@sfx rope
@show beltobj m
@wait 10
@alt beltobj 160 3
@hide beltobj
@set tare_wt 0
@look
@alt tare -6
GRAM: The belt!
DRAM: Got the line! Got you. You're on my line.
@alt tare 0
GRAM: Sixteen stones. Sixteen years of buckling. Gone down a hole in the sky.
GRAM: Well. Now you weigh what you weigh. Which is nothing. Same as me.
@choice q_come Come with us. | I'm going up. Come.
GRAM: Down I can't do.
GRAM: Up I can do.
LOFT: Take a length of my kite line, hon. For when you miss the wind.
@keepsake kitestring
@show grain a
@walk grain n
@face grain dram
GRAIN: Dredge is gone. Collectors with it. So's my twelve grains a week.
DRAM: Come up with us.
GRAIN: What's it pay?
@choice q_grain Tie him in. | Let him go.
@if q_grain=0
@set grain_kept
GRAIN: A rope's worth four grains. Fine. Four grains.
DRAM: That knot's a three. Give it here.
GRAIN: Leave it. It's a slip. It's meant to give.
@knot slip
@else
GRAIN: Cheaper for everybody.
@sfx buy
- Grain throws a sack back over his shoulder.
@grains 40
@walk grain a
@hide grain
DRAM: Two out of ten. As a brother.
@end
@set grain_done
@card CHAPTER 4 | The Page
@ch 4
@map househall a up
`;
