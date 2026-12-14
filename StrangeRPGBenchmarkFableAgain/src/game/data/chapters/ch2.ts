import type { MapDef } from '../../world/map.ts';
import { FRAY, KNOT } from './themes.ts';

const FRAY_BACK = 'sky,23,1 net,9,7 plank,7,9';

export const maps: MapDef[] = [
  {
    id: 'knot', sky: 'sky', name: 'Knot', base: '.', tiles: KNOT, music: 'knot', zone: 'floor', enter: 'knot_enter',
    rows: [
      '##########TT############',
      '#####.....TT.....#######',
      '####...P..TT..G..Y######',
      '####...|..TT..g....#####',
      '####.RRRR.TT..h.RRR.####',
      '####.HWHD.TT...kHDH.####',
      '###..n....TT.........###',
      '###.NN............NN.###',
      '###..z....TT.........###',
      '###.CCC...TT..r...X..###',
      '###.Qj....TT.....XX..###',
      '###O......TT.......p.###',
      '####...y..TT...d....####',
      '####.NN.............e###',
      '####...u..TT.......#####',
      '#####S.w..TT.....#######',
      '#####...s.TT....########',
      '######ttttTT...#########',
      '#######..aTT..##########',
      '##########TT############',
    ],
    under: { s: 'U', u: 'P' },
    use: { u: 'snd_knot' },
    triggers: { t: 'scale', e: 'fray_no' },
    exits: { e: 'fray1:a:up?in.dram' },
    actors: [
      { id: 'keeper', spr: 'folk:11', at: 'w', talk: 'keeper' },
      { id: 'sleeper', spr: 'folk:14', at: 'n', talk: 'sleeper' },
      { id: 'splice', spr: 'splice', at: 'j', dir: 1, talk: 'splice' },
      { id: 'rigger', spr: 'folk:5', at: 'r', talk: 'rigger' },
      { id: 'porter', spr: 'folk:9', at: 'g', talk: 'porter' },
      { id: 'dram', spr: 'dram', at: 'd', talk: 'dram_sit', if: '!in.dram&!tied' },
      { id: 'trapper', spr: 'folk:17', at: 'p', dir: 2, talk: 'trapper' },
      { id: 'netkid', spr: 'kid2', at: 'y', talk: 'netkid', roam: 2, ghost: true },
    ],
  },
  {
    id: 'fray1', name: 'The Fray', base: '.', tiles: FRAY, space: 'sky,23,1', music: 'cave', zone: 'floor', area: 'fray1',
    back: FRAY_BACK, enter: 'fray1_enter',
    rows: [
      '                    ',
      '       ##b##        ',
      '       ##=##        ',
      '     ....p....      ',
      '     ._....._.      ',
      '     .........      ',
      '         $          ',
      '         $          ',
      '   .............    ',
      '   .o.........o.    ',
      '   .............    ',
      '   ..............n  ',
      '       t            ',
      '       .            ',
      '  .........         ',
      ' Ee........%%%..9   ',
      '  .........   .c.   ',
      '      .             ',
      '    .....           ',
      '    ..a..           ',
    ],
    under: { '9': 'P', E: '`' },
    use: { '9': 'line9' },
    triggers: { t: 'fray_hounds', p: 'fray_plates' },
    chests: { c: 'item:knife:2' },
    exits: { a: 'knot:e:left', b: 'fray2:a:up', E: 'cache2:a:right' },
    actors: [{ id: 'ounce', spr: 'ounce', at: 'n', v: 'h', talk: 'ounce_net', if: '!in.ounce&!trap_done' }],
  },
  {
    id: 'fray2', name: 'The Fray, upper', base: '.', tiles: FRAY + ' ^:plate,2,6,/latch32 &:ropeh,9,20,/thin1', space: 'sky,23,1',
    music: 'cave', zone: 'floor', area: 'fray2', back: FRAY_BACK, enter: 'fray2_enter',
    rows: [
      '        #b#          ',
      '        #+#          ',
      '    .....p....       ',
      '    ...^....r.       ',
      '    ..........       ',
      '       .             ',
      '       .             ',
      ' ...............     ',
      ' .o.............&&&..',
      ' ...............   o.',
      '       .           ..',
      '       .            $',
      '   .........        $',
      '   ...c.....      m..',
      '   .........      .x.',
      '       .          ...',
      '       a             ',
    ],
    under: { r: 'L', m: 'P' },
    use: { r: 'fray_lamp', m: 'line12' },
    triggers: { p: 'fray2_plate' },
    chests: { c: 'gear:pouch', x: 'gear:oddboot' },
    exits: { a: 'fray1:b:down', b: 'hoist:a:up' },
  },
  {
    id: 'hoist', name: 'Upper hoist', base: '.', tiles: KNOT, space: 'sky,23,1', music: 'quiet', zone: 'floor', back: FRAY_BACK,
    rows: [
      '       TT        ',
      '   ....TT....    ',
      '   ....TT.G..    ',
      '   ..........    ',
      '   .....l....    ',
      '   ....p.q...    ',
      '   tttttttttt    ',
      '   ..........    ',
      '      ....       ',
      '       ..        ',
      '       a         ',
    ],
    triggers: { t: 'bailiff_fight' },
    exits: { a: 'fray2:b:down?!bailiff_met' },
    actors: [
      { id: 'bailiff', spr: 'bailiffnpc', at: 'l', v: 's', if: '!tied' },
      { id: 'cable', spr: 'cableobj', at: 'q', if: 'never', ghost: true },
    ],
  },
];

export const script = `
# knot_enter
@once knot_seen
@music knot

# scale
@once scale_done
KEEPER: Hold up, ground kid. Scale first. Knot hangs on what it weighs.
@walk tare s
@face tare down
@wait 40
KEEPER: Step on.
@wait 40
KEEPER: Huh. Step on again.
@step tare up 1
@wait 10
@walk tare s
@face tare down
@wait 40
KEEPER: Nothing. Belt and all. That scale's been right for forty years.
KEEPER: I'll write you down as a draught. Go on in. Nets are free.

# keeper
KEEPER: Forty years. Never read nothing off a person before.

# sleeper
SLEEPER: Tie in anywhere, kid. Nets are free. Stew's a grain, and nobody counts.

# rigger
@if in.dram
RIGGER: Going out with Dram? Check her knots. She's good. Check them anyway.
@else
RIGGER: Came up the cable on your own? From the ground? Sit down. Somebody get this kid a bowl.
@end

# splice
@if nine_seen&!bet_done
@run splice_nine
@stop
@end
SPLICE: Splice Locker. Line, hooks, lead hems. I take grains. I don't take promises.
@shop knot

# splice_nine
DRAM: Went out to nine.
SPLICE: Did you.
DRAM: Knot's on the cleat. It held.
SPLICE: I know it held. I looked the same night.
@wait 40
DRAM: You pulled my tag.
SPLICE: You'd have gone up the outside after him. No line. I've lost riggers for less.
SPLICE: So it was the knot. And you sat down. And you're here.
@wait 40
DRAM: Six out of ten. As a reason.
SPLICE: The forty's yours. I had it on nobody ever looking.
@grains 40
@set bet_done
DRAM: Give me your line. This is what I tied on nine. Sheepshank. It carries.
@sfx rope
@knot sheep

# knot_notice
- NOTICE. FOURTH SCHEDULE. HOIST SHUT TO PERSONS OUT OF SETTLE. The ink is new.
- Under it, older paper. FOUND: A BOOT. WANTED: ONE SNOW CAT, DRY. LOST: A BROTHER, ANSWERS TO GRAIN.
- LOCKER BET, FORTY GRAINS: NOBODY WALKS OUT TO NINE.
@set bet_ask
@if in.dram
DRAM: The brother one's mine. Two years up. Paper's a four. Still holding.
@end

# knot_scale
- The keeper's scale. The pan Tare stood on has not gone down. It has not come back up.

# netkid
@if !netkid_1
@set netkid_1
KID: I'm on a long line today. Twelve steps. Count them.
@else
KID: Eleven. Ma took a step off. For lip.
@end

# trapper
@if trap_done
TRAPPER: Nets are out. Don't touch them.
@stop
@end
@if !trap_seen
TRAPPER: Nets out east. Eleven. Touch one and I'll know. They're tied to my bed.
@stop
@end
@if ounce_kept
TRAPPER: One net's cut. Clean, on the slant. That's a rigger's knife.
TRAPPER: That cat was forty grains, dry. Forty.
@choice q_trap Pay him forty. | Walk on.
@if q_trap=0
@if grains>=40
@grains -40 quiet
@sfx buy
TRAPPER: Huh. Paid. Nobody pays.
TRAPPER: Give us your line. My hitch. Sets itself.
@sfx rope
@knot trapper
@set trap_done
@else
TRAPPER: That's not forty. Come back when it is.
@end
@else
TRAPPER: Rigger's knife. I'll know the knife.
@end
@else
TRAPPER: You walked past a full net and left it full. Up here that's manners.
TRAPPER: Give us your line. My hitch. Sets itself.
@sfx rope
@knot trapper
@set trap_done
@end

# line9
@if bet_done
- Line nine. The knot is still on the cleat.
@stop
@end
- A cleat. A brass 9. A knot on it, pulled down hard. Past the knot the rope is gone.
@if in.dram
DRAM: That's mine. That's my knot.
DRAM: It held. Look at it. Rope went, a hand past. Knot's a nine.
@wait 40
DRAM: Splice said the knot let go. Two years she's said it.
@set nine_seen
@else
- The rope end is frayed to hair.
@end

# line12
- A cleat. A brass 12. The knot on it is tied left-handed.
@if in.dram
DRAM: Marl's. Left-handed. Went out to mend twelve the day the cable frayed.
DRAM: Boot's his. Other one's on him.
@end

# dram_sit
@if hoist_closed
DRAM: Gap's on the east side. Ready when you are.
@else
DRAM: Not on the lines today. Or tomorrow. Ask Splice why. Actually, don't.
@end

# porter
@if hoist_closed
PORTER: Still shut. Sorry.
@stop
@end
PORTER: Hoist to the House. One grain a head. Where are you up from?
@choice q_from Settle. | The ground.
PORTER: Settle. Ah.
PORTER: Notice came down ahead of you. Bailiff's own hand. Hoist is shut to anybody out of Settle.
PORTER: Sorry, kid. Not my rope.
@set hoist_closed
@walk dram k
@face dram tare
@face tare dram
DRAM: Heard that. Hoist isn't the only way up.
DRAM: There's the outside. The Fray. Cable's coming apart out there, so nobody rigs it.
DRAM: Could rig it. Need somebody to carry a rope end over first. Somebody light.
DRAM: Scale says you're nothing at all. So.
@choice q_dram Why aren't you on the lines? | Show me.
@if q_dram=0
DRAM: Knot of mine let go. Nobody fell. Splice pulled me off the lines anyway.
DRAM: Still got the tag. Still a rigger. Technically.
@end
DRAM: Your belt's on a bowline. Four out of ten. Hold still.
@sfx rope
@wait 20
DRAM: Seven. Come on. Gap's on the east side.
@join dram

# fray_no
- A line runs out over the gap. No way to cross it alone.
@step tare left 1

# fray1_enter
@once fray1_seen
DRAM: This is it. Whole cable used to be one piece. Now it's strands.
DRAM: Thin lines take you and nothing extra. Empty hands on those.

# fray_hounds
@once fray_hounds
@emote dram !
DRAM: Lien-hounds. Folded out of old notices. Bailiff's. They come leashed in pairs.
DRAM: See the leash? Hit one, the other feels half. Works the same with my rope.
@tip Roped units share hurt: a hit on one end hurts the other end for half.
@tip Dram's Lash ropes any two units together. Rope two enemies, then hit either one.
@tip Cut takes a rope off. Enemies on it are hurt by the snap.
@battle c2_tut
DRAM: Their leash was a two out of ten.

# fray_plates
@once fray_plates
DRAM: Founder gate. Two plates. Wants a weight on each.
DRAM: Saw stones down where the hounds were. Thin line takes one at a time.

# ounce_net
@if !in.dram
- A small white cat hangs in a net. It looks at Tare.
@stop
@end
@set trap_seen
DRAM: Snow cat. In somebody's net trap. They sell the fur up top.
@emote ounce !
DRAM: Weighs about an ounce. Look at it. Furious.
@choice q_ounce Cut it loose. | Leave it.
@if q_ounce=0
@sfx rope
@emote ounce ?
@wait 30
DRAM: It's following us. Don't feed it. You fed it.
@join ounce
@set ounce_kept
DRAM: It's been at your line. With its feet. That's a knot, near enough. A three.
@knot catspaw
@else
DRAM: Not ours. Fair.
@end

# fray2_enter
@once fray2_seen
DRAM: Hoist station's above us. Hear that winch? Lot of winch for an empty cage.

# fray2_plate
@once fray2_plate
DRAM: This plate's a heavy one. Three, I'd say. Only has to feel it once.
DRAM: You count for one with the belt on. So carry two.

# fray_lamp
- A rigger's lamp, still lit. Everyone ties in and rests.
@rest
@save
@if in.dram&!t_dram1
@choice q_sit Get up. | Sit a while.
@if q_sit=1
@set t_dram1
DRAM: Hold your hand out. Flat.
@wait 40
DRAM: Nothing. It doesn't pull. Everybody on a line pulls a bit. You get so you know who's on.
DRAM: I keep checking my knot's still on you.
@if in.ounce
@emote ounce z
@wait 30
DRAM: Cat's gone to sleep on your foot. So that's decided.
@end
@end
@end

# bailiff_fight
@once bailiff_met
@face bailiff tare
BAILIFF: The item travels upward of its own accord!! Most convenient!!
BAILIFF: This office had a cage, a winch, and four men detailed to fetch it.
BAILIFF: This office COLLECTS!! This office does not KEEP!!
DRAM: That's him? He's wider than the notice.
BAILIFF: By the Twelfth Schedule of Interception, the item will board the cage!!
@choice q_bail No. | What am I security for?
BAILIFF: This office does not answer items!! This office DESCENDS upon them!!
@tip The cage is roped to the Bailiff. A hit on the cage hurts him for half.
@tip He takes weight from you and wears it. A heavier Bailiff hits harder. Take it back.
@tip He ropes himself to Tare. While that rope is on, your hits on him hurt Tare for half. Cut it.
@tip A boss may stop the fight once to offer terms. Each answer changes the fight, and the screen says how.
@battle c2_boss
@walk tare p &
@walk dram q
@waitall
@face tare bailiff
@face dram bailiff
BAILIFF: This office is... suspended!!
BAILIFF: One line holds this office. The item is requested to observe the line!!
@choice q_belay Belay him down. | Cut his line.
@if q_belay=0
@set belayed
DRAM: You're lowering him. He came to put you in a cage.
@sfx rope
@spr bailiff bailiffnpc n
@alt bailiff 150 1
@hide bailiff
BAILIFF: This office notes the courtesy!! It will not be entered!!
DRAM: His line's still round your belt. Round turn. Five. Leave it, it's holding.
@knot roundturn
@else
BAILIFF: The item would not DARE
@sfx rope
@alt bailiff 160 4
@hide bailiff
@shake 6
DRAM: Clean cut. Nine out of ten.
DRAM: You've kept the end. Riggers don't keep those. Four.
@knot bitter
@end
@wait 30
DRAM: His four men are in the hoist. Coming up the main cable now.
@wait 30
DRAM: It's my town's cable.
DRAM: Hold my belt.
@sfx rope
@wait 20
@shake 20
@show cable q
@alt cable -150 150
@alt cable 150 5
@hide cable
@wait 30
DRAM: That's Knot's hoist gone. Splice will have my tag for it.
@uncharm dram tag
@sfx put
DRAM: There. Saved her the walk.
DRAM: Can't go home after that. So. Up.
@choice q_tie Tie her line to my belt.
@sfx rope
@wait 30
DRAM: Other way round, usually. Light one ties to the heavy one.
DRAM: Seven out of ten. You've been tied before.
@set tied
@keepsake ropeend
@wait 20
@card CHAPTER 3 | The Drift
@ch 3
@map roofrest a up
`;
