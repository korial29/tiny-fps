// Test helper: the beach's built world, its brushes and the red player, shared by the LANDFALL tests in src/shared/beach/.
import { Sim } from './pilot';
import { go, mirror } from './routes';
import type { Leg } from './routes';
import { BEACH, DEPTH, EDGE, LAYOUT, ZED, walked, walkedIn } from '../src/shared/beach';
import { PLAYER_R } from '../src/shared/constants/core';
import { spawn } from '../src/shared/physics';
import { TEAM } from '../src/shared/types';
import type { PlayerState } from '../src/shared/types';
import { build } from '../src/shared/world';
import type { Brush } from '../src/shared/world';

export const world = build(BEACH);
export const relief = world.relief!;
export const { brushes, teams } = BEACH;
/** The boxes of the wreck, the debris and the camps, told by LAYOUT.pieces: ghosts, since hulk.ts draws the ship on them. */
export const solid = brushes.filter(b =>
  LAYOUT.pieces.some(
    p => p.min.every((v, k) => v === b.min[k]) && p.max.every((v, k) => v === b.max[k]),
  ),
);
export const MID = ZED / 2;
export const same = (a: Brush, b: Brush) =>
  [0, 1, 2].every(
    k => Math.abs(a.min[k] - b.min[k]) < 1e-9 && Math.abs(a.max[k] - b.max[k]) < 1e-9,
  ) &&
  a.top === b.top &&
  a.side === b.side &&
  !a.ghost === !b.ghost;
export const meets = (b: Brush, x: number, y: number, z: number, h: number) =>
  b.min[0] < x + PLAYER_R &&
  b.max[0] > x - PLAYER_R &&
  b.min[2] < z + PLAYER_R &&
  b.max[2] > z - PLAYER_R &&
  b.min[1] < y + h &&
  b.max[1] > y + 1e-6;
export const pieces = (kind: string, red = true) =>
  LAYOUT.pieces.filter(p => p.kind === kind && (!red || p.min[2] + p.max[2] >= ZED));

/** Red's player on its spawn n. */
export const red = (n = 4) => new Sim(spawn(0, world, n, TEAM.RED), world);
/** A run over the sand to a point, to end on the ground there. */
export const g = (x: number, z: number, sprint = true): Leg => go(x, z, walked(x, z), sprint);
export const blue = (l: Leg[]) => l.map(q => mirror(q, ZED));
/** Out by the legs to the centre line, then on by their mirror, backwards, into blue's half. */
export const across = (l: Leg[]) => [...l, ...blue(l.slice(0, -1).reverse())];
export const inArea = (p: PlayerState) =>
  // Past the first palms only on the forest's paths and in its glade (beach/forest.ts).
  (p.x < EDGE.east + 1e-3 || walkedIn(p.x, p.z)) &&
  // Out at sea a swimmer goes as far as the relief's bound, the ellipse nobody crosses.
  ((p.x - BEACH.relief!.bound[0]) / BEACH.relief!.bound[2]) ** 2 +
    ((p.z - BEACH.relief!.bound[1]) / BEACH.relief!.bound[3]) ** 2 <=
    1 + 1e-6 &&
  p.z > EDGE.cape - 1e-3 &&
  p.z < ZED - EDGE.cape + 1e-3 &&
  p.y >= DEPTH - 1e-3;

/** The high road, red's half: up the wing from the spawn to the fairing's ledge, a stride over each break. */
export const WING_UP = [
  g(66, 224),
  g(62, 185),
  g(55, 180),
  go(55, 173.3, 1.45),
  go(55.5, 161.7, 3),
  go(55.5, 148.9, 6.6),
  go(62, 137, 8.5),
];
/** And down it from the ledge to the sand. */
export const WING_DOWN = [
  go(55.5, 147.4, 6.4, false),
  go(55.5, 160.2, 3.2),
  go(55, 173.3, 1.45),
  g(55, 181),
  g(62, 185),
];
/** From the ledge through the tear into the gallery, to the centre line. */
export const GALLERY = [go(67.5, 133.5, 8.5), go(67.5, MID, 8.5)];
/** The whole of it: red's wing, the gallery, blue's wing. */
export const HIGH = [...WING_UP, ...GALLERY, ...blue([GALLERY[0], go(62, 136, 8.5), ...WING_DOWN])];
