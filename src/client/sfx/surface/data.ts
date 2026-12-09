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
