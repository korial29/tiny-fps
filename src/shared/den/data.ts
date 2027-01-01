// The Jarl's den in numbers (docs/JARL.md, "The den"; the user, 2026-12-25: his fight takes place in
// a closed part of Landfall, so that the capital keeps its identity): blue's camp, the Krigare's,
// fenced in. Metres, y up, Landfall's own frame: the sea is at low x, the forest at high x, blue's
// headland at low z, the wreck past high z. Red comes in at the gate (high z) and faces -z.
import type { Vec3 } from '../beach/constants';

type Quad = readonly [x0: number, z0: number, x1: number, z1: number];

/** The floor inside the fence: its inner faces. */
export const FLOOR: Quad = [40, 15, 82, 57];

/** What of the hand-made map goes: every piece and box whose middle is in it (blue's camp, its scrap). */
export const CLEARED: Quad = [37, 20, 85, 61];

/**
 * The fence, a side each: its thickness out from FLOOR and how high it stands over y 0. North (his
 * side) and east (the forest) a palisade; west a low burning barricade, the sea over it; south a lower
 * palisade, the wreck over it, and in its middle the gate red came by, shut by burning wreckage.
 */
export const FENCE = { thick: 2, north: 6, east: 6.4, west: 2.6, south: 4.9, gate: 3.5 } as const;
/** The gate's middle and half its width, along x. */
export const GATE = { x: 61, half: 5 } as const;

/**
 * The granite in the fence's four corners (beach/rocks.ts blockOf()'s form: x, z, radius, height,
 * seed), each cutting its corner aslant: no square corner for a body to be held in.
 */
export const CORNERS: readonly number[][] = [
  [41.4, 16.4, 5.2, 6.2, 38],
  [81.4, 15.6, 5.8, 7, 80],
  [40.6, 56.4, 6.4, 4.6, 103],
  [81.4, 56.4, 5.8, 5.4, 143],
];

/** The two boulders among the covers, in the same form. */
export const BOULDERS: readonly number[][] = [
  [48.8, 37.6, 2.5, 4.2, 23],
  [73.8, 36.4, 2.5, 4, 61],
];

/** The two carved totems: x, z and which way each looks (a player's yaw: toward the floor's middle). */
export const TOTEMS: readonly (readonly [x: number, z: number, yaw: number])[] = [
  [51.6, 25.2, -2.45],
  [71.2, 24.4, 2.4],
];
/** A totem's half width and its height over the sand. */
export const TOTEM = { r: 1.1, tall: 5.2 } as const;

/** The wreck's two pieces among the covers: x0, z0, x1, z1 and how far each stands over the sand. */
export const CASE: readonly [...Quad, number] = [49.6, 46.6, 54.8, 49.2, 2.9];
export const SLAB: readonly [...Quad, number] = [67.2, 47, 72.6, 47.5, 2.9];

/** The great fire, in the fence behind him: its middle and the radius of its ring of stones. */
export const PYRE = { x: 66.5, z: 12, r: 3 } as const;

/** Where he stands as the fight starts, and where red does: 27.5 m apart, the way between them clear. */
export const JARL_AT: readonly [x: number, z: number] = [61, 26.5];
export const RED_AT: readonly (readonly [x: number, z: number])[] = [
  [61, 54],
  [58, 54.4],
  [64, 54.4],
  [66.8, 54],
];

/** Where the guards he sends first wait for his order, either side of him, each with a clear way to red. */
export const GUARDS_AT: readonly (readonly [x: number, z: number])[] = [
  [57.6, 25.2],
  [64.4, 25.2],
  [55, 27.4],
  [67, 27.4],
];

/** Pick-ups, x and z: health and ammunition by turns behind the covers and along the fence. */
export const PACKS: readonly (readonly [number, number])[] = [
  [45, 30],
  [78, 43],
  [61, 17.5],
];
export const AMMO: readonly (readonly [number, number])[] = [
  [44.5, 44],
  [77.5, 30],
  [52, 53],
  [71, 52],
];
export const CELLS: readonly (readonly [number, number])[] = [
  [52, 18.5],
  [73.5, 53.5],
];

/** A point of the floor: x and z at the height `y` gives there. */
export const at = (
  [x, z]: readonly [number, number],
  y: (x: number, z: number) => number,
): Vec3 => [x, y(x, z), z];
