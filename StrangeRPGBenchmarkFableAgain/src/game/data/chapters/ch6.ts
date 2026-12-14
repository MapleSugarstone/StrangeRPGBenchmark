import type { MapDef } from '../../world/map.ts';
import { FALL, SETTLE } from './themes.ts';
import { lift, settle2Rows, settleUnder } from './ch1.ts';

const FALL_BACK = 'streak,2,1 cloud,3,2 cloud,3,2';

/** Settle after the Tether parts: every house hangs two tiles up, the rock rim is gone, and one rope runs down from the well. */
const settle3Rows = lift(lift(lift(settle2Rows, 3, 7, 3, 4), 3, 7, 12, 13), 16, 20, 11, 12).map((r, y) => {
  let s = r.replace(/[#E]/g, ' ');
  if (y >= 11) s = s.slice(0, 13) + 'I' + s.slice(14);
  return s;
});

const KITES = [[2, 0], [20, 1], [0, 6], [23, 9], [1, 15], [22, 17], [6, 19], [17, 19], [15, 0]];
const raftRows = settle3Rows.map((r, y) => {
  let s = r.replace(/I/g, y >= 18 ? ' ' : '.');
  for (const [kx, ky] of KITES) if (ky === y && s[kx] === ' ') s = s.slice(0, kx) + 'K' + s.slice(kx + 1);
  return s;
});

export const maps: MapDef[] = [
  {
    id: 'fall1', name: 'The fall', base: '.', tiles: FALL, space: 'streak,2,1', music: 'fall', zone: 'fall', area: 'fall1', back: FALL_BACK, rise: 16,
    enter: 'fall_enter',
    rows: [
      '         a          ',
      '       .....        ',
      '       ..,..        ',
      '         .          ',
      '    ...........     ',
      '    ..KZ....X.i     ',
      '    ttttttttttt     ',
      '    ...........     ',
      '         ,          ',
      '         ,          ',
      '  ...............   ',
      '  ..B....h.....c.   ',
      '  uuuuuuuuuuuuuuu   ',
      '  ...............   ',
      '         ,          ',
      '         b          ',
    ],
    triggers: { t: 'fall_fight', u: 'bailiff_rises' },
    chests: { c: 'gear:hailpick' },
    exits: { b: 'fall2:a:down' },
    actors: [{ id: 'bailiff', spr: 'bailiffnpc', at: 'h', v: 'd', if: 'never', ghost: true }],
  },
  {
    id: 'fall2', name: 'The fall, lower', base: '.', tiles: FALL, space: 'streak,2,1', music: 'fall', zone: 'fall', area: 'fall2', back: FALL_BACK, rise: 16,
    enter: 'fall2_enter',
    rows: [
      '         a          ',
      '       .....        ',
      '  NN...........NN   ',
      '  NN.....r.....NN   ',
      '     ...........    ',
      '         ,          ',
      '  ...............   ',
      '  .X.y........c..   ',
      '  ...............   ',
      '    vvvvvvvvvvv     ',
      '    ...........     ',
      '    ...........     ',
      '         ,          ',
      '         b          ',
    ],
    under: { r: 'L' },
    use: { r: 'fall_lamp' },
    chests: { c: 'gear:clapper' },
    exits: { b: 'settle3:f:down' },
  },
  {
    id: 'settle3', name: 'Settle', base: '.', tiles: SETTLE + ' I:rope,9,20,s', space: 'sky,23,1', music: 'quiet', zone: 'fall', back: FALL_BACK, rise: 12,
    enter: 'settle_return',
    rows: settle3Rows,
    under: { ...settleUnder, g: 'D' },
    actors: [
      { id: 'killick', spr: 'killick', at: 'w', v: 's', talk: 'killick3' },
      { id: 'dreg', spr: 'dreg', at: 'd', talk: 'dreg3' },
      { id: 'baker', spr: 'baker', at: 'b', dir: 3, talk: 'baker3' },
      { id: 'kid', spr: 'kid', at: 'q', talk: 'kid3' },
      { id: 'woman', spr: 'folk:3', at: 'a', dir: 2, talk: 'woman3' },
      { id: 'hook', spr: 'hookprop', at: 'u', v: 's', if: 'never', ghost: true },
    ],
  },
  {
    id: 'raft', name: 'Settle', base: '.', tiles: SETTLE + ' K:kite,6,1,s', space: 'sky,23,1', music: 'settle', zone: 'sky', rise: 6,
    rows: raftRows,
    under: { ...settleUnder, g: 'D' },
    actors: [
      { id: 'killick', spr: 'killick', at: 'w', v: 'd' },
      { id: 'dreg', spr: 'dreg', at: 'd', v: 'd' },
      { id: 'baker', spr: 'baker', at: 'b', dir: 3, v: 'd' },
      { id: 'kid', spr: 'kid', at: 'q', v: 'd' },
      { id: 'woman', spr: 'folk:3', at: 'a', dir: 2, v: 'd' },
    ],
  },
];

export const script = `
# fall_enter
@once fall_seen
@music fall
DRAM: Rope's holding. Everybody's on. Ten out of ten.
SCRUPLE: We're falling. We're falling quite slowly. We're falling at the usual speed.
POISE: Reading: descent. Reading: the Counting-house, 400 pieces, same speed as this party.
DRAM: Half of it's peeling off. Going round the back of the Lender.
LOFT: Don't fight it, hons. It's only down.

# fall_fight
@once fall_fight
@emote poise !
POISE: Reading: hailstone, notice-flock. Reading: landing in 9 breaths.
@tip The fall comes in layers. At each landing every unit is hurt by its own weight.
@tip Before a landing, hand your weight to the enemy. Unload, Hand Off, and Tip the Scale do it.
@tip The row at the top shows when the next landing comes. Brace halves it.
@battle c6_tut
POISE: Reading: correct. The heavy land hardest.

# bailiff_rises
@once bailiff_rises
@show bailiff h
@alt bailiff 150 150
@alt bailiff 0 2
@face bailiff tare
@if belayed
BAILIFF: This office is ASCENDING!! Without warrant!! Without a Schedule!!
BAILIFF: The item!! The item that observed the line!!
@choice q_hw Throw him a rope. | Let him rise.
@if q_hw=0
@sfx rope
@wait 20
BAILIFF: This office is attached. This office is presently unattached to any other office!!
BAILIFF: Hundredweight. That is the name. It has not been used in some years.
@spr bailiff bailiffnpc n
@hide bailiff
@join hundredweight
@set hw_kept
@keepsake badge
@else
BAILIFF: This office will be entered as LOST!!
@float bailiff
@end
@else
BAILIFF: The item!! This office recalls a certain LINE!!
@float bailiff
@end

# fall2_enter
@once fall2_seen
LOFT: That's Flotsam going past. Going up. Everything's going up now, hon.
@if knot.bowline
LOFT: There's Auntie! She's got the storm kite up. Look at it pull.
@end
@if knot.cowhitch
LOFT: And the cow. On a roof. Chewing.
@end
@if grain_kept
DRAM: Grain's on that roof. He's got a rope out. Four out of ten throw.
@sfx rope
DRAM: He's on. Got him.
@end
SCRUPLE: Knot's below us. Knot's level with us. Knot's above us.

# fall_lamp
- A lamp from the House, falling beside the party. Everyone rests around it.
@rest
@save
@if !t_fall1
@choice q_sit Get up. | Sit a while.
@if q_sit=1
@set t_fall1
SCRUPLE: We could count how far. We can't. There's nothing to count against.
POISE: Reading: this unit has no mark for down. It is making one.
@if in.hundredweight
HUNDREDWEIGHT: This office... I. I is very short!! This office distrusts it!!
@end
@if in.loft
LOFT: First time down in eleven years. I forgot it has a feel.
@end
@if in.gram2
GRAM: Eat something. All of you. Nobody lands well on empty.
@end
DRAM: Rope's a ten. I checked. I'm checking again.
@end
@end

# loft_end
@if shelf_done&in.loft
LOFT: Go on, then. Give it here.
@sfx heavy
@wait 30
LOFT: Oh. Oh, that's heavy. That's lovely.
@end

# killick3
KILLICK: The rope is in my hands.

# dreg3
DREG: Shop's shut. Everything in it's on the ceiling.

# baker3
BAKER: He stood up. Forty years I never saw the man's knees.

# kid3
KID: Ma says hold the post. I'm holding the post.

# woman3
WOMAN: One rope. Whole village on one rope.

# settle_return
@once settle_return
@music quiet
@cam killick
@wait 50
DRAM: That's it? That's Settle? It's in the air.
DRAM: One rope. One man on the end of it.
@camback
@walk tare m
@face tare killick
@face killick tare
@if in.gram2
GRAM: You're standing. Sixty years I've known you. Not once.
@end
KILLICK: Tare.
KILLICK: I signed.
KILLICK: It was a light year. The village stood a hand off the ground.
KILLICK: They asked for security. I had one thing nobody had weighed yet.
KILLICK: I signed, and Gram held the pen, and I sat down. I did not stand again until this morning.
@choice q_kill Why stand now? | Sixteen years.
KILLICK: The rope is in my hands. A seat cannot hold a rope.
@shake 20
@drop hook u
@cam hook
@wait 30
KILLICK: It is here for the item.
@camback
KILLICK: I hold one. Today I hold you.
@join killick
@tip The Call hauls weight up to itself, and each landing hurts it by its own weight. Feed it.
@tip It will take all of Tare's weight. A weightless Tare stays while the rope to the party holds.
@battle c6_boss
@hide hook
@leave killick
@show killick w
@face killick tare
KILLICK: It is gone. The debt is not.
KILLICK: The Lender is failing. An empty holder at the core holds it up. That is what they came for.
KILLICK: It is your weight. It is your page.
@set ropes 0
@if ounce_kept
@add ropes
@end
@if belayed
@add ropes
@end
@if grain_kept
@add ropes
@end
@if gram_kept
@add ropes
@end
@if ropes>=3
@choice q_end Pay it. | Refuse it. | Share it.
@else
@choice q_end Pay it. | Refuse it.
@end
@if q_end=0
@run end_pay
@end
@if q_end=1
@run end_refuse
@end
@if q_end=2
@run end_share
@end

# end_pay
@choice q_pay Take my weight. Hold it for Settle.
@run loft_end
@sfx heavy
@set tare_wt 0
@look
KILLICK: Eight stone, two grains. I hold it.
@walk tare u
@face tare down
@if in.gram2
GRAM: Chick.
GRAM: Soup will be on. Whenever. It'll be on.
@end
@float tare
@dark 8
@wait 60
@map settle f
@spr tare tare d
@hide tare
@dark 0
@cam killick
@wait 40
@if gram_kept
GRAM: Up. Rope check.
DRAM: Ropes are slack. Every one. Nothing's pulling.
GRAM: Count the posts anyway.
@else
DRAM: Rope check. Somebody has to say it.
KILLICK: The ropes are slack. It is a quiet sound.
@end
DRAM: Look up. It's two colors now. Dark, and that pale blue.
@ending pay

# end_refuse
@choice q_ref Let go of the rope.
@run loft_end
KILLICK: I let go.
@sfx rope
@shake 24
@dark 8
@wait 40
@map raft f
@dark 0
@wait 30
LOFT: Oh, hons. Welcome up.
KILLICK: The ropes hum. It is a new sound.
@if knot.anchor
KILLICK: Twelve houses went this way once. I watched them. Now I go.
@end
@if in.gram2
GRAM: Up. Rope check. Kites first. Then ropes.
@else
DRAM: Rope check. Kites first. Then ropes.
@end
@ending refuse

# end_share
@choice q_share Everybody take a little.
@run loft_end
@sfx light
@set tare_wt 1
@look
POISE: Reading: 8 stone, 2 grains, across 31 holders. Result: small. Result: equal.
KILLICK: I weigh what the baker weighs. It is new.
@dark 8
@wait 40
@map settle2 f
@dark 0
@wait 30
@if in.gram2
GRAM: Up. Rope check.
@end
DRAM: Everybody on one line. Whole village. Going to need more rope.
@if in.hundredweight
HUNDREDWEIGHT: This office weighs four grains. This office finds it does not mind.
@end
@ending share
`;
