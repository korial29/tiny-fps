// The jails' WorldDef (data.ts, layout.ts, places.ts): the arena of the conquest's first level, the escape.
import { TINT } from '../fort/tints';
import type { WorldDef } from '../world';
import { FLOOR, KILL } from './data';
import { BRUSHES, RED } from './layout';
import { ESCAPE, GARRISON, PLACES } from './places';

const [x, y, z] = PLACES.start;

export const CELLS: WorldDef = {
  armor: true,
  name: 'The Jails',
  tag: 'Under the Dictator’s palace, by night',
  lore: 'He keeps his prisoners under his palace, on the rim of the volcano. A rusted grate, a drain, a yard full of lamps; and past the ramparts, a shuttle on his own landing terrace.',
  brushes: BRUSHES,
  // The fort's first, whose pieces are drawn here too (client/fort/stuff.ts), then the red.
  tints: [...Object.values(TINT), RED],
  // No racks: he finds his weapons.
  teams: [
    { base: [x, y, z], spawns: [PLACES.start] },
    { base: [24, FLOOR.terrace, -30], spawns: GARRISON },
  ],
  floor: KILL,
  // Health in the guardroom, before the ramparts and on the terrace; shots in the armoury and on the terrace.
  packs: [
    [27, FLOOR.block, 28.6],
    [-30, 0, -14.8],
    [10, FLOOR.terrace, -44],
  ],
  ammo: [
    [-30, 0, -3.4],
    [22, FLOOR.terrace, -31],
  ],
  // A high moon to the north-west over the volcano: the yard and the palace's face take it.
  sun: { dir: [-0.42, 0.78, -0.46], color: [0.36, 0.44, 0.64] },
  // The lava reddens the bottom of the night.
  sky: [
    [0.014, 0.014, 0.04],
    [0.15, 0.05, 0.035],
  ],
  fog: [0.07, 0.035, 0.04, 0.0035],
  scenery: 'cells',
  fort: PLACES,
  escape: ESCAPE,
};
