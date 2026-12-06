// The rocket launcher's drum, which turns: six open barrels between steel fins round a dark hub.
import { ROCKET_TUBES } from '../../../shared/rocket/constants';
import type { Vec3 } from '../../mesh';
import { STRIDE } from '../../mesh';
import { section, skin } from '../flak/shape';
import { AXIS_AHEAD, AXIS_UP, DRUM, NOSE, P, REACH, SIXTH } from './constants';
import { gunmetal, hollow, matte, nose, steel } from './paint';
import { solid } from './shape';
import type { Spot } from './shape';

const HUB = 0.0435;
/** How much of a fin's outer edges is cut off close up. */
const EDGE = 0.0016;
/**
 * A fin's outline by how far ahead it is: from and to (out of the axis), and half its width at both.
 * Its front is cut square and thick, a chisel rather than a swept blade.
 */
const FIN: [number, number[]][] = [
  [0.06, [0.034, 0.089, 0.0025, 0.0085]],
  [0.24, [0.034, 0.089, 0.0025, 0.0085]],
  [DRUM.tip, [0.058, 0.087, 0.0022, 0.006]],
];
const made: number[][] = [];
/** The drum, built about its own axis (the origin at the collar's back face, -z forward). `lod` 0 far, 1 near, 2 close. Made once a level. */
export const drum = (lod: number): number[] => {
  if (made[lod]) {
    return made[lod];
  }
  const out: number[] = [];
  for (let k = 0; k < ROCKET_TUBES; k++) {
    const a = DRUM.feed + (k + 0.5) * SIXTH;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const spot = (r: number, w: number): Spot => [r * c - w * s, r * s + w * c];
    solid(
      out,
      (lod ? FIN : [FIN[0], FIN[2]]).map(([f, [r0, r1, w0, w1]]) => [
        f,
        lod > 1
          ? // Its outer edges cut, to catch the light.
            [
              spot(r0, -w0),
              spot(r1 - EDGE, -w1),
              spot(r1, EDGE - w1),
              spot(r1, w1 - EDGE),
              spot(r1 - EDGE, w1),
              spot(r0, w0),
            ]
          : lod
            ? [spot(r0, -w0), spot(r1, -w1), spot(r1, w1), spot(r0, w0)]
            : [spot(r0, 0), spot(r1, -w1), spot(r1, w1)],
      ]),
      steel,
    );
  }
  const n = lod > 1 ? 12 : 6;
  const tube = (rows: number[][]) =>
    rows.map(([f, r]) => section(P(0, f, 0), [1, 0, 0], [0, 1, 0], r, r, n));
  if (lod) {
    skin(
      out,
      tube([
        [0.06, HUB],
        [0.195, HUB],
      ]),
      hollow,
    );
    // Its nose: a steel cone, a hole in its end.
    skin(
      out,
      tube([[0.194, HUB], [0.225, 0.016], ...(lod > 1 ? [[0.225, 0.01]] : []), [0.212, 0]]),
      gunmetal,
    );
  } else {
    // Far: the six rockets as one grey drum with a dark front.
    skin(
      out,
      tube([
        [0.06, 0.074],
        [REACH.seated - NOSE, 0.074],
      ]),
      matte,
    );
    skin(
      out,
      tube([
        [REACH.seated - NOSE, 0.074],
        [REACH.seated, 0],
      ]),
      nose,
    );
  }
  const o: Vec3 = P(0, 0, 0);
  for (let i = 0; i < out.length; i += STRIDE) {
    for (let d = 0; d < 3; d++) {
      out[i + d] -= o[d];
    }
  }
  return (made[lod] = out);
};
/** Where the drum's origin is in the gun's space. */
export const DRUM_AT: Vec3 = [0, AXIS_UP, -AXIS_AHEAD];
