// A rocket as the launcher holds it and as it flies: a matte grey body, a dark nose and one orange band.
import type { Vec3 } from '../../mesh';
import { section, skin } from '../flak/shape';
import type { Paint } from '../loft';
import { NOSE, ROCKET_LEN, ROCKET_W } from './constants';
import { band, gunmetal, matte, nose } from './paint';

/** Radius by the distance back from the nose's tip. */
const BODY: [number, number] = [NOSE, ROCKET_W];
const TIP: [number, number][] = [
  [0, 0],
  [0.0005, ROCKET_W * 0.62],
  [0.006, ROCKET_W * 0.86],
  [NOSE, ROCKET_W * 0.9],
];
/** The band: from and to, back from the tip. */
const BAND: [number, number] = [0.04, 0.054];

const X: Vec3 = [1, 0, 0];
const Y: Vec3 = [0, 1, 0];
const turned = (out: number[], rows: [number, number][], n: number, paint: Paint) =>
  skin(out, rows.map(([b, r]) => section([0, 0, b], X, Y, r, r, n)).reverse(), paint);
/**
 * The lengths a rocket is cut to, longest first: one that comes up from inside the collar is no
 * longer than what of it is out, so that its tail never shows behind the collar (TAIL: the collar
 * closes round the upper barrels that far ahead of its back face).
 */
const CUTS = [ROCKET_LEN, 0.155, 0.13, 0.105, 0.08, 0.055, 0.03];
const TAIL = 0.043;
/** Which of CUTS a rocket in its barrel is drawn at, its nose `f` ahead of the collar's back face. */
export const cutOf = (f: number) => {
  const i = CUTS.findIndex(l => l <= f - TAIL + 1e-6);
  return i < 0 ? CUTS.length - 1 : i;
};
const made = new Map<number, number[]>();
/**
 * A rocket, the tip of its nose at the origin, pointing at -z, cut to CUTS[`cut`]. `lod` 1 near,
 * 2 close. Made once a level and length.
 */
export const rocket = (lod: number, cut = 0): number[] => {
  const key = cut * 4 + lod;
  const was = made.get(key);
  if (was) {
    return was;
  }
  const len = CUTS[cut];
  const out: number[] = [];
  const n = lod > 1 ? 9 : 6;
  turned(out, [BODY, [len, ROCKET_W]], n, matte);
  turned(out, lod > 1 ? TIP : [TIP[0], TIP[1], TIP[3]], n, nose);
  if (lod > 1) {
    // Its tail, seen as it slides up the trough: a dark nozzle in a flat end.
    turned(
      out,
      [
        [len, ROCKET_W],
        [len + 0.0003, ROCKET_W * 0.55],
        [len - 0.008, 0],
      ],
      n,
      gunmetal,
    );
    const w = ROCKET_W + 0.0003;
    if (BAND[1] < len) {
      turned(
        out,
        [
          [BAND[0], w],
          [BAND[1], w],
        ],
        n,
        band,
      );
    }
  }
  made.set(key, out);
  return out;
};
