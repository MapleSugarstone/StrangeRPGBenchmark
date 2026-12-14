import type { MapDef } from '../../world/map.ts';
import { LENDER } from './themes.ts';

const LENDER_BACK = 'vault,2,8 metal,3,21 metal,3,21';

export const maps: MapDef[] = [
  {
    id: 'skin', light: 0.6, sky: 'deep', name: "The Lender's skin", base: '.', tiles: LENDER, music: 'lender', zone: 'pull', back: LENDER_BACK, enter: 'skin_enter', allDown: 'cal_done',
    rows: [
      '########b###########',
      '#G8GGGG...GGGGGG@GG#',
      '#GG.S.......S..GGGG#',
      '#G....1......2...GG#',
      '#G.S.....x.....S.GG#',
      '#G.........3....oGG#',
      '#GG.S....p..S..GGGG#',
      '#GGGGGGtttttGGGGGGG#',
      '#GGGGGGG.a.GGGGGGGG#',
      '####################',
    ],
    under: { x: 'S' },
    use: { x: 'skin_stone' },
    triggers: { t: 'poise_meet' },
    exits: { b: 'works1:a:up?in.poise' },
    actors: [{ id: 'poise', spr: 'poise', at: 'p', v: 's', talk: 'poise_meet', if: '!in.poise' }],
  },
  {
    id: 'works1', light: 0.38, name: 'The works', base: '.', tiles: LENDER, music: 'lender', zone: 'pull', area: 'works1', back: LENDER_BACK, enter: 'works_enter',
    rows: [
      '####################',
      '#b<<<<<<<<<<<<<<<..#',
      '####V########V###%##',
      '#..................#',
      '#tttttttttttttttttt#',
      '#..................#',
      '####C###v###C#######',
      '########v###########',
      '########v###########',
      '#..................#',
      '#..8.....a.....c..eE',
      '#....u.............#',
      '#########x##########',
    ],
    triggers: { t: 'works_fight' },
    chests: { c: 'item:tonic:1' },
    under: { E: '`', u: 'V' },
    use: { u: 'snd_works' },
    exits: { x: 'skin:b:down', b: 'works2:a:up', E: 'cache5:a:right' },
  },
  {
    id: 'works2', light: 0.36, name: 'The works, inner', base: '.', tiles: LENDER, music: 'lender', zone: 'pull', area: 'works2', back: LENDER_BACK,
    enter: 'works2_enter',
    rows: [
      '#########b############M###',
      '#........+.........##....#',
      '#..................kt....#',
      '#...;........r.....##.z.h#',
      '#..................#######',
      '#.##################',
      '#...################',
      '#..>>>>>>>>>>>>.*..#',
      '#...################',
      '#.##################',
      '#..................#',
      '#...y....a.....c...#',
      '#########x##########',
    ],
    under: { r: 'L', y: 'Y', k: 'Q', z: 'S' },
    use: { r: 'works_lamp', y: 'dispenser', k: 'crack5', z: 'itemzero' },
    triggers: { t: 'side5' },
    chests: { c: 'grains:160', h: 'gear:hollow' },
    exits: { x: 'works1:b:down', b: 'vault:a:up' },
  },
  {
    id: 'vault', light: 0.4, name: 'The vault', base: '.', tiles: LENDER, music: 'quiet', zone: 'pull', back: LENDER_BACK,
    rows: [
      '#######b########',
      '#KKKKKK.KKKKKKK#',
      '#..............#',
      '#KKKKK.w.KKKKKK#',
      '#......n.......#',
      '#KKKKKK..KKKKlK#',
      '#....d...s.....#',
      '#......a.......#',
      '#######x########',
    ],
    under: { l: 'K' },
    use: { l: 'loftstone' },
    triggers: { b: 'vault_no' },
    exits: { x: 'works2:b:down', b: 'core:a:up?own_weight' },
    actors: [{ id: 'weightobj', spr: 'weightobj', at: 'w', v: 'n', talk: 'vault_stone', if: '!own_weight' }],
  },
  {
    id: 'core', light: 0.24, sky: 'deep', name: 'The core', base: '.', tiles: LENDER, music: 'quiet', zone: 'pull', back: LENDER_BACK,
    rows: [
      '################',
      '#..............#',
      '#...I......I...#',
      '#..............#',
      '#......B.u.....#',
      '#......n.......#',
      '#tttttttttttttt#',
      '#....d...s.....#',
      '#..............#',
      '#......a.......#',
      '#######x########',
    ],
    triggers: { t: 'core_scene' },
    exits: { x: 'vault:b:down?!core_seen' },
    actors: [{ id: 'auditor', spr: 'auditornpc', at: 'u', v: 's', if: 'never' }],
  },
];

export const script = `
# skin_enter
@once skin_seen
@music lender
SCRUPLE: The Principal line. Nobody crosses it. Nobody below the Auditor.
DRAM: It's a garden.

# skin_stone
- A stone with a plate on it: FIELD ALLOCATION. The statues all face it.

# cal_done
POISE: Reading: reference 1. Reference 2. Reference 3. On their marks.
POISE: Reading: this unit is correct. First confirmation in 61 years.
@wait 30
POISE: Offer: one knot. It stops a thing before it starts.
@sfx rope
@knot stopper

# crack5
- A seam in the wall, a hand wide. The plate over it has been prised off.
@choice q_crack Push. | Leave it.
@if q_crack=0
@sfx thud
@shake 6
@tile k .
@set crack5_open
@end

# side5
@once side5
POISE: Reading: 2 counterpoises, on duty. Nobody told them to stop.
@battle c5_side

# mural3
- The row of figures again, cut in metal. The line over their heads has been filled with lead.
- Past the end of the row, one more figure, cut hollow. A door is drawn in its chest.

# itemzero
- A Founder, cast hollow, six fingers to a hand. There is a door in the chest. It is open.
- The inside is the size of a child. A plate: ITEM NOUGHT. HELD THE PRINCIPAL 400 YEARS. WORN THROUGH.
@if !zero_seen
@set zero_seen
POISE: Reading: container, Founder make. Reading: cracked. No longer holds.
SCRUPLE: Nought. Then One. They number them. They start at nought.
@end

# loftstone
@if shelf_done
- The shelf is empty. The tag is still tied to it.
@stop
@end
- Tag: Loft, Flotsam. Paid in full. Seven stone, one grain.
@set shelf_ask
@if in.loft
LOFT: Oh. That's me. That's all of me, isn't it. Look how small.
LOFT: Put it back, hon. I'd only have to carry it.
@end
@choice q_shelf Take it down. | Leave it shelved.
@if q_shelf=0
@sfx heavy
@set shelf_done
- Tare takes the stone. It goes in the pack with the bread.
@if in.loft
LOFT: Stubborn little thing. Mind you don't drop me.
@end
@end

# poise_meet
@once poise_met
@face poise tare
POISE: Reading: visitors. First in 61 years.
@if in.ounce
@if in.gram2
POISE: Reading: 3 people, 1 animal, 1 paid, 1 container.
@else
POISE: Reading: 3 people, 1 animal, 1 container.
@end
@else
@if in.gram2
POISE: Reading: 3 people, 1 paid, 1 container.
@else
POISE: Reading: 3 people, 1 container.
@end
@end
DRAM: Container?
POISE: Reading: this unit is a balance, Founder make. In service 1,104 years.
POISE: Offer: calibration. Duration: 1 breath each.
@rest
POISE: Reading: the container is empty. Reading: correct. A container is weighed empty.
@choice q_poise What am I a container of? | Come with us.
@if q_poise=0
POISE: Reading: nothing, at present. Upper mark: not found.
@end
POISE: Count: 1,104 years standing. Reading: enough. This unit will walk.
@join poise
@note Poise joined. X opens the menu. Party picks who walks with Tare.
POISE: Request: 3 reference weights are off their marks in this garden. Duration: 61 years.
POISE: Reading: it bothers this unit.
@set cal_ask

# works_enter
@once works_seen
POISE: Reading: pull, 4 parts in 5 toward the core. Everything here circles the heaviest thing.
@note A current carries Tare along unless Tare carries 2 or more.

# works_fight
@once works_fight
@emote poise !
POISE: Reading: 1 governor, 1 moonlet. The governor is gaining weight on purpose.
@tip Inside the Lender, a hit aimed at one side lands on that side's heaviest unit.
@tip A Governor makes itself heavy to take your hits. Make another enemy heavier, or lighten it.
@tip Enemy hits land on your heaviest member. You choose who that is.
@battle c5_tut
POISE: Reading: correct procedure.

# works2_enter
@if crack5_open
@tile k .
@end
@once works2_seen
SCRUPLE: The dispenser is still stocked. It's stocked with something.

# dispenser
DISPENSER: INSERT GRAINS. FOUNDER ISSUE. NO RETURNS.
@shop lender

# works_lamp
- A work lamp, lit for nobody. Everyone rests.
@rest
@save
@if !t_poise1
@choice q_sit Get up. | Sit a while.
@if q_sit=1
@set t_poise1
POISE: Reading: this lamp, 2 stone. Reading: this silence, 0.
POISE: Query: is 0 correct for a silence. This unit has no reference.
DRAM: Put it down as a four. Silences are fours.
POISE: Noted. Reading: 4.
@if in.loft
@wait 40
LOFT: It's pulling at me, hons. In here. Nothing's pulled at me in years.
LOFT: Somebody keep hold of my string. I'm not being funny.
@end
@end
@end

# vault_no
@if !own_weight
- The hatch weighs whoever stands at it. It does not open for nothing.
@step tare down 1
@end

# vault_stone
@walk tare n
@face tare weightobj
@walk dram d &
@walk scruple s
@waitall
SCRUPLE: Tags. One bell. One harvest. One roof beam, oak.
SCRUPLE: One child.
POISE: Reading: 8 stone, 2 grains. Tag: Item One. Deposit.
@choice q_stone Take it.
@sfx heavy
@hide weightobj
@set tare_wt 8
@set own_weight
@look
@shake 4
@wait 40
POISE: Reading: container, 8 stone, 2 grains. Correction: person.
@if in.gram2
GRAM: Eight stone two. That's what you'd have been all along. Skinny.
@end
DRAM: You're standing different.
POISE: Reading: 1 shadow. New.
DRAM: Tie something. Go on. Anything.
@sfx rope
@wait 20
DRAM: Short splice. Six. First one's always a six.
@knot splice
@note Tare learns Own Weight.

# core_scene
@once core_seen
@walk tare n
@face tare up
POISE: Reading: Principal. Mass remaining: 3 parts in 1,000.
POISE: Reading: plumb, off true. One part in forty. Cause: not listed.
SCRUPLE: That's it? Everything's borrowed from that? It's a bead. It's a small bead.
@wait 20
@drop auditor u
@face auditor tare
@face tare auditor
AUDITOR: Entry: visitors, unannounced. One balance. One item.
AUDITOR: Item: One. Status: collateral, Settle, in default. Deposit: withdrawn without warrant.
AUDITOR: Entry: the item is to be set at the core. Carried forward.
@choice q_aud Why me? | What happens at the core?
AUDITOR: Entry: an empty item holds what is put in it. The Principal needs holding.
AUDITOR: Item: the Lender. A holder. Listed.
@tip The Auditor is the heaviest thing here, so nothing aimed lands on his paperweights. Rope them to him.
@tip He can hold 86. Give him more and the load comes down on him: he loses a turn and is exposed for three.
@tip He calls 2 weight from each of you, again and again. That fills him too.
@tip Scruple's Stay stops a wind-up. A boss stopped once is ready for the next try: its next wind-up cannot be stopped.
@battle c5_boss
@spr auditor auditornpc n
AUDITOR: Balance: general lightness within the year. All holders. Unless an empty item is set at the core.
AUDITOR: Entry: stated for the record. No reply is required.
@shake 30
POISE: Reading: governor, failed. Reading: Tether, parting.
SCRUPLE: The whole House hangs on that. The whole House is going to fall. It's already falling.
@choice q_plumb Sound the core with Killick's plumb.
@sfx light
@losekeep plumb
@wait 120
POISE: Count: still falling. Reading: no bottom found.
DRAM: It never landed.
AUDITOR: Carried forward: the item holds weight now. A full item holds nothing else.
@choice q_jump Then I'll carry it home.
POISE: Reading: 1 weight, number 1, first made. Offer: take it. This unit has others.
@keepsake weightone
DRAM: Home's down. We're up. There's no hoist.
DRAM: So. Rope everybody to everybody. Ten out of ten or nothing.
@sfx rope
@wait 30
@card CHAPTER 6 | The Fall
@ch 6
@map fall1 a down
`;
