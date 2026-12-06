// The xenomorph's tail and its lashes as numbers (tail.ts builds and plays them).
import { STING } from '../../../shared/constants/health';
import type { Lash } from '../tail';

/** How far a full charge bends the tail to one side at its root and the other at its tip: an S, radians. */
export const COIL = 0.8;
/** How far the tail turns back toward the level when the body is on all fours (fours.ts), radians. */
export const LAID = 1.4;
/** Metres: the tail's length, its root's radius and its tip's, the stinger's length, width and thickness. */
export const TAIL = { len: 1.45, root: 0.072, tip: 0.024, sting: 0.3, wide: 0.07, thin: 0.014 };
/** How far the tip of the tail at rest curls up and forward: a hook (the user, 2026-11-16). */
export const HOOK = 6;

/** The share of its lean a charge takes off the tail, to raise it in the own view (Lash's `lean`). */
export const CHARGE_LEAN = 0.4;
/** At rest: behind, hooked. */
export const HOOKED: Lash = [0, 0, 0, 0, 1, 0, 0, 0];

/**
 * By the cut (STING): the pose the tail is poised in, then the one it is driven to. The stab and
 * the sweeps after Aliens versus Predator's first person (the user, 2026-11-16): poised up on its
 * side of the view, in sight from the click (the user, 2026-11-16: it answered late, round the hip),
 * driven into the view, curling in to the middle; the lash and the leap poised over the right
 * shoulder, in the top of the view, down from above.
 */
export const THRUST: Lash = [1.08, 0, 0, 0.6, 0, 0, 0, 1];
export const DOWN: Lash = [0.9, 0, 0.7, 0.3, 0, 0, 0, 0];
/** A charged release: the thrust, the tail stretched out far (TAIL_FAR, the user 2026-11-23). */
export const FAR: Lash = [1.08, 0, 0, 0.9, 0, 0, 0, 1];
export const LASH: Record<number, [Lash, Lash]> = {
  [STING.STAB]: [[0, 5, 0, 0.2, 0, 1.2, 0, 0], THRUST],
  [STING.SWEEP_R]: [
    [0, 4.5, 0, 0.2, 0, 1.2],
    [0, 5.6, 0, 0.45, 0, 0.6],
  ],
  [STING.SWEEP_L]: [
    [0, -4.5, 0, 0.2, 0, 1.2],
    [0, -5.6, 0, 0.45, 0, 0.6],
  ],
  [STING.LASH]: [DOWN, THRUST],
  [STING.SPIN]: [[0.3, 0, 0, 0.2, 0, 0], HOOKED],
  [STING.LEAP]: [DOWN, THRUST],
};

/** Metres ahead of the eyes the stinger points at through a strike: past where it lands, along the crosshair. */
export const AIM_AT = 6;
/** Where a strike's tip lands: metres ahead of the eyes, more per share of reach (Lash), and under the crosshair. */
export const HIT_AT = [1.1, 1.2, 0.12] as const;
/** Metres the drawn tail keeps from the eyes (tail()). */
export const CLEAR = 0.45;
/** Radians the stinger's root turns up from the foe: about half its curve (blade()), so its point meets him. */
export const AIM_LIFT = 0.85;
/** The tail's last steps that curve round into an aimed stinger. */
export const BEND = 5;

/** The stinger's steel: a cold, dark polish that takes the sky's reflection (SHINE). */
export const STING_STEEL = [0.42, 0.44, 0.48];
