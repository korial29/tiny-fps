// The Jarl's den (docs/JARL.md; maps.ts DENS): Landfall in his fight. The hand-made map with blue's
// camp cleared and fenced in (data.ts): a fence nobody gets over, six covers taller than a man, no
// buggy, no water inside. Everything round it stays as it is, the wreck, the sea, the forest: only
// the plain map's boxes in CLEARED go, and the den's come after them. No DOM, no Node API.
import { ghost, box, lay, type Part } from '../beach/boxes';
import { METAL, ORANGE, STONE, WOOD } from '../beach/constants';
import { walked } from '../beach/ground';
import { BEACH } from '../beach/level';
import { massed } from '../beach/rocks';
import type { Brush, Spawn, TeamDef, WorldDef } from '../world';
import {
  AMMO,
  BOULDERS,
  CASE,
  CELLS,
  CLEARED,
  CORNERS,
  FENCE,
  FLOOR,
  GATE,
  JARL_AT,
  PACKS,
  RED_AT,
  SLAB,
  TOTEM,
  TOTEMS,
  at,
} from './data';

/** Whether a box's middle is in the part of the plain map that goes. */
export const cleared = ({ min, max }: Pick<Brush, 'min' | 'max'>): boolean => {
  const [x, z] = [(min[0] + max[0]) / 2, (min[2] + max[2]) / 2];
  return x > CLEARED[0] && z > CLEARED[1] && x < CLEARED[2] && z < CLEARED[3];
};

/** A bound (Brush.sheer): no body gets over it nor holds on it, no chain either. The covers too: from their tops he could not reach a red. */
const bound = (b: Brush): Brush => ({ ...ghost(b), slick: true, sheer: true });

const [X0, Z0, X1, Z1] = FLOOR;
const { thick: T, north, east, west, south, gate } = FENCE;
const FENCES: Brush[] = [
  box(X0 - T, -2, Z0 - T, X1 + T, north, Z0, WOOD),
  box(X1, -2, Z0, X1 + T, east, Z1, WOOD),
  box(X0 - T, -2, Z0, X0, west, Z1, WOOD),
  box(X0 - T, -2, Z1, GATE.x - GATE.half, south, Z1 + T, WOOD),
  box(GATE.x - GATE.half, -2, Z1, GATE.x + GATE.half, gate, Z1 + T, WOOD),
  box(GATE.x + GATE.half, -2, Z1, X1 + T, south, Z1 + T, WOOD),
].map(bound);

/** A rock's boxes: those inside the fence, or all of a boulder's. */
const rocks = (list: readonly number[][]): Brush[] =>
  list.flatMap(([x, z, R, H, s]) =>
    massed(x, z, R, H, s, Infinity)
      .filter(p => p[3] > X0 && p[0] < X1 && p[5] > Z0 && p[2] < Z1)
      .map(([x0, y0, z0, x1, y1, z1]) => bound(box(x0, y0, z0, x1, y1, z1, STONE))),
  );

/** A totem's round trunk: three boxes crossed, an eight-sided plan. */
const totem = ([x, z]: readonly number[]): Brush[] => {
  const { r, tall } = TOTEM;
  const y = walked(x, z);
  return [
    [r, 0.42 * r],
    [0.78 * r, 0.78 * r],
    [0.42 * r, r],
  ].map(([a, b]) => bound(box(x - a, y - 1, z - b, x + a, y + tall, z + b, WOOD)));
};

const scrap = (
  kind: string,
  [x0, z0, x1, z1, h]: readonly number[],
  tint?: typeof ORANGE,
): Part => {
  const p = lay(kind, x0, z0, x1, z1, h, METAL, tint);
  return { ...p, brush: bound(p.brush) };
};
/** The wreck's pieces standing as covers: drawn as the beach's others (client/hulk/debris.ts). */
export const SCRAP: Part[] = [scrap('container', CASE, ORANGE), scrap('panel', SLAB)];

const on = (p: readonly [number, number]) => at(p, walked);
/** Facing -z, toward him, and +z, toward red. */
const [NORTH, SOUTH] = [0, Math.PI];

/** Red's racks along the fence either side of the gate; his side's, their mirrors, by the north fence. */
const RACKS: [keyof TeamDef, number][] = [
  ['rack', 48.6],
  ['blade', 50.8],
  ['rifle', 53],
  ['rail', 69],
  ['flak', 71.2],
  ['rocket', 73.4],
];
const racks = (z: number) => Object.fromEntries(RACKS.map(([k, x]) => [k, on([x, z])]));

const RED: TeamDef = {
  base: on([61, 54.5]),
  spawns: RED_AT.map((p): Spawn => [...on(p), NORTH]),
  ...racks(55.6),
};
const BLUE: TeamDef = {
  base: on([61, 20]),
  spawns: [0, -3, 3, 6].map((x): Spawn => [...on([JARL_AT[0] + x, 21]), SOUTH]),
  ...racks(16.4),
};

export const DEN: WorldDef = {
  ...BEACH,
  tag: 'Beach · the Jarl’s den',
  lore: 'The Krigare walled off the end of the beach with steel plate and what the wreck gave them. Inside, by the burning reactor, their Jarl waits for whoever comes to take the cove.',
  brushes: [
    ...BEACH.brushes.filter(b => !cleared(b)),
    ...FENCES,
    ...rocks(CORNERS),
    ...rocks(BOULDERS),
    ...TOTEMS.flatMap(totem),
    ...SCRAP.map(p => p.brush),
  ],
  teams: [RED, BLUE],
  packs: PACKS.map(on),
  ammo: AMMO.map(on),
  cells: CELLS.map(on),
  vests: [],
  furies: [],
  plates: [],
  rovers: undefined,
  drives: undefined,
  // The bunker in the forest is out of reach and out of sight: neither its console nor its rooms.
  station: undefined,
  den: true,
};
