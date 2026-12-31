// The way out under the open sky (docs/CAVES.md, The way out; the user, 2026-12-29: "an outdoor passage before arriving in the
// clearing"): the jungle gorge he walks from the caves' mouth, and the clearing at its end. What stands in the clearing, the
// ship, its scene and its light are placed from the clearing's middle, GLADE: to move it, move that and the gorge's end.
import type { Block, Point } from './map.data';

/** The clearing's middle, on the plan. */
export const GLADE = [89, 52] as const;
/** The floor of the clearing and of the caves' mouth. */
export const GROUND = 35;
/** A place on the plan so many metres east and south of the clearing's middle. */
export const inClearing = (east: number, south: number): readonly [x: number, z: number] => [
  GLADE[0] + east,
  GLADE[1] + south,
];

/**
 * The gorge, open to the sky, from the canyon's mouth to the clearing: 118 m, 14 s of a marine's sprint and 20 of his run. Up
 * over a narrow crest, down to a wide hollow where water stands, up again to a last bend under a bridge of rock: until there
 * neither the clearing nor the ship's place is seen. Its cliffs are 7.75 m high at the least, more than anybody climbs.
 */
export const GORGE: readonly Point[] = [
  [18, 51.6, 35, 4.6, 9],
  [31, 51, 35, 3.9, 9],
  [37, 42, 35.5, 4.8, 9],
  [34, 30, 36.25, 3.1, 9],
  [38, 18, 35.5, 4.6, 9],
  [50, 12, 34.5, 5.6, 9],
  [61, 18, 33.75, 4.4, 9],
  [62, 30, 33.75, 3.3, 9],
  [55, 40, 34.5, 4.6, 9],
  [56, 52, 35, 4, 9],
  [68, 54, 35, 3.5, 9],
];
/** From this share of its half width out its floor is a step higher, unevenly: the foot of its cliffs. */
export const BANK = 0.74;

/**
 * Two clefts in the clearing's cliffs, north and south of the open ground inside its entrance: short, each round a corner of
 * its own, for whoever comes out of them.
 */
export const CLEFTS: Record<'north' | 'south', readonly Point[]> = {
  north: [
    [...inClearing(-9, -13), GROUND, 2.6, 9],
    [...inClearing(-9.4, -18.6), GROUND, 2, 9],
    [...inClearing(-13.4, -22.6), GROUND, 1.7, 9],
  ],
  south: [
    [...inClearing(-7.4, 14), GROUND, 2.6, 9],
    [...inClearing(-7, 18.4), GROUND, 2, 9],
    [...inClearing(-2.6, 21.6), GROUND, 1.7, 9],
  ],
};

/** The open ground inside the clearing's entrance, flat and bare: a scene and the fight are staged there (the user, 2026-12-29). */
export const STAGE = { at: inClearing(-9.5, 1), r: 7 } as const;

/** A bridge of rock over the gorge: its middle, the way he goes under it, half its length that way, its underside in the middle and how much lower it is at the cliffs, `wide` m off. */
export const ARCH = {
  at: [61.4, 52.9],
  way: 0.165,
  half: 1.9,
  under: 40.5,
  drop: 2.2,
  wide: 4,
} as const;

/** The rocks in the gorge, off his line. */
export const GORGE_ROCKS: readonly Block[] = [
  { at: [28.4, 53.6], r: [1.2, 0.9], top: 36, slope: 0.5 },
  { at: [40.2, 43.4], r: [1.4, 1.7], top: 36.75, slope: 0.75 },
  { at: [35, 19.4], r: [1.3, 1.5], top: 36.75, slope: 0.5 },
  { at: [50.6, 8.4], r: [2, 1.4], top: 36, slope: 0.75 },
  { at: [57, 19], r: [1.2, 0.9], top: 34.75, slope: 0.5 },
  { at: [51.8, 41.6], r: [1.3, 1.6], top: 36, slope: 0.75 },
];

/** A rock of the clearing: its summit `top`, `peak` m off its middle, its sides down to a rim `foot` m high. */
export interface Crag extends Block {
  foot: number;
  peak: readonly [east: number, south: number];
}
/**
 * The clearing's rocks, off the run to the ship and its view. The clearing is a fight against four to six guards (the user,
 * 2026-12-29): cover round its open ground, 5 to 9 m apart, off the ship's place, its ramp and its way in.
 * Nobody gets on one (the user, 2026-12-31: "you can climb on a rock of the scenery and kill everyone without doing anything";
 * "make them higher"; 1 to 2.25 m before). No height under the cliffs' 9 m stops who goes from wall to wall, so they are bounds to a
 * body (Brush.sheer and slick, layout.ts): no hold, no wall-run, no way over. Shots and sight have their real shape. At
 * 4.5 to 6 m a leap seldom meets the bound over their tops.
 */
export const CRAGS: readonly Crag[] = [
  { at: inClearing(-5.5, -13.6), r: [2.2, 1.7], top: GROUND + 5.75, foot: 1.5, peak: [0.7, -0.4] },
  { at: inClearing(-12.2, 9.7), r: [1.8, 1.4], top: GROUND + 4.75, foot: 1.25, peak: [-0.6, 0.3] },
  { at: inClearing(-18, 7.5), r: [1.4, 1.5], top: GROUND + 5.25, foot: 2, peak: [-0.3, 0.6] },
  { at: inClearing(9.3, 13.4), r: [1.9, 1.5], top: GROUND + 5, foot: 1.5, peak: [0.7, 0.4] },
  { at: inClearing(14.8, 10.3), r: [2.3, 1.8], top: GROUND + 6, foot: 1.5, peak: [0.5, 0.7] },
  { at: inClearing(7.6, -12.8), r: [1.4, 1.3], top: GROUND + 4.5, foot: 1.25, peak: [-0.4, -0.3] },
  { at: inClearing(18.6, -5.6), r: [1.3, 1.5], top: GROUND + 4.75, foot: 1.75, peak: [0.4, -0.4] },
  { at: inClearing(18.8, 6.2), r: [1.4, 1.4], top: GROUND + 5.5, foot: 1.5, peak: [0.5, 0.2] },
  { at: inClearing(18.9, 0.6), r: [1.5, 2], top: GROUND + 4.5, foot: 1.25, peak: [0.1, 0.9] },
  { at: inClearing(-17.9, -4.8), r: [1.8, 1.6], top: GROUND + 5.5, foot: 1.5, peak: [-0.7, -0.2] },
  { at: inClearing(2.6, -11.8), r: [2, 1.6], top: GROUND + 5.25, foot: 1.25, peak: [0.7, -0.4] },
  { at: inClearing(-2.4, 9.2), r: [1.8, 1.3], top: GROUND + 4.5, foot: 1.25, peak: [-0.6, 0.1] },
  { at: inClearing(15.2, -11.5), r: [2.4, 2], top: GROUND + 5.75, foot: 1.5, peak: [0.6, -0.8] },
  // Smaller blocks against two of them.
  { at: inClearing(12.7, -12.7), r: [1.2, 1.1], top: GROUND + 2.75, foot: 1.25, peak: [0.2, -0.3] },
  { at: inClearing(10.9, 14.6), r: [1.1, 1], top: GROUND + 2.5, foot: 1.25, peak: [0.2, 0.2] },
];
export const ROCKS: readonly Block[] = [...GORGE_ROCKS, ...CRAGS];

/**
 * The fallen trunks: their middle, their underside's height there, the way they lie (radians from x to z), their length and
 * radius, and metres they rise a metre along.
 */
export interface Trunk {
  at: readonly [x: number, z: number];
  y: number;
  way: number;
  len: number;
  r: number;
  up?: number;
}
export const TRUNKS: readonly Trunk[] = [
  // Across the gorge from its south foot to a hold in its north cliff: he walks under its high end, or leaps its low one.
  { at: [43.6, 15.2], y: 37.1, way: -2.03, len: 13.8, r: 0.55, up: 0.35 },
  // Half across, before the last climb: to leap or to go round.
  { at: [57.2, 34.6], y: 34, way: 0.62, len: 5.6, r: 0.36 },
  { at: inClearing(-11.4, -9.4), y: GROUND, way: -0.42, len: 7, r: 0.58 },
  { at: inClearing(3.6, 13), y: GROUND, way: 0.2, len: 8, r: 0.58 },
];

/** The water that stands in the gorge's hollow, one pool into the next: where, about how wide, the way it is long. */
export const TRICKLE: readonly (readonly [x: number, z: number, r: number, long: number])[] = [
  [53.4, 13.4, 0.8, 0.5],
  [55.6, 15, 1, 0.6],
  [58, 16, 1.1, 0.5],
  [60.2, 17.6, 1.2, 0.9],
  [61.4, 20, 1.2, 1.3],
  [61.2, 22.4, 1.1, 1.7],
  [61.9, 24.8, 1.1, 1.4],
  [62.4, 27.2, 1, 1.5],
  [62, 29.6, 1, 1.9],
  [60.8, 31.6, 0.8, 2.2],
];
