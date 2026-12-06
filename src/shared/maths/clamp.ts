// Clamping, written once: Math.min of Math.max, so NaN and signed zeros behave as at every call
// site it replaces.

/** `v` kept within [lo, hi] (by default [0, 1]). */
export const clamp = (v: number, lo = 0, hi = 1): number => Math.min(Math.max(v, lo), hi);
