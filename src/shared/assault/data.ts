// The landing's numbers (mode 'assault', docs/ASSAULT.md). The mode, its phases (the bunkers, then
// the summit), the barge waves and the two rounds with sides swapped are the user's (2026-12-19);
// the figures are the main session's, on the user's delegation the same day (issue #968).
import { TICK_HZ } from '../constants/core';

/** The team that attacks the first round (red); blue attacks the second, the sides swapped. */
export const FIRST_ATTACK = 0;

/** The rounds of a match, the sides swapped between them. */
export const ROUNDS = 2;

/** Seconds a round lasts at most: it ends sooner when the attackers take the summit. */
export const ROUND = 360;

/** Seconds between two barge waves: a wave sets out on each lane every WAVE seconds of the round. */
export const WAVE = 10;

/** Seconds a barge runs from its lane's start to its grounding, where the ramp drops. */
export const RUN = 6;

/**
 * The slots of a barge, standing, in metres in its frame: [across, back], `across` to the right of
 * its heading, `back` behind the bow (BargeLane.to). Four runners a barge, two by two.
 */
export const SLOTS: readonly (readonly [across: number, back: number])[] = [
  [-0.8, 2.5],
  [0.8, 2.5],
  [-0.8, 4.1],
  [0.8, 4.1],
];

/** Seconds a bunker's zone must be held by the attackers alone, in total, for the bunker to fall. */
export const TAKE = 15;

/** Seconds the summit must be held by the attackers alone, in total, once unlocked, to win the round. */
export const HOLD = 20;

/** Seconds a defender lies down before he comes back at the rear (Assault.rear). */
export const DEFEND_DOWN = 5;

/** How high a zone (HoldZone) reaches over its foot, metres: a body whose feet are higher is out. */
export const HOLD_H = 4;

/** How far under a zone's foot feet still count, metres: the hill slopes away round it. */
export const HOLD_BELOW = 2;

/**
 * Rules.timeLimit in this mode, seconds: both rounds and a second to spare. The rounds end the match
 * themselves (Assault.done), never this clock.
 */
export const ASSAULT_TIME = ROUNDS * ROUND + 2;

/** No summit taken: the round's time on the wire (AssaultState.first) and in Assault.took. */
export const NONE = -1;

// The bunkers' laser machine guns (assault/gun.ts, issue #961): mounted by a player or a bot, never
// automatic, a 100° arc, about 4 s of fire before it overheats, about 3 s to cool (the user,
// 2026-12-19). The figures are the main session's, on the user's delegation the same day.

/** Metres from a body's feet to the gunner's place (gunSpot()) within which USE mounts the gun. */
export const GUN_REACH = 1.5;

/** Radians the gun turns either side of its seat's yaw (±50°: the 100° arc), and tilts up or down (±25°). */
export const GUN_YAW = (50 * Math.PI) / 180;
export const GUN_PITCH = (25 * Math.PI) / 180;

/** Metres the pivot (BunkerDef.gun) stands over the gunner's feet, and ahead of them along its yaw. */
export const GUN_UP = 1.4;
export const GUN_BACK = 0.7;

/**
 * Bolts a second while FIRE is held, and the health each takes from whom it hits. 2026-12-19
 * (the main session, on the user's delegation): 1, not the ticket's 9, which was written for a
 * 100-point health; HP_MAX is 8, so a held burst downs a bare runner in under a second, while the
 * bolts' travel and the arc leave a runner between cover a chance.
 */
export const GUN_RATE = 12;
export const GUN_HP = 1;

/** Metres from the pivot to the muzzles, along the aim, and a bolt's range. */
export const GUN_MUZZLE = 1.1;
export const GUN_RANGE = 90;

/**
 * Seconds of fire that overheat the gun, and seconds an overheated gun takes to cool. Its heat is
 * whole: a tick of fire adds GUN_COOL, a tick without takes GUN_FIRE, so that GUN_FIRE seconds of
 * fire fill GUN_HEAT and GUN_COOL seconds empty it, with no fraction for the host and the client to
 * round apart: 720.
 */
export const GUN_FIRE = 4;
export const GUN_COOL = 3;
export const GUN_HEAT = GUN_FIRE * GUN_COOL * TICK_HZ;
