// The Dreadnought's yard (docs/DREADNOUGHT.md; maps.ts DENS): Highline in its fight. The hand-made map
// with the plaza cleared, levelled to one floor and walled in (data.ts): walls nobody gets over, eight
// covers taller than a man, no gap. The roofs round it stay as they are: only the plain map's boxes in
// CLEARED go, and the yard's come after them. No DOM, no Node API.
import { BASE } from '../highline/constants';
import { HIGHLINE } from '../map';
import { TEX } from '../types';
import type { Brush, Spawn, TeamDef, WorldDef } from '../world';
import {
  AMMO,
  BARRIER,
  BLASTS,
  CELLS,
  CLEARED,
  CONTAINERS,
  CUT,
  DECK,
  DREAD_AT,
  FILL,
  FLOOR,
  HANGAR,
  PACKS,
  PAINTS,
  PLANTS,
  RED_AT,
  STACKS,
  WALLS,
} from './data';

type Vec3 = [number, number, number];

/** Whether a box is in the part of the plain map that goes. */
export const cleared = ({ min, max }: Pick<Brush, 'min' | 'max'>): boolean => {
  const [x, z] = [(min[0] + max[0]) / 2, (min[2] + max[2]) / 2];
  const [x0, z0, x1, z1] = CLEARED;
  return x > x0 && z > z0 && x < x1 && z < z1 && max[1] !== DECK;
};

const box = (
  x0: number,
  y0: number,
  z0: number,
  x1: number,
  y1: number,
  z1: number,
  top: number = TEX.CONCRETE,
  side = top,
): Brush => ({ min: [x0, y0, z0], max: [x1, y1, z1], top, side });

/** A bound (Brush.sheer): no body gets over it nor holds on it, no chain either. The covers too: from their tops it could not reach a red. */
const bound = (b: Brush): Brush => ({ ...b, slick: true, sheer: true });
/** The same, drawn by client/yard/. */
const ghost = (b: Brush): Brush => ({ ...bound(b), ghost: true });

const [X0, Z0, X1, Z1] = FLOOR;
const { back, bay, inner, lintel, top, towers, shoulder } = HANGAR;
const [B0, B1] = bay;
const [T0, T1] = towers;
/** Where the walls' and covers' boxes start, under the floor. */
const LOW = DECK - 1;

const hangar: Brush[] = [
  box(26, BASE, back, T0, shoulder, Z0),
  box(T0, BASE, back, B0, top, Z0),
  box(B1, BASE, back, T1, top, Z0),
  box(T1, BASE, back, 70, shoulder, Z0),
  box(B0, BASE, back, B1, top, inner),
  box(B0, BASE, inner, B1, DECK, Z0),
  box(B0, lintel, inner, B1, top, Z0),
].map(bound);

const [PT, PH] = WALLS.parapet;
const walls: Brush[] = [
  ghost(box(B0, LOW, Z0 - BARRIER.thick, B1, BARRIER.top, Z0)),
  // The open sides' parapets, the city over them.
  bound(box(X1, LOW, Z0, X1 + PT, PH, Z1)),
  bound(box(X0 - PT, LOW, 106, X0, PH, 134)),
  // Along the Spine's towers, and along Midtown's face and past its ends.
  bound(box(26, LOW, Z0, X0, WALLS.spine, 106)),
  bound(box(26, LOW, 134, X0, WALLS.spine, Z1)),
  bound(box(26, LOW, Z1, 32, WALLS.south, 141)),
  bound(box(32, LOW, Z1, 64, WALLS.south, 140)),
  bound(box(64, LOW, Z1, 70, WALLS.south, 141)),
];

/** The four corners' boxes, each a stair in plan along the slant. */
const corners: Brush[] = [0, 1].flatMap(i =>
  [0, 1].flatMap(j =>
    Array.from({ length: CUT.steps }, (_, k) => {
      const s = CUT.by / CUT.steps;
      const [w, a, b] = [CUT.by - k * s, k * s, (k + 1) * s];
      const [x0, x1] = i ? [X1 - w, X1] : [X0, X0 + w];
      const [z0, z1] = j ? [Z1 - b, Z1 - a] : [Z0 + a, Z0 + b];
      return ghost(box(x0, LOW, z0, x1, CUT.top, z1, TEX.STEEL));
    }),
  ),
);

const cover = ([x0, z0, x1, z1, h]: readonly number[], t: number, side = t): Brush =>
  box(x0, DECK, z0, x1, DECK + h, z1, t, side);
const covers: Brush[] = [
  ...BLASTS.map(c => ghost(cover(c, TEX.CONCRETE))),
  ...CONTAINERS.map(c => ghost(cover(c, TEX.STEEL))),
  ...STACKS.map(c => ghost(cover(c, TEX.STEEL))),
  // Highline's own plant (client/highline/plant.ts isPlant()).
  ...PLANTS.map(c => bound(cover(c, TEX.STEEL, TEX.CONCRETE))),
];

const on = ([x, z]: readonly [number, number]): Vec3 => [x, DECK, z];
/** Facing -z, toward it, and +z, toward red. */
const [NORTH, SOUTH] = [0, Math.PI];

/** Red's racks along the wall either side of where it comes in; blue's, their mirrors, either side of the bay. */
const RACKS: [keyof TeamDef, number][] = [
  ['rack', 32],
  ['blade', 34.5],
  ['rifle', 37],
  ['rail', 57.5],
  ['flak', 60],
  ['rocket', 62.5],
];
const racks = (z: number) => Object.fromEntries(RACKS.map(([k, x]) => [k, on([x, z])]));

const RED: TeamDef = {
  base: on([47, 138]),
  spawns: RED_AT.map((p): Spawn => [...on(p), NORTH]),
  ...racks(138.3),
};
const BLUE: TeamDef = {
  base: on([47, 103.5]),
  spawns: [0, -3, 3, 6].map((x): Spawn => [...on([DREAD_AT[0] + x, 104.5]), SOUTH]),
  ...racks(101.2),
};

export const YARD: WorldDef = {
  ...HIGHLINE,
  tag: 'Rooftops · the Dreadnought’s yard',
  lore: 'The Terrans walled in the plaza where the three routes meet and built a hangar over it. The bay stands open: what they kept there has walked out to meet whoever comes for the roofs.',
  brushes: [
    // No chain holds on the towers round it either: from their tops a red would be out of the fight.
    ...HIGHLINE.brushes.filter(b => !cleared(b)).map(b => ({ ...b, slick: true })),
    ...FILL.map(([x0, z0, x1, z1, y0]) => box(x0, y0, z0, x1, DECK, z1)),
    ...hangar,
    ...walls,
    ...corners,
    ...covers,
  ],
  tints: Object.values(PAINTS),
  teams: [RED, BLUE],
  packs: PACKS.map(on),
  ammo: AMMO.map(on),
  cells: CELLS.map(on),
  vests: [],
  furies: [],
  plates: [],
  yard: true,
};
