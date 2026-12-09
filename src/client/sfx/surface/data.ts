// The surfaces under the feet and how a landing is mixed (the user, 2026-12-09: footsteps that
// sound different on each surface, and a landing that scales with the height of the fall).
import { TEX } from '../../../shared/types';
import { SOUND } from '../sounds';

/** The surface groups a foot can sound on: an index into STEP_OF. */
export const SURFACE = {
  /** Concrete, brick, tile, stone, paint, rock, moss, the walls: the plain STEP. */
  STONE: 0,
  /** Steel, metal plates, grates and the moon base's hull panels. */
  METAL: 1,
  WOOD: 2,
  GLASS: 3,
  /** Cloth and leather: the airliner's carpets and seats. */
  SOFT: 4,
  /** Landfall's ground (its relief). */
  SAND: 5,
  /** Tranquility's ground: regolith (its relief). */
  DUST: 6,
} as const;

/** The surface of each brush top, by TEX id; a TEX missing here is stone. */
export const SURFACE_OF_TEX: readonly number[] = (() => {
  const of: number[] = Object.values(TEX).map(() => SURFACE.STONE);
  for (const t of [TEX.METAL, TEX.STEEL, TEX.GRATE, TEX.HULL]) {
    of[t] = SURFACE.METAL;
  }
  of[TEX.WOOD] = SURFACE.WOOD;
  of[TEX.GLASS] = SURFACE.GLASS;
  of[TEX.FABRIC] = of[TEX.HIDE] = SURFACE.SOFT;
  return of;
})();

/** The footstep of each surface, in SURFACE order. */
export const STEP_OF: readonly number[] = [
  SOUND.STEP,
  SOUND.STEP_METAL,
  SOUND.STEP_WOOD,
  SOUND.STEP_GLASS,
  SOUND.STEP_SOFT,
  SOUND.STEP_SAND,
  SOUND.STEP_DUST,
];

/**
 * A brush top this far (m) over the feet still counts as under them: the drawn feet lag the
 * floor by a hair on a step up. A top lower than the feet counts at any depth (the highest wins).
 */
export const OVER = 0.1;

/**
 * A landing, by the height fallen (m), whatever the gravity: a hop is a footstep, a jump off a
 * ledge the full LAND, a drop off a building adds LAND_HEAVY.
 */
export const LANDING = {
  /** LAND fades in from the first height to the second: under it the landing is a firm footstep. */
  THUD: [0.5, 1.5],
  /** LAND_HEAVY fades in from the first height to the second. */
  HEAVY: [3, 6],
  /** The height at which a landing is at its loudest (linear gain 1); none is quieter than LOUD_MIN. */
  FULL: 6,
  LOUD_MIN: 0.12,
  /** Loudness grows as the height to this power: quick at first, then slower. */
  CURVE: 0.6,
  /** The pitch at no height, and how much lower it is from LOW m up. */
  RATE: 1.2,
  DEEPER: 0.4,
  LOW: 10,
  /** The surface's footstep under it: played this much lower, and its dB at the softest and the loudest landing. */
  STEP_RATE: 0.85,
  STEP_DB: [-4, 2],
} as const;

/**
 * What a shot that bursts on the world sounds on (hit.ts, combat/impact.ts; the user, 2026-12-09:
 * an impact by the material hit): the SURFACE groups, and water after them.
 */
export const IMPACT = {
  /** surfaceHit()'s answer for a burst at or under the sea's surface: an index after SURFACE's. */
  WATER: 7,
  /** A burst this far (m) over the water's surface still splashes in it: the ball's radius and a ripple. */
  WET: 0.15,
  /** How deep (m) behind the face, against its normal, the struck brush is looked for. */
  BEHIND: 0.02,
  /** The slack (m) of the box test round each brush: the face point is a ray's, not exact. */
  SLACK: 0.01,
  /** A face whose normal's y is over this is a top (Brush.top's texture); under it a side. */
  UP: 0.7,
  /** The sound, its dB and its pitch, by surfaceHit()'s answer: SURFACE order, then WATER. */
  OF: [
    [SOUND.IMPACT_STONE, 0, 1],
    [SOUND.IMPACT_METAL, -1, 1],
    [SOUND.IMPACT_WOOD, 0, 1],
    // Glass the least loud of them (a thin tink): at full level.
    [SOUND.IMPACT_GLASS, 0, 1],
    [SOUND.IMPACT_SOFT, -1, 1],
    [SOUND.IMPACT_SAND, -1, 1],
    // The moon's dust: sand's puff pitched up, finer and drier.
    [SOUND.IMPACT_SAND, -2, 1.25],
    // The sea: a soft wade, low, under the plasma's own splash.
    [SOUND.WADE, -6, 1.15],
  ] as readonly (readonly [number, number, number])[],
  /** Each sound's pitch is off by up to this much either way (±6 %), from a counter: no drone. */
  PITCH: 0.06,
  /** Seconds between two impacts of one material: a shotgun spread is one hit, not eight stacked. */
  GAP: 0.03,
  /** The dB added to the plasma ball's SPLASH when it burst on a face: it leaves room for the impact. */
  SPLASH_ON_FACE: -2,
  /** The dB added to a flak shard's and a pellet's impact, under their ping (a pellet's lower: eight land at once). */
  SHARD: -4,
  PELLET: -7,
} as const;
