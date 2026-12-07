import { TAU } from '../../../shared/physics';
import type { Vec3 } from '../../mesh';
import { CORNER, FOOT, GREY, PALE, VENT } from '../constants';
import { loft, onShell, pow, quad, sheet, sub, unit } from '../maths';
import type { Spot } from '../maths';
import { cross } from '../../mesh';
import {
  FRAME_CAP,
  FRAME_FLARE,
  FRAME_IN,
  FRAME_KNOT,
  FRAME_LIP,
  INSIDE,
  INSIDE_OUT,
  LYING,
  SLAT_OUT,
  SLAT_SPAN,
  SLAT_W,
} from '../data';

/**
 * Builds one intake of INTAKES (its frame, dark inside and slats), `plate` points round, into
 * `into`.
 */
export const intakePart = (intake: number[], plate: number, into: number[]) => {
  const [u, y, w, h, slats, upright, out] = intake;
  // A frame on the shell where it is: across its surface along `side` and up, out along `n`.
  const [o, n] = onShell(u, y, 0);
  const flat = n[1] > LYING;
  const up = unit(
    sub(flat ? [0, 0, -1] : [0, 1, 0], n.map(v => v * (flat ? -n[2] : n[1])) as Vec3),
  );
  const side = cross(up, n);
  const at = (a: number, b: number, c: number): Vec3 =>
    [0, 1, 2].map(k => o[k] + side[k] * a + up[k] * b + n[k] * c) as Vec3;
  const ring = (t: number, k: number, c: number): Vec3 => {
    const th = t * TAU;
    return at(w * k * pow(Math.cos(th), 2 / CORNER), h * k * pow(Math.sin(th), 2 / CORNER), c);
  };
  // The frame: from inside the shell out to its lip, then in to the opening's edge.
  loft(
    (t, s) => {
      const [k, c] =
        s < 0.5
          ? [1 + FRAME_FLARE * (1 - 2 * s), FOOT + (out - FOOT) * 2 * s]
          : [1 - (FRAME_IN * (2 * s - 1) * FRAME_LIP) / Math.min(w, h), out];
      return ring(t, k, c);
    },
    s => at(0, 0, FOOT + (out - FOOT) * s),
    plate,
    [0, FRAME_KNOT, 0.5, 1],
    [at(0, 0, FOOT), at(0, 0, out - FRAME_CAP)],
    PALE,
    into,
  );
  // The dark inside, a little in from the lip, and the slats across it.
  const dark = Array.from(
    { length: plate },
    (_, i) => [ring(i / plate, INSIDE, out + INSIDE_OUT), n] as Spot,
  );
  sheet([[[at(0, 0, out + INSIDE_OUT), n]], dark], VENT, -1, into);
  for (let i = 1; i <= slats; i++) {
    const f = (2 * i) / (slats + 1) - 1;
    const [a0, b0] = upright
      ? [f * w * SLAT_SPAN, -h * SLAT_SPAN]
      : [-w * SLAT_SPAN, f * h * SLAT_SPAN];
    const [a1, b1] = upright ? [a0, h * SLAT_SPAN] : [w * SLAT_SPAN, b0];
    const t = upright ? [SLAT_W, 0] : [0, SLAT_W];
    quad(
      into,
      [
        at(a0 - t[0], b0 - t[1], out + SLAT_OUT),
        at(a1 - t[0], b1 - t[1], out + SLAT_OUT),
        at(a1 + t[0], b1 + t[1], out + SLAT_OUT),
        at(a0 + t[0], b0 + t[1], out + SLAT_OUT),
      ],
      n,
      GREY,
    );
  }
};
