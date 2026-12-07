import {
  KIND,
  IRIS_R,
  MOUTH_Y,
  PUPIL_R,
  ball,
  iris,
  lid,
  lidEdge,
  lipLine,
  white,
} from '../../face/features';
import {
  FLESH,
  WHITE,
  IRIS,
  LIP,
  SHADE,
  BROW,
  LINE,
  GLINT,
  PUPIL,
  LASH,
  TEETH,
  fem,
  section,
  bell,
  step,
  clamp,
  onHead,
} from '../head';
import { patch } from './patch';
import type { Head } from './types';

/** The far face: flat marks just off the head, no eyes, lids or teeth. */
export const marks = (hd: Head) => {
  // Far, a face is a few pixels: a dark mark for each eye, one for the mouth and a nose, just
  // off the plain head, are what tells it from the back of a head.
  const egg = (x: number, y: number) => {
    const [rx, zf] = section(y);
    const e = 1.9 + 0.45 * clamp((y - 1.59) / 0.07);
    return -zf * (1 - (x / rx) ** e) ** (1 / e);
  };
  const mark = (x: number[], y: number[], col: number[]) =>
    patch(
      hd,
      KIND.MARK,
      2,
      2,
      false,
      (i, r) => [x[i], y[r], egg(x[i], y[r]) - 0.003],
      () => col,
    );
  mark([0.018, 0.047], [1.682, 1.698], [LASH, IRIS, 0.35]);
  mark([0.019, 0.05], [1.706, 1.715], [BROW, FLESH, 0.3]);
  mark([0, 0.023], [MOUTH_Y - 0.0038, MOUTH_Y + 0.0032], [LINE, LIP, 0.35]);
  const NOSE = [1.648, 1.659, 1.7];
  patch(
    hd,
    KIND.MARK,
    2,
    3,
    false,
    (i, r) => [
      i * (r > 1 ? 0.006 : 0.014),
      NOSE[r],
      egg(0, NOSE[r]) + (i ? 0.003 : -[0.003, 0.023, 0.001][r]),
    ],
    () => [FLESH, FLESH, 0],
  );
};

/** The eyes (the white, the iris, the glint close), the lids and the lashes; the teeth close. */
export const eyes = (hd: Head) => {
  const { tier } = hd.s;
  const close = tier > 1;
  const surf = (x: number, y: number) => onHead(Math.abs(x), y);
  const sides = close ? 14 : 8;
  const round = (i: number) => (2 * Math.PI * i) / sides;
  // The white: the ball, in the lids' shadow toward its rim, and its sides back into the head.
  const W = close ? [0, 0.45, 0.75, 0.93, 1, 1.5] : [0, 0.6, 1, 1.5];
  patch(
    hd,
    KIND.WHITE,
    sides,
    W.length,
    true,
    (i, r) => white(W[r], round(i)),
    // Shaded to its rim, more under the upper lid and into the corners: a white seen in the open
    // is never flat (the user, 2026-12-04: they read as a doll's).
    (i, r) => {
      const a = round(i);
      const rim = Math.min(W[r], 1);
      return [
        WHITE,
        SHADE,
        Math.min(
          0.1 +
            0.5 * rim ** 2 +
            0.3 * rim * Math.max(Math.sin(a), 0) +
            0.15 * rim * Math.cos(a) ** 2,
          0.85,
        ),
      ];
    },
  );
  // The caruncle, near and close: a small pink mound in the inner corner, between the lids.
  patch(
    hd,
    KIND.WHITE,
    5,
    2,
    true,
    (i, r) => {
      const a = (2 * Math.PI * i) / 5;
      const cy = (lidEdge(true, -0.88) + lidEdge(false, -0.88)) / 2;
      const [x, y] = [
        white(0.9, Math.PI)[0] + 0.0011 * r * Math.cos(a),
        cy + 0.0008 * r * Math.sin(a),
      ];
      return [x, y, ball(x, y) - 0.0004 * (1 - r)];
    },
    (_, r) => [LIP, SHADE, 0.25 + 0.35 * r],
  );
  // The iris on it: a dark pupil, the iris, a darker ring round it.
  const I = close ? [0, 0.34, 0.44, 0.8, 1] : [0, 0.42, 1];
  patch(
    hd,
    KIND.IRIS,
    sides,
    I.length,
    true,
    (i, r) => iris(I[r], round(i)),
    (_, r) =>
      I[r] * IRIS_R < PUPIL_R * 1.01 ? [PUPIL, PUPIL, 0] : [IRIS, PUPIL, I[r] == 1 ? 0.45 : 0],
  );
  // The light caught in each eye, close only: a speck over the pupil's edge, up and to the
  // runner's right in both. It glows, and stays as the iris moves under it.
  if (close) {
    patch(
      hd,
      KIND.WHITE,
      6,
      2,
      true,
      (i, r, m) => {
        const p = iris(0, 0);
        const [x, y] = [
          p[0] + m * 0.0019 + 0.0011 * r * Math.cos(i),
          p[1] + 0.0021 + 0.0011 * r * Math.sin(i),
        ];
        return [x, y, ball(x, y) - 0.0007];
      },
      () => [GLINT, GLINT, 0],
    );
  }
  // The lids, from their roots under the skin to their edges on the ball; a line of lashes
  // along the upper one's edge, a fainter one along the lower one's.
  const S = close ? [0, 0.4, 0.75, 1] : [0, 0.55, 1];
  const cols = close ? 11 : 7;
  for (const upper of [true, false]) {
    patch(
      hd,
      upper ? KIND.LID_U : KIND.LID_L,
      cols,
      S.length,
      false,
      (i, r) => lid(upper, (2 * i) / (cols - 1) - 1, S[r], 0, surf),
      (_, r) =>
        S[r] == 1
          ? [FLESH, LASH, upper ? 0.9 + 0.1 * fem : 0.3]
          : upper && S[r] > 0.5
            ? // The lash line thick along the upper lid's edge (hers darker, LASH).
              [FLESH, LASH, 0.2 + 0.25 * fem]
            : [FLESH, SHADE, upper && S[r] > 0.5 ? 0.08 : 0],
      (i, r) => [(2 * i) / (cols - 1) - 1, S[r]],
    );
  }
  // The lashes: a fringe off the upper lid's edge, forward and up, longer to the outer corner.
  // Hers are long (the user, 2026-11-12); his a trace, so the two skins keep the same triangles.
  patch(
    hd,
    KIND.LID_U,
    cols,
    2,
    false,
    (i, r) => {
      const t = (2 * i) / (cols - 1) - 1;
      const p = lid(true, t, 1, 0, surf);
      const l = r * (fem ? 0.0045 + 0.0045 * step(-0.6, 0.9, t) : 0.0006) * (1 - t ** 4);
      // Rooted a hair in front of the lid's edge: vertices of its own, or the fringe would be a fold of the lid.
      return [p[0] + 0.5 * l * Math.max(t, 0), p[1] + 0.0003 + 0.8 * l, p[2] - 0.0003 - 0.55 * l];
    },
    () => [LASH, LASH, 0],
    i => [(2 * i) / (cols - 1) - 1, 1],
  );
  // The teeth, close only: an arch behind each lip, the incisors in front and the rows going
  // back round the curve, a shadow between two teeth, the canine a little longer; the upper
  // row on the skull, the lower one on the jaw, a little behind it (the bite). Hidden by the
  // closed lips; the mouth opening (POCKET in features.ts) shows them.
  if (close) {
    // Across from the middle: the two incisors, the canine, two premolars (a shadow at each even
    // column), the back, near the mouth's corner: the cigar's bite (CH.BITE) shows them.
    const TOOTH = [0, 0.0024, 0.0047, 0.0068, 0.0088, 0.0112, 0.0135, 0.016, 0.0185, 0.021, 0.0225];
    const z0 = surf(0, MOUTH_Y) + 0.004;
    for (const upper of [true, false]) {
      const d = upper ? 1 : -1;
      // The upper row's edge 2 mm under the line between the lips, the lower one's 1.5 mm over it;
      // a row between the root and the edge keeps the shade at the gum, the tooth white below it.
      const rows = upper ? [0.0075, 0.0035, -0.0016, -0.0021] : [0.0075, 0.0045, -0.0001, -0.0006];
      patch(
        hd,
        KIND.TEETH,
        TOOTH.length,
        rows.length,
        false,
        (i, r) => {
          const x = TOOTH[i];
          const tip = r > 1 ? 0.0008 * bell(x - 0.0112, 0.002) : 0;
          const y = lipLine(x) + d * (rows[r] - tip);
          const z =
            Math.max(z0 + 22 * x * x, surf(x, y) + 0.0035) +
            (upper ? 0 : 0.0016) +
            (r == 3 ? 0.0012 : 0);
          return [x, y, z];
        },
        (i, r) =>
          r == 0
            ? [TEETH, SHADE, 0.6]
            : i == TOOTH.length - 1
              ? [TEETH, SHADE, 0.6]
              : i % 2 == 0
                ? [TEETH, SHADE, 0.2]
                : [TEETH, TEETH, 0],
        () => [upper ? 0 : 0.22, 0, 0],
      );
    }
  }
};
