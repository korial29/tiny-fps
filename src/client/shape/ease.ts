// Easing between two moments, shared by the animations: designed from gun/reload.ts ease() and
// span(), copied in gun/flak/steps.ts and gun/rocket/cycle.ts, whose operation order it keeps.
import { clamp } from '../../shared/maths/clamp';

/** Smoothstep of `t` kept within [0, 1]: 0 before 0, 1 after 1, eased in and out between. */
export const ease = (t: number) => {
  const u = clamp(t);
  return u * u * (3 - 2 * u);
};

/**
 * Eased out past 1 and back, as a limb thrown to a pose: `t` kept within [0, 1], fast at 0, ending
 * at 1 with no speed. `s` sets the overshoot: 1.70158 passes 1 by a tenth, 0 passes it not at all.
 */
export const back = (t: number, s = 1.70158) => {
  const u = clamp(t) - 1;
  return 1 + u * u * ((s + 1) * u + s);
};

/** `t` from `a` to `b` as 0 to 1, kept within [0, 1]. */
export const span = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
