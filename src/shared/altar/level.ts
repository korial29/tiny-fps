// Kazehime's arena (docs/KAZEHIME.md; maps.ts DENS): a placeholder, a flat closed room with covers in
// Seraphfall's light, until the level designer gives her a closed part of the map. No DOM, no Node API.
import { SERAPH } from '../seraph';
import { TEX } from '../types';
import type { Brush, Spawn, TeamDef, WorldDef } from '../world';
import { ALTAR_AT, COVERS, DECK, FLOOR, RED_AT, WALL } from './data';

type Vec3 = [number, number, number];
const [X0, Z0, X1, Z1] = FLOOR;
const LOW = DECK - 1;

const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Brush => ({
  min: [x0, y0, z0],
  max: [x1, y1, z1],
  top: TEX.CONCRETE,
  side: TEX.CONCRETE,
});
/** A bound (Brush.sheer): no body gets over it nor holds on it, no chain either. */
const bound = (b: Brush): Brush => ({ ...b, slick: true, sheer: true });

const T = WALL.thick;
const H = DECK + WALL.top;
const brushes: Brush[] = [
  box(X0 - T, LOW, Z0 - T, X1 + T, DECK, Z1 + T),
  bound(box(X0 - T, LOW, Z0 - T, X1 + T, H, Z0)),
  bound(box(X0 - T, LOW, Z1, X1 + T, H, Z1 + T)),
  bound(box(X0 - T, LOW, Z0, X0, H, Z1)),
  bound(box(X1, LOW, Z0, X1 + T, H, Z1)),
  ...COVERS.map(([x0, z0, x1, z1, h]) => bound(box(x0, DECK, z0, x1, DECK + h, z1))),
];

const on = (x: number, z: number): Vec3 => [x, DECK, z];
/** Facing -z, toward her, and +z, toward red. */
const [NORTH, SOUTH] = [0, Math.PI];

/** Red's racks along the wall behind it, near its spawns: who comes back arms himself before the storm hurts him; blue's their mirrors. */
const RACKS: [keyof TeamDef, number][] = [
  ['rack', -4.5],
  ['blade', -7],
  ['rifle', -9.5],
  ['rail', 4.5],
  ['flak', 7],
  ['rocket', 9.5],
];
const racks = (z: number) => Object.fromEntries(RACKS.map(([k, x]) => [k, on(x, z)]));

const RED: TeamDef = {
  base: on(0, 17),
  spawns: RED_AT.map(([x, z]): Spawn => [x, DECK, z, NORTH]),
  ...racks(20.8),
};
const BLUE: TeamDef = {
  base: on(0, -20),
  spawns: [-4, -1.5, 1.5, 4].map((x): Spawn => [ALTAR_AT[0] + x, DECK, -20.5, SOUTH]),
  ...racks(-20.8),
};

const both = (x: number, z: number): Vec3[] => [on(x, z), on(-x, z)];

export const ALTAR: WorldDef = {
  ...SERAPH,
  tag: 'The altar of the wind',
  lore: 'The Hyoko raised an altar in the ruined nave and called the wind down to it. It answered.',
  brushes,
  teams: [RED, BLUE],
  packs: [...both(20, 9), ...both(20, -14)],
  // The eye passes over the middle: the ammunition is there.
  ammo: [...both(4, 5), ...both(12, -3)],
  cells: both(6, -20),
  vests: [],
  furies: [],
  plates: [],
  rankPlates: [],
  fires: [],
  floor: DECK - 40,
  altar: true,
};
