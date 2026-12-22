// The landing's two open machine gun nests (the user, 2026-12-22: "add 2 machine guns"), one a bunker,
// at the cliffs' lip 14 m south of each: a low ring of the map's gabions round the gunner, lower
// before the gun, open behind. The south one looks down the south climb's way up from the seawall, the middle
// one the middle climb's, the dead ground of the bunkers' guns. Each stands three steps from where that climb
// comes over the lip, out of the wire: seen from the whole beach, taken from behind by whoever gets
// up. The north climb has none over it. No DOM, no Node API.
import type { NestDef } from '../assault/types';
import { box, ghost } from '../beach/boxes';
import { STONE } from '../beach/constants';
import type { Brush } from '../world';
import { ENDS, ROWS, STRIP } from './climb';
import { gy } from './ground';
import { along, GUN } from './works';

/** The clifftop at (x, z): the rock's deck at its edge, the ground behind. */
export const deckAt = (x: number, z: number): number =>
  Math.max(ROWS[Math.floor((z + ENDS) / STRIP)].deck, gy(x, z));

/** Each nest's gun, x and z, the bunker it goes with, and the sides its ring has (z). */
const GUNS: { x: number; z: number; of: number; sides: number[] }[] = [
  // Against the wire on its north side: whoever comes up the climb passes on the other.
  { x: 104.2, z: 22.9, of: 0, sides: [-1] },
  { x: 103.55, z: 69.6, of: 1, sides: [-1, 1] },
];
/** The ring round a gun, from its pivot: the front, low and close, for the gun to look 43° down over it, and a side (z mirrored). */
const FRONT = { high: 0.3, pts: [-0.9, 0.9].map((z): [number, number] => [-0.9, z]) };
const SIDE: [number, number][] = [
  [-0.8, 1.25],
  [0, 1.6],
  [1.4, 1.6],
  [2.1, 1.35],
];
/** Every run of gabions of the nests: its line and its height (drawn by client/beachhead/). */
export const NEST_RUNS: { line: [number, number][]; high: number }[] = GUNS.flatMap(
  ({ x, z, sides }) =>
    [FRONT, ...sides.map(s => ({ high: 0.9, pts: SIDE.map(([u, v]) => [u, s * v]) }))].map(
      ({ high, pts }) => ({ high, line: along(pts.map(([u, v]) => [x + u, z + v])) }),
    ),
);
/** A gabion's half width, a body's room round it. */
const HALF = 0.24;
export const NEST_BOXES: Brush[] = NEST_RUNS.flatMap(({ line, high }) =>
  line.map(([x, z]) => {
    const g = deckAt(x, z);
    return ghost(box(x - HALF, g - 0.4, z - HALF, x + HALF, g + high, z + HALF, STONE));
  }),
);

/** Facing the sea. */
const SEAWARD = Math.PI / 2;
export const NESTS: NestDef[] = GUNS.map(({ x, z, of }) => ({
  of,
  gun: [x, deckAt(x, z) + GUN.up, z, SEAWARD],
  door: [x + 3.4, deckAt(x + 3.4, z), z],
}));
