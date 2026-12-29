// The daylight's own (the user, 2026-12-28: he looks for the surface): what grows as it nears, its shafts through the
// rock, and the canyon he comes out in. Drawn only; metres.
import { CAVES } from '../../../shared/caves/level';
import { HALLS, HOLES } from '../../../shared/caves/map.data';
import { GLADE } from '../../../shared/caves/outside.data';
import type { Vec3 } from '../../mesh';
import { WATER_BEAMS } from '../dive/data';

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const { shaft, canyon, glade } = HALLS;

/** How far out of the clearing's middle (x, z) is: 1 at its cliffs' foot, but for their unevenness. */
export const outOf = (x: number, z: number): number =>
  Math.hypot((x - glade.at[0]) / glade.r[0], (z - glade.at[1]) / glade.r[1]);

/** The first metres east with no cave this high: past `x` all of the air over `y` is the gorge's or the clearing's. */
export const OUT = { x: 26, y: 33.4 } as const;

/** Whether a place is past the canyon, under the open sky, its cliffs with it: no cave any more, nothing of one drips or lies there. */
export const outdoors = ([x, y, z]: Vec3): boolean =>
  y > OUT.y && (x > OUT.x || (x > canyon.at[0] + canyon.r[0] && z > 44));

/** How near the daylight a place is, 0 to 1: up the great shaft, then along the last way, whole in the canyon, the gorge and the clearing. */
export const dayOf = ([x, y, z]: Vec3): number => {
  if (y > 33.4) {
    if (outdoors([x, y, z])) {
      return 1;
    }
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
 * A shaft of sun: the middle of its mouth, where the hole's rock ends, its radius there, the ground under it, how high
 * the beam shows; how strong the beam is, how much of the open sun its pool gets, its grains of dust, and the light the
 * pool gives back round it (metres it carries, colour). It leans the sun's own way (`lean`: metres a metre up).
 */
export interface Shaft {
  mouth: Vec3;
  r: number;
  foot: number;
  top: number;
  lean: readonly [x: number, z: number];
  power: number;
  gain: number;
  dust: number;
  back: { range: number; color: Vec3 };
  /** The beam's own colour, the sun's (BEAM.color) without one. */
  color?: Vec3;
}
const [pit, sky] = HOLES;
const { dir } = CAVES.sun;
const lean = [dir[0] / dir[1], dir[2] / dir[1]] as const;
export const SHAFTS: readonly Shaft[] = [
  {
    ...{ mouth: [pit.at[0], 7.4, pit.at[1]], r: 2.5, foot: 0, top: 13, lean, power: 0.2 },
    ...{ gain: 1.35, dust: 26, back: { range: 15, color: [0.55, 0.47, 0.35] } },
  },
  {
    // The sun comes past the hole's upper edge and its lower one: what is left between them.
    ...{
      mouth: [sky.at[0] + 1, 34, sky.at[1] - 1.2],
      r: 3.1,
      foot: 20,
      top: 43,
      lean,
      power: 0.13,
    },
    ...{ gain: 1.3, dust: 34, back: { range: 18, color: [0.8, 0.68, 0.5] } },
  },
  // No sun's: the crystals' light through the water (dive/data.ts). rays.ts gives the sun to the first two alone.
  ...WATER_BEAMS.map(b => ({ ...b, lean, gain: 0 })),
];
/**
 * Where the shadow map has a say (rays.ts cvu(), sight/sun.ts): in the great shaft and the canyon, which nobody sees from a floor under
 * the nest's. The map's rock was drawn in it whole each frame, 600 000 vertices, for nothing on half the way (2026-12-29).
 */
export const SUNLIT = { eye: 15, low: 19 } as const;
/** The lamps' sum on a thing: as it is up to `from`, then eased to `from` + `over` at most (rays.ts EXPOSED). */
export const EXPOSURE = { from: 0.8, over: 1.15 } as const;
/** The beams' colour, and what is left of one at its foot. */
export const BEAM = { color: [1, 0.87, 0.62], foot: 0.5 } as const;
const [WEST, EAST] = [canyon.at[0] - canyon.r[0] - 2.4, OUT.x + 1];
/**
 * Where the open sun falls, but for the shadows in it: over the canyon's floor `y` in its box, which goes on east to where all is
 * outdoors (OUT), and over the rock's rim.
 */
export const OPEN = {
  at: [(WEST + EAST) / 2, canyon.at[1]],
  r: [(EAST - WEST) / 2, canyon.r[1] + 2.4],
  y: OUT.y,
  rim: 42.8,
} as const;

/**
 * The lights in the air (flies.ts): their layer, under the stream's (rock/data.ts STREAM), half the side of the cube one
 * wanders in, their radius and that of a grain of dust, how many at most by a glow, metres from the eye they are gone at.
 */
export const FLY = {
  layer: -7,
  half: 0.6,
  r: 0.018,
  dust: 0.006,
  each: 2,
  far: 34,
  color: [0.42, 0.85, 1.25] as Vec3,
  gold: [0.9, 0.75, 0.48] as Vec3,
} as const;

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
  at: [80, 34, 49] as Vec3,
  r: 130,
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

/**
 * The day's own lights, on as he nears it (dayOf()): the open sky's from the middle of the canyon, the sun's from over its rim.
 * On his way through the canyon's mouth (x, DAYBREAK) they go over to those of the gorge, which keep over him (`over`: metres
 * from his eye), and as he comes into the clearing to its own, `then`.
 */
export const DAYLIGHTS: readonly {
  p: Vec3;
  range: number;
  over: { p: Vec3; range: number };
  then: { p: Vec3; range: number };
  color: Vec3;
}[] = [
  {
    ...{ p: [4, 41.5, 52], range: 24, over: { p: [2, 11, 1], range: 34 } },
    then: { p: [GLADE[0] - 3, 47, GLADE[1]], range: 44 },
    color: [0.85, 1, 1.2],
  },
  {
    ...{ p: [-3, 50, 55], range: 34, over: { p: [-9, 20, 6], range: 48 } },
    then: { p: [GLADE[0] - 17, 62, GLADE[1] + 10], range: 66 },
    color: [2.6, 2.15, 1.5],
  },
];
export const DAYBREAK = [10, 24] as const;
/** How far out of the clearing's middle (outOf()) its own lights start to take over, and have. */
export const CLEARS = [1.45, 0.75] as const;
