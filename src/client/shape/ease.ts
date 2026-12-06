// Easing between two moments, shared by the animations: designed from gun/reload.ts ease() and
// span(), copied in gun/flak/steps.ts and gun/rocket/cycle.ts, whose operation order it keeps.
import { clamp } from '../../shared/maths/clamp';

/** Smoothstep of `t` kept within [0, 1]: 0 before 0, 1 after 1, eased in and out between. */
export const ease = (t: number) => {
  const u = clamp(t);
  return u * u * (3 - 2 * u);
};

/** `t` from `a` to `b` as 0 to 1, kept within [0, 1]. */
export const span = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
