import type { MapDef } from '../../world/map.ts';
import { HOUSE } from './themes.ts';

const HOUSE_BACK = 'shelf,7,9 tile,3,17 tile,3,17';

export const maps: MapDef[] = [
  {
    id: 'househall', light: 0.62, name: 'The Counting-house', base: '.', tiles: HOUSE, music: 'house', zone: 'sky', back: HOUSE_BACK, enter: 'house_enter',
    rows: [
      '######################',
      '#K.K.K.K.l.b.K.K.K.Ki#',
      '#....e........f......#',
      '#...ZZZ......ZZZ.....#',
      '#....................W',
      '#h.M...........k.....#',
      '#.............CCC....#',
      '#M.M....s............#',
      '#..u.................#',
      '#y..S...........S....#',
      '#.........a..........#',
      '##################v###',
      '#############.......##',
      '#############.g.123.##',
      '#############.......##',
      '######################',
    ],
    under: { h: 'M', v: 'q', g: 'C' },
    use: { h: 'house_bed', v: 'crack9', g: 'window9' },
    triggers: { b: 'stacks_no' },
    exits: { b: 'stacks1:a:up?standing' },
    actors: [
      { id: 'clerk1', spr: 'clerknpc', at: 'e', talk: 'clerk1' },
      { id: 'clerk2', spr: 'clerknpc', at: 'f', talk: 'clerk2' },
      { id: 'cook', spr: 'folk:9', at: 'k', talk: 'cook' },
      { id: 'scruple', spr: 'scruple', at: 's', talk: 'scruple', if: '!in.scruple' },
      { id: 'mute', spr: 'clerknpc', at: 'u', talk: 'mute' },
      { id: 'q1', spr: 'clerknpc', at: '1', dir: 2, talk: 'queue', if: '!queue_gone' },
      { id: 'q2', spr: 'clerknpc', at: '2', dir: 2, talk: 'queue', if: '!queue_gone' },
      { id: 'q3', spr: 'clerknpc', at: '3', dir: 2, talk: 'queue', if: '!queue_gone' },
    ],
  },
  {
    id: 'stacks1', light: 0.36, name: 'The Stacks', base: '.', tiles: HOUSE + ' $:terminal,2,8,s/loan14', music: 'house', zone: 'sky', area: 'stacks1',
    back: HOUSE_BACK, enter: 'stacks_enter',
    rows: [
      '##########b#########',
      '#K.K.K.K..=..K.K.K.#',
      '#..................#',
      '#K.K.K.K....1K.K._.#',
      '#..................#',
      '#K.K.K.K2....K.K.K.#',
      '#.........u........#',
      '#$................eE',
      '#tttttttttttttttttt#',
      '#K.K.K.K.....K.K.K.#',
      '#........a.........#',
      '#########x##########',
    ],
    under: { '1': 'Z', '2': 'Z', E: '`', u: 'C' },
    use: { '1': 'slate1', '2': 'slate2', u: 'snd_stacks' },
    triggers: { t: 'stacks_fight' },
    exits: { x: 'househall:b:down', b: 'stacks2:a:up', E: 'cache4:a:down' },
  },
  {
    id: 'stacks2', light: 0.34, name: 'The Stacks, deep', base: '.', tiles: HOUSE + ' ^:plate,2,6,/latch22 &:terminal,2,6,s/loan24', music: 'house', zone: 'sky',
    area: 'stacks2', back: HOUSE_BACK, enter: 'stacks2_enter',
    rows: [
      '##########b#########',
      '#K.K.K.K..+..K.K.K.#',
      '#z.3............u..#',
      '#.KKKKKK.^.KKKKKKK.#',
      '#..................#',
      '#~~~~~~~~%~~~~~~~~.#',
      '#..................#',
      '#.KKKK.KKKKK.KKKKK.#',
      '#..................#',
      '#&...r.........c...#',
      '#........a.........#',
      '#########x##########',
    ],
    under: { r: 'L', '3': 'Z' },
    use: { r: 'stacks_lamp', '3': 'slate3' },
    chests: { c: 'gear:oldreceipt' },
    exits: { x: 'stacks1:b:down', b: 'pageroom:a:up' },
    actors: [{ id: 'reader', spr: 'folk:19', at: 'u', dir: 3, talk: 'reader' }],
  },
  {
    id: 'pageroom', light: 0.42, name: 'Volume four hundred', base: '.', tiles: HOUSE, music: 'quiet', zone: 'sky', back: HOUSE_BACK,
    rows: [
      '################',
      '#K.K.K.KK.K.K.K#',
      '#..............#',
      '#......g.......#',
      '#..............#',
      '#......p.......#',
      '#....d.n.s.....#',
      '#..S...m....S..#',
      '#......a.......#',
      '#######x########',
    ],
    exits: { x: 'stacks2:b:down?!page_read' },
    actors: [
      { id: 'registrar', spr: 'registrar', at: 'g', v: 's', if: '!page_done' },
      { id: 'page', spr: 'page', at: 'p', talk: 'read_page' },
    ],
  },
];

export const script = `
# house_enter
@if crack9_open
@tile v .
@end
@once house_seen
@music house
CLERK: Guests. Welcome. Beds provided.
CLERK: Broth provided. Quiet required.
DRAM: Why do they talk like that?
CLERK: House charges. By the word.
CLERK: Miss. Your party. Declare it.
DRAM: Count us yourself.
CLERK: Heads, entered. Item, entered.
CLERK: Tell it to wait.

# clerk1
CLERK: Pages are filed. Stacks are closed. Standing required.
CLERK: No entry. No standing.
DRAM: You heard the question.
CLERK: Miss. It spoke. Kindly manage it.

# clerk2
CLERK: Complaints. Window nine.
CLERK: No window nine.

# cook
COOK: Commissary. Guests buy. House rate.
@shop house

# house_bed
- A guest bed. The sheet is weighted at the corners. Everyone sleeps.
@rest
@save

# stacks_no
- The door to the Stacks. A plate reads: STANDING REQUIRED.
@step tare down 1

# house_notice
- STANDING REQUIRED. COMPLAINTS: WINDOW NINE. WINDOW NINE: SEE COMPLAINTS.
@if in.scruple
SCRUPLE: There's no window nine. It's a joke. It was in the training.
@end

# crack9
- The paper wall is split here, floor to shoulder. Behind it, a light is on.
@choice q_crack Push through. | Leave it.
@if q_crack=0
@sfx thud
@tile v .
@set crack9_open
@end

# queue
@if in.scruple&!queue_1
SCRUPLE: Window nine. It's real. They're queueing. They're still queueing.
@end
@set queue_1
CLERK: Queue.
CLERK: Eleven years.
@choice q_queue Wait behind them. | Go to the front.
@if q_queue=0
@dark 6
@wait 90
@dark 0
- Tare waits. The lamp burns down a finger. The line does not move.
CLERK: Next year. Probably.
@else
CLERK: Order. Order. ORDER.
@tip Clerks stamp debts onto you. Clear them or pass them on before they come due.
@battle c4_side
@set queue_gone
@hide q1
@hide q2
@hide q3
- The queue is gone. Three numbered tickets are left on the floor. 1, 2, 3.
@end

# window9
@if complaint
- The form is stamped. It is still on the sill.
@stop
@end
@if !queue_gone
- A shuttered window. A brass 9. The queue is watching.
@stop
@end
- The shutter is up. Nobody is behind it. On the sill, a form and a stamp.
@choice q_form Stamp the form. | Leave it.
@if q_form=0
@sfx put
@set complaint
- COMPLAINT RECEIVED. The form is blank where the complaint goes.
@if in.scruple
SCRUPLE: That's binding. A blank one. That's the most binding kind.
@end
@end

# mute
@if knot.tally
- The clerk nods. One word's worth.
@stop
@end
@if !tally_ask
@set tally_ask
- The clerk holds up a slate: OVER BY ONE. CANNOT ASK.
- Under that, smaller: THREE AISLE SLATES. SUM THEM. NO WORDS LEFT TO COUNT WITH.
@stop
@end
- The clerk holds up the slate and a piece of chalk.
@choice q_sum 699 | 700 | 701
@if q_sum=1
- The clerk writes: BALANCED. Then: THANK. Then rubs out THANK.
- It ties a knot in Tare's line. One turn for each hundred.
@sfx rope
@knot tally
@else
- The clerk shakes its head and holds up the slate again.
@end

# slate1
- A tally slate: AISLE ONE. WORDS SPOKEN: 212.

# slate2
- A tally slate: AISLE TWO. WORDS SPOKEN: 187.

# slate3
- A tally slate: AISLE THREE. WORDS SPOKEN: 301. Most of them are one man's.

# reader
@if knot.debtor
READER: Paid. Eleven years. Don't tell the clerks.
@stop
@end
@if !debtor_ask
@set debtor_ask
READER: I can read. I can't read the last line. It moves when I get to it.
READER: Read it me. Out loud. They charge me by the word. They won't charge you.
@stop
@end
@run readbook

# readbook
@if knot.debtor
- VOLUME NINE. The last line is where it was.
@stop
@end
- VOLUME NINE. One man, forty years of entries.
- The ledger on his knees is all that holds him to the stool.
- The last line reads: BALANCE, NIL. PAID IN FULL. The date is eleven years gone.
@choice q_book Read it out. | Close the book.
@if q_book=0
READER: Paid.
@wait 40
READER: Eleven years I've sat here owing nothing.
READER: Don't tell the clerks. I'd have to go somewhere.
READER: Have my hitch. It's a debtor's. I shan't need it. I might. Have it.
@sfx rope
@knot debtor
@else
READER: It moves. I told you.
@end

# scruple
SCRUPLE: You asked to read a page. I heard. Everybody heard. It's a quiet hall.
SCRUPLE: Nine years on that desk. Nobody has ever asked.
SCRUPLE: I can help. I can help a little.
SCRUPLE: The Stacks want standing. That's an account. I can open one.
SCRUPLE: I'm allowed. I'm nearly allowed.
@choice q_acct Open it. | What does it cost?
@if q_acct=1
SCRUPLE: Nothing. Today.
@end
SCRUPLE: You'd go in on borrowed weight. People do. Clerks do.
SCRUPLE: I'll come. I know the Stacks. I know the first aisle.
@join scruple
@set standing

# stacks_enter
@once stacks_seen
SCRUPLE: Every page ever written. Every page since the Founders, anyway.
SCRUPLE: The terminals lend weight. You carry it, you use it, it's called back. Promptly.
@note A terminal lends a stone. After some steps the loan comes due and the stone goes back.

# stacks_fight
@once stacks_fight
@emote scruple !
SCRUPLE: Writs. They serve loans. You don't get to refuse.
SCRUPLE: Borrowed weight comes due. You pay in weight, or you pay in hurt.
@tip Debt: a unit that borrows gains weight now and owes more a few turns later.
@tip A debt that comes due is paid in weight. Any part that cannot be paid hurts instead.
@tip Scruple's Borrow lends an ally 5 weight. Countersign moves a debt onto an enemy.
@tip Gram's Paid Up clears a debt. So does a Receipt.
@battle c4_tut
SCRUPLE: You can pass a debt on. It's legal. It isn't illegal.

# stacks2_enter
@once stacks2_seen
SCRUPLE: That plank holds one clerk with empty hands. It was tested. I was the test.
SCRUPLE: Loans go the long way round. Loans always do.

# stacks_lamp
- A reading lamp. Somebody left a stool. Everyone rests.
@rest
@save
@if !t_scr1
@choice q_sit Get up. | Sit a while.
@if q_sit=1
@set t_scr1
SCRUPLE: Four hundred and six.
DRAM: What?
SCRUPLE: Words. Today. I count. I always count.
SCRUPLE: Nobody's charged me since the hall.
@wait 40
SCRUPLE: I'd like to say something long. With a great many words in it that I don't need, one after another, right to the end.
@wait 30
SCRUPLE: That was expensive. That was free.
@if in.gram2
@wait 30
GRAM: Chick. Before the page.
@wait 40
GRAM: Your knot's slipped. Hold still.
@sfx rope
DRAM: She was going to say something.
GRAM: I said it. Knot's slipped.
@end
@end
@end

# read_page
@if page_done
- The line for Item One is struck through.
@stop
@end
@once page_read
@walk tare n
@face tare page
@walk dram d &
@walk scruple s
@waitall
SCRUPLE: That's it. Settle. Volume four hundred. Volume four hundred and one.
SCRUPLE: Nobody reads these. There's no rule against it. There was never the need.
@page SETTLE | Principal: four thousand stone, at loan. | Security: Item One. One child, unweighed, called Tare. | Pledged by: Killick, anchorite. | Witness: Gram, rope-warden. | Deposit: held above.
@wait 40
DRAM: Item One. That's what he called you. At the hoist.
@choice q_read Killick signed. | Gram witnessed.
@if in.gram2
GRAM: Chick.
@end
@wait 20
@shake 12
@face tare registrar
@face dram registrar
@face scruple registrar
REGISTRAR: Item One. Presented. In person.
REGISTRAR: An item that reads its page presents itself. For collection.
SCRUPLE: That isn't. That is the rule. That's a rule.
REGISTRAR: Foreclosure. Commences.
@tip The Registrar lends to everyone, adds interest, then forecloses on every debtor at once.
@tip Foreclosure takes all of a debtor's weight and hits hard. Clear the debt first, or pass it on.
@tip The credit drawer heals the Registrar. Scruple's Writ turns that healing your way.
@battle c4_boss
@spr registrar registrar h
REGISTRAR: Costs. Awarded. Against the item.
@if complaint
REGISTRAR: Less sums under complaint. Window nine. Noted.
@grains half
@sfx buy
- The Registrar takes half the purse. The other half is under complaint.
@else
@grains zero
@sfx buy
- The Registrar takes every grain in the purse.
@end
REGISTRAR: Clerk Scruple. Struck. From the Ledger.
SCRUPLE: I'm not a clerk. I'm a former clerk.
SCRUPLE: I weigh the same. I weigh slightly less.
@wait 30
@if in.gram2
@walk gram2 m
@face gram2 tare
@face tare gram2
GRAM: I held the pen steady.
GRAM: Light year. Whole village a hand off the ground.
GRAM: Killick signed. I held the pen so his hand wouldn't shake.
GRAM: You were three weeks old. You weren't anybody yet. That's what we said.
@choice q_gramline Keep her line. | Cut her line.
@if q_gramline=1
@set gram_cut
GRAM: Fair. That's fair, chick. I'll be about.
@sfx rope
@leave gram2
@float gram2
- A hand of her line is left on Tare's belt.
@knot looseend
@else
@set gram_kept
GRAM: Then I'll keep ladling. Hold still. Your knot's slipped.
@sfx rope
DRAM: That's a granny. That's a one.
GRAM: It's held sixty years of washing.
@knot granny
@end
@end
@set page_done
SCRUPLE: The deposit is held above. That means the Lender. Inside it. In the vault.
@choice q_take Then I'll take it back.
SCRUPLE: Take my stamp. It says RECEIVED. It's the only one I've got.
@keepsake stamp
SCRUPLE: They've turned the desks to the wall out there. All of them. Most of them.
@card CHAPTER 5 | The Lender
@ch 5
@map skin a up
`;
