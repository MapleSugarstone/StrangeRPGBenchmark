import type { MapDef } from '../../world/map.ts';
import { CAVE, DRIFT, FRAY, HOUSE, LENDER } from './themes.ts';

// Sealed caches: one puzzle room in each of the first five chapters, behind a sill with the House's two-line mark.
// Each room runs on one rule: Tare weighs what Tare carries and can push a crate that is no heavier.
// In every room a is where Tare arrives, d is the way out, g is the tile in front of the chest, and x is the chest.

/** Crates, pans, and their gate, drawn on a room's own floor. */
const parts = (floor: string): string =>
  ` 1:${floor},/crate1 2:${floor},/crate2 3:${floor},/crate3 f:${floor},/float w:pan,9,8,/pan3 G:gate,2,12,s/gate3 p:plate,2,6,/plate33`;

export const maps: MapDef[] = [
  {
    // Carry a stone to push a crate. The first crate has to be parked down a shaft, and the second takes both stones.
    id: 'cache1', light: 0.5, name: 'A sealed cache', base: '.', tiles: CAVE + parts('floor,28,13'), music: 'cave', enter: 'cache1_in', puzzle: 'g',
    rows: [
      '##############',
      'da.o..#...####',
      '###..1..#.#x##',
      '###.#.#.#.#g##',
      '###.#o#2#.#+##',
      '###...#.#...##',
      '#######;######',
      '##############',
    ],
    under: { d: '`' },
    exits: { d: 'sounding1:e:left' },
    chests: { x: 'gear:shortwt' },
  },
  {
    // The thin line takes an empty Tare, the latch lets a loaded one through, and the crate needs both stones.
    id: 'cache2', name: 'A sealed cache', base: '.', tiles: FRAY + parts('plank,7,9'), space: 'sky,23,1', music: 'cave', puzzle: 'g',
    rows: [
      '##############',
      'da..o.%%%.!.##',
      '#.#.##~~~##.##',
      '#.2.....=.;.##',
      '###########.##',
      '########x#o.##',
      '########g#.###',
      '########+..###',
      '##############',
    ],
    under: { d: '`' },
    exits: { d: 'fray1:e:right' },
    chests: { x: 'gear:belaypin' },
  },
  {
    // A current carries an empty Tare past the turning. Something heavy has to stand where Tare needs to stop.
    // The way back is a current behind a thin walk: it lets Tare out and nobody in. A walk under the room leads back
    // from the end of the current, so an empty Tare who rides it too early is not stuck.
    id: 'cache3', name: 'A sealed cache', base: '.', tiles: DRIFT + parts('cloud,3,2'), sky: 'drift', music: 'drift', puzzle: 'g',
    rows: [
      '################',
      'da.8.######x####',
      '#....<<<<<%g####',
      '#.2..######%####',
      '#.>>>>>>>>>>>###',
      '#.##########.###',
      '#............###',
      '################',
    ],
    under: { d: '`' },
    exits: { d: 'gyre:n:right' },
    chests: { x: 'gear:kitetail' },
  },
  {
    // Two lending posts. The crate needs both loans at once, so the long loan has to be taken first.
    id: 'cache4', light: 0.5, name: 'A sealed cache', base: '.', tiles: HOUSE + parts('tile,3,17'), music: 'house', enter: 'cache4_in', puzzle: 'g',
    rows: [
      '#$#####d#####&#########',
      '#......a.........3...p#',
      '#########G#############',
      '#########g#############',
      '#########x#############',
    ],
    under: { d: '`' },
    exits: { d: 'stacks1:e:left' },
    chests: { x: 'gear:blotter' },
  },
  {
    // Two pans have to weigh the same. Only a 1-stone crosses the rail, so the far pan sets the weight for both.
    id: 'cache5', light: 0.5, name: 'A sealed cache', base: '.', tiles: LENDER + parts('metal,3,21'), music: 'lender', enter: 'cache5_in', puzzle: 'g',
    rows: [
      '###############',
      'da.8.o....%%w##',
      '#G##.#.#.######',
      '#g##.1.2.w#####',
      '#x######.######',
      '###############',
    ],
    under: { d: '`' },
    exits: { d: 'works1:e:left' },
    chests: { x: 'gear:founderkey' },
  },
];

export const script = `
# cache1_in
@once cache1_in
- A sealed room. The House puts two lines on what it keeps.
- Tare weighs what Tare carries, and can push a crate that is no heavier.

# snd_knot
@if !keep.plumb
- A well through the deck of Knot, straight down. The rim has a notch for a line.
@stop
@end
@if !snd_ask
@set snd_ask
DRAM: The slack well. Riggers let a line down to see what's under the town. Nobody's found bottom.
@note Z pays out line and the arrows swing the plumb. Each shaft has three marks, and each mark pays once.
@end
@sound knot

# snd_gyre
@if !keep.plumb
- The eye of the Gyre. Nothing rises in it. A peg at the edge has a notch for a line.
@stop
@end
@sound gyre

# snd_stacks
@if !keep.plumb
- A slot in the floor, for returned books. It goes down a long way.
@stop
@end
@sound stacks

# snd_works
@if !keep.plumb
- A vent, cold. A line has worn a notch in the grille.
@stop
@end
@sound works

# cache4_in
@once cache4_in
- Two lending posts. One loan runs thirty steps. The other runs twenty.

# cache5_in
@once cache5_in
- Two pans with the two-line mark. The gate has the mark too.
`;
