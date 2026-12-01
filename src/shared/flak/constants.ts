// The flak shotgun's numbers (constants.ts re-exports them). Plain values: this file imports
// nothing, so constants.ts can re-export it without a cycle.

/**
 * The flak shotgun (the user, 2026-12-01): a sawed-off side-by-side double barrel, the marine's
 * sixth weapon, taken at its team's rack (TeamDef.flak) with FLAK_MAX shells, FLAK_LOAD of them in
 * the barrels (`shells`, part of the carried `flak`, as the rifle's `clip` is of `rifle`). Broken
 * open to reload when both are spent or on KEY.RELOAD: FLAK_RELOAD ticks (1.3 s at TICK_HZ 60),
 * then it holds min(FLAK_LOAD, carried). After a shot it fires again FLAK_COOL ticks later (`cool`
 * has 4 bits on the wire, so 15 at most).
 */
export const FLAK_MAX = 24;
export const FLAK_LOAD = 2;
export const FLAK_RELOAD = 78;
export const FLAK_COOL = 15;
/**
 * FIRE fires one barrel of flak (the user, 2026-12-01): FLAK_SHARDS shards in a cone of FLAK_CONE
 * radians round the look, FLAK_HP each on an enemy (doubled by a fury, halved for a ninja's guns as
 * any other gun's), flying FLAK_SPEED m/s. A shard bounces off the brushes (flak/bounce.ts), up to
 * FLAK_BOUNCES times, and its whole path is FLAK_RANGE metres; it bursts on the next brush, on an
 * enemy or at the end of its path. It is a sphere of FLAK_R. FLAK_SHARD is its Ball.power.
 * FLAK_SPEED was 45 until the user, 2026-12-01: much faster.
 */
export const FLAK_SHARDS = 8;
export const FLAK_HP = 1;
export const FLAK_CONE = 0.06;
export const FLAK_SPEED = 120;
export const FLAK_BOUNCES = 2;
export const FLAK_RANGE = 25;
export const FLAK_R = 0.08;
export const FLAK_SHARD = 17;
/**
 * SPECIAL (the right button) fires both barrels at once (the user, 2026-12-01): FLAK_PELLETS
 * pellets a loaded shell (14 with both, 7 with one), in a tight cone of PELLET_CONE radians,
 * FLAK_HP each, flying PELLET_SPEED m/s for PELLET_RANGE metres, no bounce: a point-blank blast of
 * both puts down a full HP_MAX. A sphere of PELLET_R; FLAK_PELLET is its Ball.power. PELLET_SPEED
 * was 150 until the user, 2026-12-01: much faster, as fast as the laser rifle's rounds.
 */
export const FLAK_PELLETS = 7;
export const PELLET_CONE = 0.045;
export const PELLET_SPEED = 400;
export const PELLET_RANGE = 12;
export const PELLET_R = 0.05;
export const FLAK_PELLET = 18;
