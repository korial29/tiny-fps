// Test helpers for the landing (assault/): the arena slab with the landing's places, so that the
// rules run with no real map (the map is #962).
import type { AssaultDef, Seat, WireRun } from '../src/shared/assault/types';
import type { WorldDef } from '../src/shared/world';
import { ARENA } from './room';

/** A fallen bunker's forward spawn at z, facing east (up the hill): three seats behind it. */
const FORWARD = (z: number): Seat[] => [-2, 0, 2].map((dz): Seat => [22, 1, z + dz, -Math.PI / 2]);

/**
 * Three lanes on the slab's west, two bunkers in the middle, the summit and the rear to the east.
 * Each bunker's gun faces the sea (west, yaw +π/2) a gunner's shoulder high (GUN_UP) over the slab.
 */
export const LANDING: AssaultDef = {
  barges: [-30, 0, 30].map(z => ({ from: [-90, 1, z], to: [-40, 1, z] })),
  bunkers: [
    {
      zone: { at: [20, 1, -30], r: 5 },
      gun: [20, 2.4, -30, Math.PI / 2],
      door: [24, 1, -30],
      forward: FORWARD(-30),
    },
    {
      zone: { at: [20, 1, 30], r: 5 },
      gun: [20, 2.4, 30, Math.PI / 2],
      door: [24, 1, 30],
      forward: FORWARD(30),
    },
  ],
  summit: { at: [60, 1, 0], r: 6 },
  rear: [
    [85, 1, -4, Math.PI / 2],
    [85, 1, 4, Math.PI / 2],
  ],
  gullies: [-30, 0, 30].map(z => [0, 1, z]),
  shells: [-40, -50, 40, 50],
};

/** The arena with the landing's places. */
export const BEACHHEAD: WorldDef = { ...ARENA, assault: LANDING };

/**
 * Three runs of wire on the slab: one square across the way up from the first lane's grounding (red's
 * first barge lands at x -40, z -30), too high for a jump, one along x, one slanting whose ground line rises 0.5 m.
 */
export const WIRES: readonly WireRun[] = [
  { a: [-32, 1, -40], b: [-32, 1, -20], half: 1, high: 2.5 },
  { a: [-10, 1, 20], b: [10, 1, 20], half: 0.8, high: 1 },
  { a: [40, 1, -10], b: [50, 1.5, 0], half: 1, high: 1 },
];

/** The arena's landing with its wire. */
export const WIRED: WorldDef = { ...BEACHHEAD, assault: { ...LANDING, wires: WIRES } };

/** The arena's landing with an open nest beside each bunker, 12 m further out, its gun as the bunkers'. */
export const NESTED: WorldDef = {
  ...BEACHHEAD,
  assault: {
    ...LANDING,
    nests: [-42, 42].map((z, of) => ({ of, gun: [20, 2.4, z, Math.PI / 2], door: [25, 1, z] })),
  },
};
