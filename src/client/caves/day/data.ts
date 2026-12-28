// The daylight's own (the user, 2026-12-28: he looks for the surface): what grows as it nears, its shafts through the
// rock, and the canyon he comes out in. Drawn only; metres.
import { HALLS, HOLES } from '../../../shared/caves/map.data';
import type { Vec3 } from '../../mesh';

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const { shaft, canyon } = HALLS;

/** How near the daylight a place is, 0 to 1: up the great shaft, then along the last way, whole in the canyon. */
export const dayOf = ([x, y, z]: Vec3): number => {
  if (y > 33.4) {
    const [dx, dz] = [
      Math.max(0, Math.abs(x - canyon.at[0]) - canyon.r[0]),
      Math.max(0, Math.abs(z - canyon.at[1]) - canyon.r[1]),
    ];
    return Math.max(0.35, clamp(1.15 - Math.hypot(dx, dz) / 26));
  }
  const inShaft =
    Math.abs(x - shaft.at[0]) < shaft.r[0] + 1 && Math.abs(z - shaft.at[1]) < shaft.r[1] + 1;
  return inShaft && y > 19 ? 0.12 + 0.5 * clamp((y - 20) / 14) : 0;
};

/** The moss of the rock at a daylight of 1 (rock/glsl.ts, 0 to 1). */
export const GREEN = 0.62;
/** A leaf's colour in the open. */
export const LEAF: Vec3 = [0.12, 0.25, 0.06];

/**
 * A shaft of light: through the hole's middle `top`, its radius, down to the height `foot`; how many beams in it and
 * how strong. The sun's own way, but for where it would miss what it must show.
 */
export interface Shaft {
  top: Vec3;
  r: number;
  foot: number;
  way: Vec3;
  beams: number;
  power: number;
}
const [pit, sky] = HOLES;
export const SHAFTS: readonly Shaft[] = [
  { top: [pit.at[0], 13, pit.at[1]], r: 2, foot: 0, way: [0.3, -1, -0.2], beams: 6, power: 0.5 },
  {
    top: [sky.at[0], 42, sky.at[1]],
    r: 3.4,
    foot: 20,
    way: [0.3, -1, -0.24],
    beams: 10,
    power: 0.6,
  },
  // Into the mouth of the last way, from the canyon over it.
  { top: [-4, 43, 48], r: 1.8, foot: 35, way: [-0.4, -1, -0.15], beams: 5, power: 0.5 },
];
/** Their layer (glsl.ts RAY_GLSL), under the stream's (rock/data.ts STREAM), their colour, and metres from the eye where they are gone and whole. */
export const RAY = { layer: -7, color: [1, 0.86, 0.6], near: [1.2, 6] } as const;

/** Where the shuttle comes down: the exit's goal (shared/caves/places.ts), its beacons' ring, and the mast that calls it, by the wall. */
export const PAD = { at: [11, 35, 52] as Vec3, r: 3, lamps: 6, mast: [10.4, 35, 47.7] as Vec3 };

/** Lumps on the corner of the last way's mouth, a bare edge without them: where, and their size. */
export const MOUTH: readonly (readonly [x: number, y: number, z: number, r: number])[] = [
  [-3.2, 35, 45.9, 0.6],
  [-3.3, 36, 45.7, 0.55],
  [-3.1, 37, 45.8, 0.62],
  [-3.3, 38.3, 45.8, 0.6],
  [-3.1, 39.6, 45.9, 0.75],
  [-3.5, 41.2, 46.1, 0.85],
];

/** The rocks over the canyon's rim: rings of them, how many, metres past the rim, their size. */
export const RIM_ROCKS = [
  { n: 30, off: 0.1, up: 43.1, size: [1.3, 1.5], tall: 0.9 },
  { n: 15, off: 7, up: 44, size: [2.2, 2.6], tall: 1.5 },
  { n: 9, off: 17, up: 44, size: [3.6, 3], tall: 2.6 },
] as const;

/**
 * The sky over the canyon and the shaft's hole, a dome that glows: its middle, its radius, how low it goes (degrees
 * up), its rows and columns, its colours from the rim up, its clouds' lit and shaded ones, and the way to its sun.
 */
export const SKY = {
  at: [5, 34, 44] as Vec3,
  r: 92,
  low: 8,
  rows: 22,
  cols: 72,
  rim: [1, 0.86, 0.66] as Vec3,
  mid: [0.42, 0.68, 0.98] as Vec3,
  top: [0.13, 0.34, 0.8] as Vec3,
  lit: [1.35, 1.28, 1.12] as Vec3,
  shade: [0.7, 0.72, 0.84] as Vec3,
  sun: [-0.72, 0.62, 0.3] as Vec3,
} as const;

/** The day's own lights in the canyon, on as he nears it (dayOf()): the open sky's from its middle, the sun's from over its rim. */
export const DAYLIGHTS: readonly { p: Vec3; range: number; color: Vec3 }[] = [
  { p: [4, 41.5, 52], range: 24, color: [0.85, 1, 1.2] },
  { p: [-3, 50, 55], range: 34, color: [2.6, 2.15, 1.5] },
];
