// The numbers of the halberd of the Dictator's guards (halberd/; docs/CAVES.md "The way out").
import type { CUTS } from '../constants/blade';

const DEGREE = Math.PI / 180;

/**
 * Its two attacks (the user, 2026-12-29), a row of CUTS each: slower and longer than the katana's
 * cuts, so that they are read and dodged. No charge (`hold` -1), no saber lock, no special.
 */
/**
 * The thrust: strikes 0.6 s after its start, 1.05 s in all, 3.2 m, 11 degrees each side of the look. A step
 * aside dodges it (COMMIT). Retuned by the user, 2026-12-30: 0.45 s, 0.9 s and 3.8 m the day before; the point
 * as drawn reaches 3.0 m, and a man had 0.18 s to start running.
 */
const THRUST = { ticks: 63, strike: 36, reach: 3.2, arc: 11 * DEGREE, hp: 3, hold: -1 };
/** The swing: strikes at 0.55 s, 1.1 s in all, 3 m, 75 degrees each side. A step back dodges it. */
const SWING = { ticks: 66, strike: 33, reach: 3, arc: 75 * DEGREE, hp: 4, hold: -1 };

/** The attacks by PlayerState.cut, as CUTS has the katana's: a guard's is ATTACK.THRUST or ATTACK.SWING, and any other cut reads as a swing. */
export const ATTACKS: typeof CUTS = [THRUST, SWING, SWING, SWING, SWING, SWING, SWING, SWING];

/**
 * Ticks of a thrust after which its aim is set until it strikes: 0.15 s into the 0.6 s of its
 * wind-up, so 0.45 s are left to leave its line, 1.1 m aside at the end of its reach. A man at a run
 * (RUN_SPEED) covers 1.4 m from a stand in 0.3 s. The swing follows the look all along: its arc is wide anyway.
 */
export const COMMIT = 9;
