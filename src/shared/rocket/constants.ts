// The rocket launcher's numbers. Plain values: this file imports nothing, so that no cycle starts here.

/**
 * The rocket launcher (the user, 2026-12-04), after Unreal Tournament's: six barrels in a drum that
 * turns by a sixth as each rocket is loaded, the marine's and the astronaut's, taken at its rack
 * (TeamDef.rocket) with ROCKET_MAX rockets carried.
 *
 * A press of FIRE (rockets) or SPECIAL (grenades) puts the first in a barrel at once; held, one more
 * every ROCKET_LOAD ticks up to ROCKET_TUBES. The release, or a full drum, launches them all. The
 * next press counts ROCKET_LOAD ticks later: PlayerState.loading runs both waits.
 */
export const ROCKET_MAX = 24;
export const ROCKET_TUBES = 6;
export const ROCKET_LOAD = 36;
/** What the drum is being loaded with (PlayerState.volley): nothing, rockets, or grenades. */
export const VOLLEY = { NONE: 0, ROCKETS: 1, GRENADES: 2 } as const;

/**
 * A rocket flies straight at ROCKET_SPEED m/s for ROCKET_RANGE metres, as a sphere of ROCKET_R, and
 * bursts on the first brush or enemy: ROCKET_HP at the body, falling off in a line to nothing at
 * ROCKET_BLAST metres. The rockets of a volley leave side by side, ROCKET_FAN radians apart; with the
 * other button pressed while they load (`tight`) they fly as one bundle, turning round the look.
 */
export const ROCKET_SPEED = 32;
export const ROCKET_RANGE = 150;
export const ROCKET_R = 0.12;
export const ROCKET_HP = 5;
export const ROCKET_BLAST = 5;
export const ROCKET_FAN = 0.07;
/**
 * A grenade is thrown at BOUNCER_SPEED m/s, bends under the map's gravity, bounces off the brushes
 * keeping BOUNCER_KEEP of its speed, and bursts on an enemy or BOUNCER_FUSE ticks after the launch.
 */
export const BOUNCER_SPEED = 20;
export const BOUNCER_KEEP = 0.6;
export const BOUNCER_FUSE = 150;
/** Ball.power of a rocket and of a bouncing grenade. */
export const ROCKET = 22;
export const BOUNCER = 23;
