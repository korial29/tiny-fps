// The night fort's WorldDef (data.ts, layout.ts, places.ts): its brushes, the player's spawns in the
// rocks outside and the garrison's in the yard, a few pick-ups, the moon.
import type { TeamDef, WorldDef } from '../world';
import { KILL } from './data';
import { BRUSHES } from './layout';
import { GARRISON, PLACES, RAIDERS, START } from './places';
import { TINT } from './tints';

/** The conquest's ranked rooms give the weapons by rank: no racks. */
const red: TeamDef = { base: [START[0], START[1], START[2]], spawns: RAIDERS };
const blue: TeamDef = { base: [19, 0, -11.4], spawns: GARRISON };

export const FORT: WorldDef = {
  armor: true,
  name: 'The Fort',
  tag: 'A fortified base by night',
  lore: 'Our intelligence services have found one of their officers behind these walls. His men walk their rounds between the lamps; the rest is dark, and there is more than one way in.',
  brushes: BRUSHES,
  tints: Object.values(TINT),
  teams: [red, blue],
  floor: KILL,
  // Health in the barracks and behind the officer's building; shots in the store and the motor pool.
  packs: [
    [-30.6, 0, 16],
    [21.4, 0, -32.8],
  ],
  ammo: [
    [-30.6, 0, -7],
    [31.6, 0, 27.2],
  ],
  // A high moon to the south-west, behind the player as he starts: cold, dim, long shadows in the yard.
  sun: { dir: [-0.48, 0.74, 0.47], color: [0.34, 0.44, 0.66] },
  sky: [
    [0.012, 0.02, 0.05],
    [0.05, 0.075, 0.13],
  ],
  fog: [0.03, 0.045, 0.08, 0.0035],
  scenery: 'fort',
  fort: PLACES,
};
