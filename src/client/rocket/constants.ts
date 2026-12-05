// The rocket launcher's effects (the user, 2026-12-04, after Unreal Tournament's): sizes in metres, times in seconds.

/**
 * A puff is a soft sprite that the GPU ages by itself: its place and the time it was born, its speed
 * and its life, its radius at birth and at the end, its KIND plus its opacity (under 1), and a seed.
 */
export const PUFF = 12;
export const KIND = {
  /** Smoke of the gun in the hand, right before the eye (beams/flak.ts): darker underneath, to read on a white floor. */
  VENT: -2,
  /** A trail's smoke: its speed is the way the trail goes, and it drifts by its seed. */
  TRAIL: -1,
  SMOKE: 0,
  FIRE: 1,
  GLOW: 2,
} as const;
/** Puffs kept at most of each kind, the oldest dropped: ten volleys' smoke, and a dozen explosions. */
export const MOST = [2048, 384];
/** Glows drawn in a frame at most. */
export const GLOWS = 48;

/** A rocket's trail: a puff every `step` metres, its life, its radii and opacity; a grenade's. */
export const TRAIL = { step: 0.2, life: 1.15, from: 0.13, to: 0.46, thick: 0.85 };
export const WISP = { step: 0.22, life: 0.6, from: 0.03, to: 0.13, thick: 0.26 };

/** A rocket (SCALE) and a grenade (CAN) are drawn this much larger in flight than in the launcher, grown to it over GROWN metres. */
export const SCALE = 2.1;
export const CAN = 2.7;
export const GROWN = 2;
/** The length of a rocket's flame and its half width, and how far a rocket lights what it passes. */
export const FLAME = { long: 0.6, wide: 0.1, range: 7 };

/** An explosion's fireball: its life, its radius and its puffs; the smoke it leaves; its light's reach and life. */
export const BALL = { life: 0.52, r: 1.35, puffs: 10, smoke: 5, range: 11, glow: 0.4 };

/** The flash at the barrels: its life and its half width. */
export const FLASH = { life: 0.09, wide: 0.34 };
