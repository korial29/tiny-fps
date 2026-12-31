// A bump's stagger on his feet (stagger.ts plays it) as numbers: seconds, radians, 1/s.
import { TICK_HZ } from '../../../shared/constants/core';
import { STUMBLE_TICKS } from '../../../shared/constants/movement';

/**
 * Seconds the stagger runs: the bump's stumble (STUMBLE_TICKS, 0.8 s). He has his footing back at
 * the end (the user, 2026-12-11: a partial ragdoll on his feet, not a fall).
 */
export const STAGGER_END = STUMBLE_TICKS / TICK_HZ;
/**
 * The trunk's spring as the push throws it (gait/spring.ts sway(), struck once): its stiffness
 * (1/s) and damping ratio. Its first swing peaks 0.1 s after the hit, comes back past upright by an
 * eighth of it and is all but still at 0.6 s.
 */
export const STAGGER_SPRING = [12, 0.55];
/**
 * Each joint the push throws, hips first (the user's rule: the hips lead, then the chest, the arms
 * and the head): [joint's place in STAGGER_JOINTS, seconds it lags the hit, radians it leans along
 * the push at its peak]. Their sum is the trunk's lean (about 28 degrees at its most).
 */
export const STAGGER_LEAN = [
  // pelvis, spine, chest
  [0, 0.12],
  [0.03, 0.18],
  [0.055, 0.2],
];
/**
 * The head: how long it lags the hit (s) and leans along after the chest (radians), and how much of
 * its hold on the look it lets go at the hit (the trunk carries it, then it finds the look again).
 */
export const STAGGER_HEAD = [0.1, 0.18, 0.5];
/**
 * The weight of the arms' balance and of the weapon's dip: up over STAGGER_RISE s from the hit,
 * held to STAGGER_HOLD s, eased out by STAGGER_END.
 */
export const STAGGER_RISE = 0.12;
export const STAGGER_HOLD = 0.3;
/** It lags the hit this long, after the chest (s). */
export const ARMS_LAG = 0.06;
/**
 * The arms flung out for balance: each upper arm raised out to its side (radians), more on the side
 * the push comes from (the counterweight) and less on the side it throws him to (reaching to catch
 * himself); raised forward with a push ahead or back (radians per unit of it); the elbows' bend.
 */
export const ARMS_OUT = [0.95, 0.3];
export const ARMS_AHEAD = 0.55;
export const ARMS_BEND = 0.7;
/** The arms' flutter while they balance: radians and its rate (rad/s), so the held pose lives. */
export const ARMS_FLUTTER = [0.12, 11];
/** How much quicker his catching steps are at the bump's start (the stride's cadence). */
export const STAGGER_CADENCE = 0.6;
/**
 * The rate (1/s) at which the stride's phase goes back to where the bump found it once he stands:
 * a guard bobs with that phase (soldier/brandish.ts brandish), and the phase the catching steps left
 * held the katana's and the Hunter's arms 3 to 4 degrees off their guard.
 */
export const STAGGER_PHASE = 10;
/** What a bump adds to the pace (1/s) of the steps that bring the feet home: the last one landed 2 frames before the end. */
export const STAGGER_PACE = 3;
/**
 * The own view (play/effects.ts): the look's kick along the push, rad/s on its springs (the roll
 * toward the side he is thrown to, the pitch down when thrown ahead), and the eye's dip (m/s). Small:
 * a few degrees, no reel (the user, 2026-12-11: no nausea).
 */
export const VIEW_JOLT = [1.6, 1.4, -0.8];
/** The weapon dipped away in the own view (Effects.hand): radians of pitch down, of yaw and roll along the push. */
export const VIEW_DIP = [0.13, 0.1, 0.2];

/** How far a foot points off its shin while he staggers, at most (radians; a man's ankle: 50 degrees). */
export const ANKLE_DOWN = -0.8;
