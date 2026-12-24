// The numbers of what the Dictator does (ACT, boss/data.ts; docs/BOSS.md; the user, 2026-12-24: he
// advanced and struck without a stop, a sure death; he must pause, kneel, be escaped from, and be
// executed). The figures are the main session's proposals, tuned by bot matches. Times in ticks
// (TICK_HZ a second), distances in metres, health in points.
import { TICK_HZ } from '../constants/core';

const secs = (s: number): number => Math.round(s * TICK_HZ);

// --- Every phase: the knee, the stun, the rise.

/**
 * His posture: a point of damage counts 1 from a person, POSTURE_BOT from a bot (red's four would keep
 * him on his knee); after POSTURE_CALM without a hit it drains POSTURE_DRAIN a tick; at POSTURE he
 * kneels KNEEL, then it does not fill for KNEEL_GAP.
 */
export const POSTURE = 30;
export const POSTURE_BOT = 0.4;
export const POSTURE_CALM = secs(1.5);
export const POSTURE_DRAIN = 0.25;
export const KNEEL = secs(2.5);
export const KNEEL_GAP = secs(6);
/** The damage he takes on his knee, over the plain. */
export const KNEEL_HURT = 1.5;

/** An empty bar: ticks he is stunned, open to an execution, before he rises alone. */
export const BROKEN = secs(7);
/** On the last bar the person alone takes him (the user's kill), for that long; then he dies by himself. */
export const BROKEN_LAST = secs(12);
/**
 * Before that he is thrown out of his bunker, over its slab, to the arena, where everyone sees his end
 * (2026-12-25: it played in the bunker's dark): his stun's clock then starts at BROKEN_LAST + FLUNG.
 */
export const FLUNG = secs(1.2);
/** While a person is up, a bot leaves him the execution for that long. */
export const BROKEN_FIRST = secs(5);
/** The share of the next bar an execution leaves him; nobody came, he has it whole. */
export const EXECUTED = 0.85;

/**
 * Back up into the next phase, untouchable for RISE; RISE_SHOCK ticks before its end a wave throws back whoever
 * stands within SHOCK_R (a stumble at SHOCK_PUSH m/s, no damage). From his throne he glides down to the
 * arena over it, with the wave as he lands. To his bunker it lasts RISE_FAR: he rises, then leaps
 * over the hall and down his hatch in LEAP ticks (no teleport for the snapshots).
 */
export const RISE = secs(2);
export const RISE_SHOCK = secs(0.5);
export const LEAP = secs(2);
export const RISE_FAR = RISE + LEAP;
export const SHOCK_R = 5;
export const SHOCK_PUSH = 9;

// --- The saber: his hunt.

/** A hunt of one red lasts HUNT at most; alone, the player gets HUNT_REST between two. */
export const HUNT = secs(6);
export const HUNT_REST = secs(3);
/** He loses his mark after LOST out of his sight, or past FAR once he had him nearer; then he looks round LOOK. */
export const LOST = secs(1.2);
export const FAR = 16;
export const LOOK = secs(1.5);
/** PULL damage within PULL_IN from another red than his mark, and he turns on that one. */
export const PULL = 25;
export const PULL_IN = secs(3);

/** His pace, m/s: under a man's run (6) and well under a sprint (9); out of breath, REST_PACE. */
export const PACE = 5;
export const REST_PACE = 1.5;

/** Light cuts in a string before the heavy blow, and one more under half his bar. */
export const STRING = 2;
/** Ticks without a cut after which a string starts again. */
export const STRING_OUT = secs(2);

/**
 * The heavy blow: told HEAVY_WIND ahead, his aim fixed at its start; the act lasts HEAVY, the blow
 * falls HEAVY_AT ticks into it, within HEAVY_REACH and HEAVY_ARC radians either side of his look.
 */
export const HEAVY_WIND = secs(0.7);
export const HEAVY = 20;
export const HEAVY_AT = 6;
export const HEAVY_HIT = 4;
export const HEAVY_REACH = 3.2;
export const HEAVY_ARC = 0.5;
/** Out of breath after a blow that hit; after one that missed, longer, and posture gone with it. */
export const REST_HIT = secs(1.2);
export const REST_MISS = secs(2);
export const MISS_POSTURE = 10;

/**
 * The charge at a mark CHARGE_FROM to CHARGE_TO off, one each CHARGE_GAP: told CHARGE_WIND ahead, a
 * straight run at CHARGE_PACE m/s the way fixed at its start, CHARGE_PAST metres past where the mark
 * stood; it takes CHARGE_HIT and a stumble from whoever comes within CHARGE_R of him. A wall, a
 * column or the cover within CHARGE_FEEL ahead at CHARGE_KNEE high ends it on his knee.
 */
export const [CHARGE_FROM, CHARGE_TO, CHARGE_GAP] = [7, 16, secs(5)];
export const CHARGE_WIND = secs(0.8);
export const CHARGE_PACE = 15;
export const CHARGE_PAST = 4;
export const CHARGE_HIT = 3;
export const CHARGE_R = 1.3;
export const CHARGE_FEEL = 0.9;
export const CHARGE_KNEE = 0.7;

/**
 * No two of his blows land on one red within SPARE, his rockets too: the two of a volley took 10 from
 * a marine's 8, a full-health kill in one blow (2026-12-24).
 */
export const SPARE = secs(0.6);
/** Radians between the arcs of energy he throws in a fan of three, under half his bar. */
export const FAN = 0.3;

// --- The storm.

/** His height over the arena's floor, and spent; the circle he sways on, a turn each SWAY ticks. */
export const [HIGH, LOW] = [5, 0.6];
export const [SWAY_R, SWAY] = [2.5, secs(12)];
/** In the air: his top speed, m/s, how fast he changes it, m/s², and the fall to his knee, m/s². */
export const [FLY, FLY_ACCEL, FALL_ACCEL] = [4, 12, 20];
/** He hangs, casts a pattern (as long as it takes), sinks spent. */
export const HOVER = secs(1.2);
export const SINK = secs(4);
/** A bolt is on the floor WARN ahead; it takes BOLT_HIT and shocks for BOLT_STUN within BOLT_R. */
export const WARN = secs(1.1);
export const [BOLT_R, BOLT_HIT, BOLT_STUN] = [1.8, 3, 24];
/** Metres over or under its floor a body still takes the bolt. */
export const BOLT_H = 2.5;
/**
 * The hunting bolts: BOLTS at his mark, BOLTS_GAP apart, every other one LEAD ticks ahead of his run
 * (one who runs straight on meets it, one who turns or stops does not); two at each other red.
 */
export const [BOLTS, BOLTS_GAP, LEAD] = [7, 21, secs(1)];
/** Patterns one after the other in a cast, and under half his bar. */
export const [CHAIN, CHAIN_LOW] = [2, 3];
/** The ring: RING_N bolts RING_AT from its middle, which is the mark's spot within MID of the arena's. */
export const [RING_N, RING_AT, MID] = [10, 7.5, 8];
/** Then the disc inside it (6 bolts round one at DISC_AT) and the ring outside, one after the other. */
export const [DISC_N, DISC_AT] = [6, 3.4];
export const [OUTER_N, OUTER_AT] = [12, 11];
/** The rake: RAKE_ROWS rows RAKE_STEP apart, one each RAKE_GAP; RAKE_SLOTS bolts' width, two of them left open. */
export const [RAKE_ROWS, RAKE_STEP, RAKE_GAP] = [6, 4, 33];
export const [RAKE_SLOTS, RAKE_W] = [8, 3.6];

// --- The bunker.

/** Volleys before the launcher is too hot, and how long it cools: he is open then. */
export const [VOLLEYS, COOL] = [3, secs(3)];
/** Under half his bar, a last wave of guards, once. */
export const LAST_WAVE = 3;
/** A red within SHOVE_FROM: told SHOVE_WIND ahead, he throws out whoever is within SHOVE_R; one each SHOVE_GAP. */
export const [SHOVE_FROM, SHOVE_R, SHOVE_PUSH] = [3, 3.5, 11];
export const [SHOVE_WIND, SHOVE_GAP] = [secs(0.6), secs(8)];
