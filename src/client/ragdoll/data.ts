import type { Limit } from './limits';
// The ragdoll as numbers (create.ts, limp.ts, blows.ts and limits.ts play it): SI units unless said.

/** Gravity, m/s². */
export const G = 9.8;
/** The longest step, s: a frame is cut into as many. */
export const STEP = 1 / 120;
/** Passes of the bones and the world each step. */
export const PASSES = 8;
/** The share of its speed a ball keeps each second in the air, and on the ground across it. */
export const AIR = 0.6;
export const RUB = 0.05;
/** How fast, per second, the joints' speeds come together: a limp body's limbs flail less than its own weight would have them. */
export const LIMP = 2.5;
/** Under this speed, m/s, a body lies still; it sleeps after SLEEP s of it. */
export const REST_SPEED = 0.15;
export const SLEEP = 0.4;
/**
 * Seconds down before it stiffens: its speed dies out over the next STIFF seconds, and it sleeps
 * at the end whatever it does. The bones and the limits never quite agree, and a body left to them
 * crawls on the floor. Only a body down stiffens or sleeps, its trunk resting on something: counted
 * from when it went limp, a body thrown far slowed in the air and froze there, or on its head or
 * its feet before it had tipped over.
 */
export const SETTLE = 1;
export const STIFF = 2;
/** Seconds limp after which it sleeps wherever it is: a body wedged upright that nothing tips over. */
export const LONGEST = 15;
/** A body is down when its weight is no higher than this over what it rests on, metres. */
export const LOW = 0.35;
/**
 * The least lean a body held up tips over with, as a share of its height: one stood dead upright
 * on its head or its feet goes over too.
 */
export const LEAN = 0.3;
/** The fastest a joint is let go with, m/s: a body not drawn for a while has stale places. */
export const FASTEST = 12;
/** The fastest a weapon's throw (blows.ts) leaves a joint, m/s, with the body's own speed in it (2026-12-09). */
export const THROWN = 15;

/** How heavy each joint's share of the body is, kg: the trunk and the thighs carry most. */
export const MASS = [12, 8, 10, 2, 5, 1.5, 3, 2, 0.6, 1.5, 3, 2, 0.6, 8, 4, 1, 0.3, 8, 4, 1, 0.3];

/** How far the heel reaches from the ankle, metres. */
export const HEEL = 0.1;
/** How far the seat reaches from a hip: a body sat on the floor went 4 cm under on the hips' own balls. */
export const SEAT = 0.18;

/** Seconds down before the body goes limp. */
export const HOLD = 0;
/** Seconds the joints of a xeno shot off a ceiling take to come inside a body's limits: its head is tipped back past them. */
export const EASED = 0.35;
/** Seconds limp in which a frag told late still throws the body as its weapon does. */
export const LATE = 0.3;

/** How far round its middle a piece stands off a wall, metres; how much of its speed into the wall it keeps, back. */
export const PIECE_R = 0.1;
export const BOUNCE = 0.3;

/** How long a frag told waits for its body to go down, ms. */
export const WAIT = 1500;

/** No limit: the pelvis, the root, turns freely. */
export const FREE: Limit = [-9, 9, -9, 9, -9, 9, -9, 9];

/** Seconds a limb's stump spits sparks or blood, and drops a second. */
export const [SPIT, SPITS] = [1, 12];
/** The drops of a xeno's limb bursting, and how fast they fly, m/s. */
export const [BURST_DROPS, BURST_SPRAY] = [40, 3];
