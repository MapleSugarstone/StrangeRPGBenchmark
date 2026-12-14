import type { MapDef } from '../../world/map.ts';
import { HEAP, SETTLE } from './themes.ts';
import { settleRows, settleUnder } from './ch1.ts';

const put = (r: string, x: number, s: string): string => r.slice(0, x) + s + r.slice(x + s.length);

/** Settle with the twelfth house back on its four rings. */
const settle4Rows = settleRows
  .map((r, y) => (y === 10 ? put(r, 3, 'RRRRR') : y === 11 ? put(r, 3, 'HWHDH') : y === 9 ? put(r, 3, 'x') : y === 8 ? put(r, 5, 'e') : r))
  .map((r, y) => r.split('T').join(y < 2 ? ' ' : '.'));

// Volume two, chapter 9: the Estate. The book under the well, the loan it records, and the one heir.

const FOUND_BACK = 'vault,9,8 rock,24,3 floor,24,3';

export const maps: MapDef[] = [
  {
    id: 'founding', light: 0.4, name: 'The Founding', base: '.', tiles: HEAP, music: 'estate', zone: 'par', area: 'founding', back: FOUND_BACK, enter: 'founding_enter',
    rows: [
      '#########a##########',
      '#######.....########',
      '######..s....#######',
      '#####.........######',
      '####ttttttttttt#####',
      '###......,......####',
      '###..M.......K..####',
      '####...........#####',
      '#####....r....######',
      '######.......###..c#',
      '#####.........uu...#',
      '####...........###.#',
      '####..,........#####',
      '#####.........######',
      '######...N...#######',
      '#######.....########',
      '#########b##########',
      '####################',
    ],
    under: { r: 'L', s: 'P' },
    use: { r: 'found_lamp', s: 'snd_founding' },
    triggers: { t: 'found_fight', u: 'side9' },
    chests: { c: 'gear:signet' },
    exits: { a: 'settlement2:c:up', b: 'gallery:a:down' },
  },
  {
    // The thirty-one who lent the Lender its weight, cast hollow, and the small solid one they took the measure from.
    id: 'gallery', light: 0.4, name: 'The signatories', base: '.', tiles: HEAP, music: 'estate', zone: 'par', area: 'founding', back: FOUND_BACK, enter: 'gallery_enter',
    rows: [
      '#########a##########',
      '#..................#',
      '#.F.F.F.F..F.F.F.F.#',
      '#..................#',
      '#.F.F.F.F..F.F.F.F.#',
      '#tttttttttttttttttt#',
      '#.F.F.F.F..F.F.F.F.#',
      '#..................#',
      '#.F.F.F.F..F.F.F.yc#',
      '#..................#',
      '#########b##########',
    ],
    under: { y: 'Y' },
    use: { y: 'small_cast' },
    triggers: { t: 'hall_fight' },
    chests: { c: 'item:tonic:2' },
    exits: { a: 'founding:b:up', b: 'lastroom:a:down' },
  },
  {
    // The crate is too heavy to push until a float is tied to it, and then it weighs what the loaned stone weighs.
    // The one loan has to push the crate down the current and reach the second pan inside its 20 steps.
    id: 'lastroom', light: 0.45, name: 'The schedule', base: '.', tiles: HEAP, music: 'estate', zone: 'par', back: FOUND_BACK, enter: 'last_in', puzzle: 'g',
    rows: [
      '##################',
      'da.f.%%%..3>>>w###',
      '#########.#....###',
      '#########.w...U###',
      '#########G########',
      '#########g########',
      '#########b########',
    ],
    under: { d: '`', b: '`' },
    exits: { d: 'gallery:b:up', b: 'bookroom:a:down' },
  },
  {
    id: 'bookroom', light: 0.45, name: 'The book room', base: '.', tiles: HEAP, music: 'quiet', zone: 'par', back: FOUND_BACK,
    rows: [
      '################',
      '#K.K.K.u.K.K.K.#',
      '#......s.......#',
      '#......k.......#',
      '#......n.o.....#',
      '#tttttttttttttt#',
      '#..............#',
      '#......a.......#',
      '#######x########',
    ],
    triggers: { t: 'book_scene' },
    exits: { x: 'lastroom:b:up' },
    actors: [
      { id: 'underwriter', spr: 'undernpc', at: 'u', v: 's', talk: 'under_talk' },
      { id: 'book', spr: 'page', at: 'k', talk: 'book_look' },
      { id: 'sum', spr: 'sum', at: 's', v: 's', if: 'never', ghost: true },
    ],
  },
  {
    // Settle the morning after: twelve houses, on the ground, with one more child at the post.
    id: 'settle4', name: 'Settle', base: '.', tiles: SETTLE, space: 'sky,23,1', sky: 'clear', music: 'morning', zone: 'floor', enter: 'epilogue',
    rows: settle4Rows,
    under: { ...settleUnder, g: 'D', x: ',', e: ',' },
    use: { o: 'well4', k: 'seat4', v: 'oven4', '1': 'post4', '2': 'post4', '3': 'post4' },
    actors: [
      { id: 'killick', spr: 'killick', at: 'n', talk: 'killick4' },
      { id: 'gram', spr: 'gram', at: 'j', dir: 3, talk: 'gram4', if: 'gram_kept' },
      { id: 'dram', spr: 'dram', at: 'z', talk: 'dram4' },
      { id: 'poise', spr: 'poise', at: 'i', talk: 'poise4' },
      { id: 'baker', spr: 'baker', at: 'b', dir: 3, talk: 'baker4' },
      { id: 'kid', spr: 'kid', at: 'q', talk: 'kid4' },
      { id: 'dreg', spr: 'dreg', at: 'd', talk: 'dreg4' },
      { id: 'loft', spr: 'loft', at: 'y', talk: 'loft4' },
      { id: 'scruple', spr: 'scruple', at: 's', dir: 1, talk: 'scruple4' },
      { id: 'grain', spr: 'grain', at: 'a', dir: 2, talk: 'grain4', if: 'grain_kept' },
      { id: 'ounce', spr: 'ounce', at: 'e', talk: 'ounce4', if: 'ounce_kept' },
      { id: 'noughtnpc', spr: 'nought', at: 'x', dir: 3, talk: 'nought4' },
    ],
  },
];

export const script = `
# founding_enter
@once founding_seen
@music estate
NOUGHT: The Founding. Nobody cut steps. Nobody was meant to come back up.
SIXTEEN: Year six. "Hold the rope with both hands."

# snd_founding
@sound founding

# found_fight
@once c9_tut
NOUGHT: Clauses. Not alive. Binding all the same.
@tip A Clause's Bind seals a member: for two turns that member can only Strike. Never Mind clears it.
@battle c9_tut

# found_lamp
- A lamp in a bracket, lit. Somebody has kept it lit four hundred years. Not somebody.
@rest
@save
@if !t_found
@choice q_sit Get up. | Sit a while.
@if q_sit=1
@set t_found
NOUGHT: Nought has not told you what the book says. Not from shame. From not knowing what you will do.
@choice q_f1 Tell me now. | Tell me there.
@if q_f1=0
NOUGHT: No. There. It is not a thing to hear with no page in front of you.
@else
NOUGHT: There, then. Not far.
@end
SIXTEEN: Year ten. "Whatever it is, eat first."
@end
@end

# gallery_enter
@once gallery_seen
NOUGHT: The signatories. Thirty-one. Nobody home in any.
SIXTEEN: Year thirteen. "Don't stare. Count."

# hall_fight
@once c9_hall
- Something turns over inside the casts. It is not the casts.
@tip A Founder's Share always weighs 31. Tare can Weigh In to 31 and hit it at par.
@tip A Share's weight is fixed. Twelve and Set Down add nothing to it.
@battle c9_hall
NOUGHT: Their shares. Never drawn. Not one of them lived to.

# small_cast
- A small cast at the end of the row. No plate. Six fingers to a hand.
- It is solid. They made this one first, to get the size right.
@if !small_seen
@set small_seen
NOUGHT: Not that one, One. Nothing written on it. No need to read it.
SIXTEEN: Year one. "There. Now you'll stay where I put you."
@end

# side9
@once side9
NOUGHT: Two shares and a signature. Never drawn. Not about to be.
@battle c9_side

# last_in
@once last_in
NOUGHT: A schedule. Nought never got past it. No loan would stick to Nought.
@note The post at the far end lends a 2-stone for 20 steps. A loaned stone can be carried, or set down on a pan.

# book_look
@if ending2=2
- The book, open at Nought's name. The ink is dry. A stick of chalk lies on the stand.
@choice q_b5 Strike it. | Leave it.
@if q_b5=0
@run end_strike
@end
@stop
@end
- A book on a stand. The spine says II.

# under_talk
@if ending2=2
UNDERWRITER: Clause 9, further. What an heir holds, an heir may strike.
@stop
@end
@if book_seen
UNDERWRITER: Clause 12. Silence is neither.
@else
UNDERWRITER: Clause 1. The Lender holds its principal on loan.
@end

# book_scene
@once book_seen
@walk tare n
@face tare up
- A book on a stand. The spine says II.
UNDERWRITER: Clause 1. The Lender holds its principal on loan.
UNDERWRITER: Clause 1, further. Lenders: the Founders. Thirty-one in number.
@choice q_b1 Read the page.
- The same form as Settle's page. Principal. Security. Pledged by. Payee.
- Security: Item Nought. One child. Unweighed.
- Pledged by: the Founders. Thirty-one signatures.
- Payee: the Founders, or their heir.
UNDERWRITER: Clause 7. Payment falls due on every weight the Lender lets out. Paid on call. Paid here.
UNDERWRITER: Clause 31. The signatories are deceased. All thirty-one.
@choice q_b2 Then who is the heir?
UNDERWRITER: Clause 9. The heir is the security. The security is the heir.
@wait 30
NOUGHT: Nought read it sixteen years ago. Nought is not a fast reader. Nought read it twice.
NOUGHT: Say yes, and every weight up there comes down here. Nobody keeps a roof.
NOUGHT: Say no, and it goes on paying. To nobody. For always.
NOUGHT: So Nought said nothing. Nothing is what Nought is for.
UNDERWRITER: Clause 12. Silence is neither. This office has waited four hundred years. It can wait.
@choice q_b3 A page can be struck. I saw it done.
UNDERWRITER: Clause 9, further. Only a holder strikes. The heir accepts first, for the length of one signature.
NOUGHT: Hold it. All of it. Nought never held one grain, One. Not one.
@choice q_b4 I have. Hold it with me.
SIXTEEN: Year eight. "Lift with your legs."
UNDERWRITER: Clause 4. The security is presented. The Sum is presented.
@shake 20
@show sum s
@wait 30
@tip The Sum takes a quarter of any hit that is not at par. Weigh In before Tare hits it.
@tip It stands at 60, which is all Tare can hold. When it carries weight forward onto you, Weigh In again.
@tip When a third of it is struck, or after eight of its turns, it stands at 16. Later, at nothing. Each of you is level with it once.
@tip Total is wound up first. It lands double on whoever is at par, so Brace or step off.
@battle c9_boss
@hide sum
UNDERWRITER: Clause 9. The Sum is held. The heir may sign.
@choice q_end2 Strike it. | Collect it.
@if q_end2=0
@run end_strike
@else
@run end_collect
@end

# end_strike
- Nought takes the chalk and draws one line through the page. It takes both hands.
@sfx rope
@wait 40
UNDERWRITER: Clause 1. Struck. Clause 4. Struck. Clause 7. Struck.
UNDERWRITER: Clause 9. No heir. No estate. This office is closed.
@shake 30
@wait 30
NOUGHT: Not a loan now. None of it. What a thing weighs is its own.
SIXTEEN: Year sixteen. "That's the last one."
- Sixteen walks to Tare and comes apart. Sixteen stones. They go onto the belt in order.
@sfx heavy
@leave sixteen
@set belt_back
@set tare_wt 16
@look
@wait 30
NOUGHT: Up, then. Nought has not been up in sixteen years. Not sure of the manners.
@leave nought
@dark 8
@wait 60
@map settle4 w down
@dark 0

# end_collect
- Nought signs. Six fingers. The page takes the name.
@sfx heavy
@wait 40
UNDERWRITER: Clause 9. Accepted. The estate passes entire.
@shake 40
@wait 30
- Far up, past the Lender, every rope there is goes slack at once.
NOUGHT: Nobody up there weighs a thing now. Not one of them.
SIXTEEN: Year one. "There. Now you'll stay where I put you."
NOUGHT: Look, One. Kites. Nothing but.
@ending collect

# epilogue
@once epilogue
@music morning
@wait 30
@if gram_kept
GRAM: Up. Rope check. Twelve houses. Count them.
@else
DRAM: Rope check. Somebody has to say it. Twelve houses. Count them.
@end
DRAM: Twelfth one's a ten. Came down on its own four rings. I never touched it.
@if gram_kept
GRAM: Mine went light as washing for a week. I sat the soup pot on it.
@end
BAKER: Oven's back. Eleven loaves in it, warm. I'm not asking.
KID: There's a new one at my post. It's got too many fingers.
NOUGHT: Nought holds the post. Not for a reason. It is nice to hold.
@if gram_kept
@walk gram m
@face gram tare
@face tare gram
GRAM: Hold still. Seventeen. You've grown and it hasn't.
@else
@walk killick m
@face killick tare
@face tare killick
KILLICK: Hold still. Seventeen. I know this buckle.
@end
@sfx heavy
@set tare_wt 17
@look
@wait 30
@if ounce_kept
POISE: Reading: persons, 2. Animals, 1. Containers: nought.
@else
POISE: Reading: persons, 2. Containers: nought.
@end
@note The last page. Walk about, and talk to Nought at the post to close the book.

# killick4
KILLICK: I stand. The village does not need holding. I find I stand anyway.

# gram4
GRAM: Seventeen's on the hook by the door. You'll want eighteen next year. I've a stone in mind.

# dram4
@if lot_nets
DRAM: Forty nets on the quay at Knot this morning. I counted thirty-nine. Calling it forty.
@end
DRAM: New one tied its own knot. Not a real knot. Hasn't slipped. I'm giving it a nine.

# poise4
POISE: Reading: Settle, 12 houses. Reading: level. This unit did nothing. Reading: correct.

# baker4
BAKER: Forty years, one morning. That's what it said when I opened the door. I shut it again.

# kid4
@if lot_laugh
- The kid laughs, then looks round to see who did it.
@end
KID: Ma says share the post. I'm sharing the post.

# ounce4
- Ounce walks round Nought twice, sits on Nought's foot, and stays.

# nought4
NOUGHT: Nobody told Nought mornings come every day. Nought would not have waited so long.
NOUGHT: Poise says Nought weighs one grain. Not nothing. Nought may want a new name.
@choice q_e1 One. | No hurry. | Stay a while.
@if q_e1=2
@stop
@end
@if q_e1=0
NOUGHT: One. Not Item One. Only the one. Nought will think about it. No hurry.
@else
NOUGHT: No hurry. Nought has heard that somewhere.
@end
@ending strike

# dreg4
DREG: Twelve houses. I've stock for eleven. Nails are up.

# loft4
@if lot_roof
LOFT: My aunt's roof came up through the cloud, hon. Dripping. She's had me nailing since.
@end
LOFT: Everybody's heavy now, hon. Me too. I stubbed a toe. First one I ever had.

# scruple4
@if lot_name
SCRUPLE: My name's on a page again. It's on a list. It's a short list.
@end
SCRUPLE: The House is closed. It's mostly closed. I still stamp things.

# grain4
GRAIN: Sack of sand, no grains. Sack of anything, no grains. I carry them anyway.

# well4
- The well. There is water in it. The bucket rope is new.

# seat4
- A stone seat, worn to fit one man. Somebody has put a flower pot on it.

# oven4
- The oven is warm. Its four ropes lie slack on the ground.

# post4
- A post. The rope on it is slack. Nothing is pulling.
`;
