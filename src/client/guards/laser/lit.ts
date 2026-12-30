// The halberds drawn this frame (guards/draw.ts), for their blades of energy to be blended over it (pass.ts).
import type { Vec3 } from '../../mesh';
import type { Quat } from '../../rig';
import { LASER } from '../data/laser';

export interface Lit {
  at: Vec3;
  q: Quat;
  /** How much of its light is left, 0 to 1. */
  k: number;
  /** How far from the eye, squared: the pass's own. */
  d: number;
}
/** The most lit at once: more than ever fight. */
const MOST = 12;
/** Kept from frame to frame: `n` of them are this frame's. */
export const lit = {
  n: 0,
  all: Array.from({ length: MOST }, (): Lit => ({ at: [0, 0, 0], q: [0, 0, 0, 1], k: 0, d: 0 })),
};

/** A halberd whose butt is at `at`, turned `q`, its light at `k`. */
export const light = (at: Vec3, q: Quat, k: number): void => {
  if (lit.n === MOST || k <= 0) {
    return;
  }
  const l = lit.all[lit.n++];
  for (let i = 0; i < 3; i++) {
    l.at[i] = at[i];
  }
  for (let i = 0; i < 4; i++) {
    l.q[i] = q[i];
  }
  l.k = k;
};

/** How much of its light a halberd has `t` seconds after it was let go of, 0 to 1. */
export const powerAt = (t: number): number => {
  const { fails } = LASER;
  for (let i = 1; i < fails.length; i++) {
    const [[t0, a], [t1, b]] = [fails[i - 1], fails[i]];
    if (t < t1) {
      return a + ((b - a) * (t - t0)) / (t1 - t0);
    }
  }
  return 0;
};
