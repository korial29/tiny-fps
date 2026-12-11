import { KIND } from '../../face/features';
import type { Shape } from './types';

/** A new, empty mesh for one shape() call: nothing is shared between calls. */
export const context = (lod: number, xeno: boolean, pit = false): Shape => {
  const [v, j, w, t, c, l, g, c2, cm]: number[][] = [[], [], [], [], [], [], [], [], []];
  /** Far, near, or close; the eye's own body is near: the camera's near plane and the hands' budget hold it. */
  // The eye's own body is close too: its chest, seen looking down, is round (the user, 2026-11-09).
  const tier = [0, 1, 2, 2][lod];
  return { lod, xeno, pit, tier, v, j, w, t, c, l, g, c2, cm, kind: KIND.BODY, uvs: [] };
};

/** Puts a vertex at `p`, of the current kind, on joints `a` and `b` (`k` of the way to `b`); its id. */
export const put = (s: Shape, p: number[], a: number, b: number, k: number) => {
  s.v.push(...p, 0, 0, 0);
  s.g.push(s.kind);
  s.j.push(a, b);
  s.w.push(k);
  return s.w.length - 1;
};
