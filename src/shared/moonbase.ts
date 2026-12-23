// The base of the moon level (docs/MOON.md): red's dome with the hall in it, the modules, the tubes
// and the stairs up to the tube tops, as brushes. moon.ts puts them in red's half and flips them
// for blue: it imports this file, never the other way. The numbers are in moon/dome.ts, the
// generators in moon/hall.ts; this file lays the base out with them and keeps the names the client
// imports. Compact on purpose: the local bundle carries it.
import { TEX } from './types';
import type { Brush } from './world';
import { box } from './moon/boxes';
import { AROUND, BANDS, DOME, HALL, HEAD, KIT, MODULES, ORANGE, TUBES, WALL } from './moon/dome';
import { around, flush, ghost, room, shell, SLICES, stairs, turns } from './moon/hall';

export { box, bx, fromBx } from './moon/boxes';
export type { Bx, Vec3 } from './moon/boxes';
export {
  DOME,
  DOORS,
  HALL,
  HEAD,
  KIND,
  KIT,
  MODULES,
  MOUTHS,
  ROOM,
  SNUG,
  TUBES,
  WALL,
} from './moon/dome';

const { HULL, STEEL, PAINT } = TEX;
const [T, H] = [WALL, HEAD];
const [[TX0, , TZ0], [TX1, TY, TZ1], [UX0, , UZ0], [UX1]] = TUBES.flatMap(t => [t.min, t.max]);
const [[C0, D0], [C1, D1]] = HALL;

/** The console at the back of the mezzanine, drawn as a desk (client/moonbase/statue.ts). */
export const CONSOLE_BOX: Brush = {
  ...ghost([-3, 19, 3, C0], 3.5, 4.6, STEEL, HULL),
  fixture: true,
};
/** The mezzanine's two parapets either side of the stairs' top, drawn as metal railings. */
export const PARAPETS = [
  ghost([-9, 12, -2.5, 12.5], 3.5, 4.6, STEEL, PAINT),
  ghost([2.5, 12, 9, 12.5], 3.5, 4.6, STEEL, PAINT),
];
/** The mezzanine's stairs, facing the door: ghosts drawn as a steel gangway (client/moonbase/gangway.ts). */
export const FLIGHT = stairs(
  2,
  DOME[1] + 5.6,
  DOME[1] + 12,
  DOME[0] - 1.5,
  DOME[0] + 1.5,
  0,
  3.5,
).map(b => ({ ...b, ghost: true }));
/** The hall's three blocks on the floor: the two by the door drawn as the factions' statues on plinths, the third as a machine. */
export const CRATES = [
  ghost([-9.5, -10, -7.5, -8], 0, 1.4, STEEL),
  ghost([7.5, -10, 9.5, -8], 0, 1.4, STEEL),
  ghost([7.5, 3, 10, 5.5], 0, 2.4, STEEL),
];

/**
 * What stands in the hall, about the dome's centre: ghosts, since client/moonbase.ts draws them
 * with the hall (the sun's shadow map is 64 m wide, a brush across the hall would be drawn sunlit).
 * The mezzanine 3.5 m up along the walls (not over the door), the stairs up to it facing the door,
 * a console and two parapets on it, three crates on the floor clear of the flag's dais (moon.ts).
 */
export const FIT: Brush[] = [
  ...turns([
    [12, -D1, C1, D1],
    [C1, -D0, C0, D0],
  ])
    .filter(p => p[1] > -C0)
    .map(p => ghost(p, 3.1, 3.5, HULL, STEEL)),
  ...FLIGHT,
  CONSOLE_BOX,
  ...PARAPETS,
  ...CRATES,
];

/** Red's half of the base. */
export const BASE: Brush[] = [
  // The dome's roof, drawn round and not to be stood on: ghost bands, each a union of four stepped boxes.
  ...BANDS.slice(2).flatMap((y1, i) =>
    around(AROUND, shell(BANDS[i + 1]) + 0.2).map(([a, b]) =>
      ghost([-a, -b, a, b], BANDS[i + 1], y1),
    ),
  ),
  // Its wall, slices between the hall and the drawn drum: open at the two mouths.
  ...turns(SLICES).flatMap(p => flush(p).map(([r, y]) => ghost(r, y, BANDS[1]))),
  ...FIT,
  ...KIT.map(([, x0, z0, x1, z1, y0, y1]) => ({
    ...box(x0, y0, z0, x1, y1, z1, STEEL),
    ghost: true,
  })),
  // Two modules: an airlock to the outside in a long wall, a door to the tube, a crate.
  ...room(
    MODULES[0],
    [[[118, 118]], [[116.8, 119.2]], [[TZ0 + T, TZ1 - T]]],
    box(121.5, 0, 223.5, 123.5, 1.2, 225.5, PAINT, PAINT, ORANGE),
  ),
  ...room(
    MODULES[1],
    [
      [[101.8, 104.2]],
      [
        [UX0 + T, UX1 - T],
        [105.8, 105.8],
      ],
    ],
    box(106, 0, 200.6, 108, 1.2, 202.6, PAINT, PAINT, ORANGE),
  ),
  // The tubes to the dome: a roof to walk on 3.5 m up over two walls, the second roof across the end of the first.
  box(TX0, H, TZ0, TX1, TY, TZ1, STEEL, HULL),
  box(UX0, H, UZ0, UX1, TY, TZ1, STEEL, HULL),
  box(UX0, 0, TZ1 - T, TX1, H, TZ1, HULL),
  box(UX1 - T, 0, TZ0, TX1, H, TZ0 + T, HULL),
  box(UX0, 0, UZ0, UX0 + T, H, TZ0, HULL),
  box(UX1 - T, 0, UZ0, UX1, H, TZ0, HULL),
  // The stairs up to the tube tops.
  ...stairs(2, 214, TZ0, 105, 109, 0, 3.5),
  ...stairs(0, 108, UX1, 206, 210, 0, 3.5),
];
