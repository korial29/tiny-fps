// The overhead view's cut-away (render/cut/, 2026-12-20): the spots the scenery is cut open round,
// filled each frame without a new array (PERFORMANCE.md rules 4 and 6).
import type { PlayerState } from '../../../shared/types';
import { CUT_SPOTS } from './data';

/** The spots as the shader reads them (glsl.ts Cu): feet x, y, z and the radius, four floats each; `n` filled from the first. */
export interface Cut {
  at: Float32Array;
  n: number;
}

export const createCut = (): Cut => ({ at: new Float32Array(CUT_SPOTS * 4), n: 0 });

/** The filled spots' squared distances from the look, nearest first, beside `at`. */
const far = new Float64Array(CUT_SPOTS);

/** One runner into the spots, kept in order of distance from (x, z): past the CUT_SPOTS nearest, not kept. */
const add = (cut: Cut, p: PlayerState, x: number, z: number, r: number) => {
  const d = (p.x - x) ** 2 + (p.z - z) ** 2;
  let i = cut.n;
  if (i === CUT_SPOTS) {
    if (d >= far[i - 1]) {
      return;
    }
    i--;
  } else {
    cut.n++;
  }
  for (; i > 0 && far[i - 1] > d; i--) {
    far[i] = far[i - 1];
    cut.at.copyWithin(i * 4, i * 4 - 4, i * 4);
  }
  far[i] = d;
  cut.at[i * 4] = p.x;
  cut.at[i * 4 + 1] = p.y;
  cut.at[i * 4 + 2] = p.z;
  cut.at[i * 4 + 3] = r;
};

/**
 * Fills `cut` with the runners drawn (`runners`, and `me` when given) that stand, the CUT_SPOTS
 * nearest the ground point looked at (`look`) on the ground's plane, each cut open `r` metres round;
 * the rest of the spots emptied (radius 0), so the shader's loop stops at the first of them.
 */
export const cutRound = (
  cut: Cut,
  runners: readonly PlayerState[],
  me: PlayerState | undefined,
  look: readonly number[],
  r: number,
) => {
  cut.n = 0;
  const x = look[0];
  const z = look[2];
  for (const p of runners) {
    if (!p.down) {
      add(cut, p, x, z, r);
    }
  }
  if (me && !me.down) {
    add(cut, me, x, z, r);
  }
  cut.at.fill(0, cut.n * 4);
  return cut;
};
