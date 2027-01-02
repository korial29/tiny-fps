// What of the landing nobody sees and is not drawn (2027-01-02, its frame on the GPU): what the cliffs' lip hides from
// whoever is under it, and the sand's shadow on itself. No DOM.
import { ENDS } from '../../shared/beachhead/climb';
import { LIP_Y } from '../../shared/beachhead/cliff';
import { BUNKERS, FRAME } from '../../shared/beachhead/frame';
import type { SightOf } from '../render/cells';
import { STRIDE, type Vec3 } from '../mesh';
import { areaAt, triangles } from '../shape/triangles';

/** A line along the beach inside the rock or the clifftop's ground wherever one is between its ends, x and y (unseen.test.ts). */
export const LIP = [104.5, LIP_Y - 0.25] as const;
const within = (z: number) => z > -ENDS && z < FRAME.wide + ENDS;

/**
 * Decor.sight, each run by its own points: from under the lip one shows only over it, when it stands higher from
 * the lip than the eye's own line to it goes on.
 */
export const overLip: SightOf = (v, [{ n, first, count }]) => {
  const [x, y] = LIP;
  // A run's steepest point seen from the lip.
  const steep = Float64Array.from({ length: n }, (_, r) => {
    let most = -Infinity;
    for (let i = first[r]; i < first[r] + count[r] && most < Infinity; i++) {
      const o = i * STRIDE;
      const on = v[o] > x && within(v[o + 2]);
      most = Math.max(most, on ? (v[o + 1] - y) / (v[o] - x) : Infinity);
    }
    return most;
  });
  const shown = new Uint8Array(n);
  return (_, eye) => {
    const under = eye[0] < x && eye[1] < y && within(eye[2]);
    const line = under ? (y - eye[1]) / (x - eye[0]) : -Infinity;
    for (let r = 0; r < n; r++) {
      shown[r] = +(steep[r] >= line);
    }
    return shown;
  };
};

/**
 * The sand `v` with the triangles that cast no shadow first, and how many vertices they have: a ray to the sun from
 * any place on a sheet of ground that meets it again goes in by a face turned away from the sun, so the others add
 * nothing to its map.
 */
export const sunFirst = (v: number[], sun: Vec3): [number[], number] => {
  const [lit, rest]: number[][] = [[], []];
  triangles(v, 0, ([t]) => {
    const n = areaAt(v, t);
    const up = Math.sign(n[1]) * (n[0] * sun[0] + n[1] * sun[1] + n[2] * sun[2]);
    // By the bunkers all of it casts: their concrete is seen from under the sheet, through its back.
    const by = Math.abs(v[t] - BUNKERS[0][0] - 4) < 16;
    const to = up > 0.05 * Math.hypot(...n) && !by ? lit : rest;
    for (let i = t; i < t + 3 * STRIDE; i++) {
      to.push(v[i]);
    }
  });
  return [lit.concat(rest), lit.length / STRIDE];
};
