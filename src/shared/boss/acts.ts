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
/** A boss who starts in his arena waits that long at most for a first person in play, whose page may still load. */
export const WAIT_MOST = secs(15);
/** On the last bar the person alone takes him (the user's kill), for that long; then he dies by himself. */
export const BROKEN_LAST = secs(12);
/** While a person is up, a bot leaves him the execution for that long. */
export const BROKEN_FIRST = secs(5);
/** The share of the next bar an execution leaves him; nobody came, he has it whole. */
export const EXECUTED = 0.85;

/**
 * Back up into the next phase, untouchable for RISE; RISE_SHOCK ticks before its end a wave throws back whoever
 * stands within SHOCK_R (a stumble at SHOCK_PUSH m/s, no damage). From his throne he glides down to the
 * arena over it, with the wave as he lands. Into his shell he glides to the arena's middle, GLIDE
 * ticks before the wave: up from his knee first, there as the last stones lock.
 */
export const RISE = secs(2);
export const RISE_SHOCK = secs(0.5);
export const GLIDE = secs(0.9);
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
 * No two of his blows land on one red within SPARE, his balls of energy too: two rockets of a volley
 * took 10 from a marine's 8, a full-health kill in one blow (2026-12-24).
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

// --- The shell (the user, 2026-12-25): the attack, the pause, the stones; the balls are below.

/** He floats that high over the arena's floor, and does not move. */
export const FLOAT = 0.35;
/** After his attack he gathers his energy for GATHER ticks; the last GATHER_WARN warn of the next one. */
export const [GATHER, GATHER_WARN] = [secs(5), secs(0.8)];
/** The share of a shot the shell lets through while he attacks. */
export const ORBS_HURT = 0.5;
/** What a stone that breaks takes off the bar, over the damage that broke it: its splinters hurt him alone (the user's choice). */
export const STONE_BURST = 2;
/**
 * The shell's outside, metres from his axis: the widest row's blocks at their corners as drawn
 * (client/boss/shell/data.ts SIZES). Nobody's body goes in (ward.ts); one it shuts on is pushed out
 * WARD_OUT metres a tick, a run's speed.
 */
export const [SHELL_R, WARD_OUT] = [2.05, 0.1];
/**
 * A red whose middle comes within SHOVE_FROM touches the shell: told SHOVE_WIND ahead, whoever is
 * within SHOVE_R is thrown out at SHOVE_PUSH m/s, unhurt; one each SHOVE_GAP. SHOVE_FROM is a hand past
 * where the shell stops a body (ward.ts WARD_R, 2.45 m); a blade reaches him from outside both (3 m).
 */
export const [SHOVE_FROM, SHOVE_R, SHOVE_PUSH] = [2.55, 3, 11];
export const [SHOVE_WIND, SHOVE_GAP] = [secs(0.6), secs(2)];

/** Patterns one after the other in an attack, and under half his bar. */
export const [SEQUENCE, SEQUENCE_LOW] = [2, 3];
/** Ticks between the last ball of a pattern and the first of the next, told. */
export const PAUSE = secs(0.5);
/** The last balls die out within that much of GATHER. */
export const DIE_OUT = secs(1);

// --- The balls of energy (orbs.ts).

/** A ball's radius, and what it takes. */
export const [ORB_R, ORB_HIT] = [0.45, 2];
/** A ball that only grazes a body, by that much, spares it. */
export const ORB_GRACE = 0.1;
/** A burst's balls swell on the shell for ORB_TELL before the first leaves; each swells ORB_GROW, and dies out over ORB_FADE. */
export const [ORB_TELL, ORB_GROW, ORB_FADE] = [secs(0.5), 18, 15];
/** They leave that far from his middle. */
export const LEAVE = 1.7;
/** The height of the spirals' and the rings' balls over the arena's floor: over the low cover (1 m), under a head, into a crouched body. */
export const ORB_Y = 1.15;
/**
 * A ball goes out at `v` m/s and aside at `curl` times that, always the same way (a curve that
 * opens round him): 6.5 to 8 m/s in all, up to `range` metres off his middle.
 *
 * Spiral: `arms` arms, a ball down each every `every` ticks, `shots` times, the arms turning at
 * `turn` rad/s: 3.2 m/s at 8 m, a walk; they come round on who stands still within 2 s.
 */
export const SPIRAL = {
  ...{ v: 5.5, curl: 0.7, range: 22 },
  ...{ arms: 8, shots: 20, every: 10, turn: 0.4 },
} as const;
/**
 * Rings: `rings` circles `gap` ticks apart, each with `doors` openings alike of `open` radians from ball to
 * ball (3.5 m clear at 8 m), `n` balls between two of them. Three doors, not one: each red
 * has one within a run. They move by `step` radians from a ring to the next: 3 m at 8 m, a run at 3.6 m/s. The first is `from` off the mark.
 */
export const RINGS = {
  ...{ v: 5.5, curl: 0.7, range: 22 },
  ...{ rings: 4, gap: 51, doors: 3, open: 0.55, n: 11, step: 0.38, from: 0.4 },
} as const;
/**
 * Fans: `volleys` of `n` balls `apart` radians one from the next, `gap` ticks between two, the middle one
 * thrown at a red's chest wherever he stands: up from `y` over the floor, then falling by `drop` m
 * a square metre of way, over a gallery's parapet. They
 * curl enough to come round the hall's columns.
 */
export const FANS = {
  ...{ v: 7, curl: 0.62, range: 38 },
  ...{ volleys: 6, gap: 30, n: 5, apart: 0.45, y: 2.2, drop: 0.018 },
} as const;
/** Wave: `rings` whole circles of `n` balls, `y` over the floor, `gap` ticks apart: jumped over. */
export const WAVE = {
  ...{ v: 6, curl: 0.5, range: 22 },
  ...{ rings: 3, gap: 72, n: 42, y: 0.4 },
} as const;
