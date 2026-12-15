// The plasma pistol's upper body (the user, 2026-12-15: after a reference picture, its shapes in
// the pistol's own colours): the receiver's long flat deck and bevelled flanks, the panel let into
// the deck, the rod along its top left edge, the taller front block round the emitter with its
// two-prong sight, and the screen's housing at the back. Built in the AXIS frame (data.ts), then
// carried to model space (sidearm.ts) by AXIS: x right, y up, -z forward.
import { basis, place } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { lathe, ring } from '../../shape/lathe';
import type { Paint } from '../loft';
import { shade } from '../paint';
import { chromed } from './paint';

import { flanks } from './flank';
import { greebles } from './greebles';
import { face, prism, repaint } from './prism';
import {
  AXIS_AT,
  AXIS_DROP,
  BLOCK,
  BLOCK_BEVEL,
  BLOCK_F,
  HOUSING,
  HOUSING_BEVEL,
  HOUSING_SCALE,
  HOUSING_SHIFT,
  HOUSING_W,
  PANEL,
  RECEIVER,
  RECEIVER_BEVEL,
  RECEIVER_F,
  ROD,
  ROD_BANDS,
  SCREEN_HALF,
  SIGHT,
  SIGHT_BASE,
  SIGHT_BASE_W,
  SIGHT_X,
} from './data';
import { GLOSS } from '../data/sidearm';

/** The body's frame in model space: right, up and forward along the axis REAR to MUZZLE. */
const A = Math.atan(AXIS_DROP);
export const AXIS: Vec3[] = [
  [1, 0, 0],
  [0, Math.cos(A), -Math.sin(A)],
  [0, -Math.sin(A), -Math.cos(A)],
];
/** A point of the AXIS frame `x` right, `y` up, `f` forward, in the frame (z back). */
const P = (x: number, y: number, f: number): Vec3 => [x, y, -f];
/** A point of the AXIS frame in model space. */
const model = ([x, y, z]: Vec3): Vec3 =>
  [0, 1, 2].map(i => AXIS_AT[i] + AXIS[0][i] * x + AXIS[1][i] * y - AXIS[2][i] * z) as Vec3;

/** A whole section from its right half (top middle round to foot middle), mirrored to the left. */
const whole = (half: [number, number][]): [number, number][] => [
  ...half,
  ...half
    .slice(1, -1)
    .reverse()
    .map(([x, y]): [number, number] => [-x, y]),
];
/** The section `s` pulled in by `d` on each axis toward its middle (`c`): a chamfer's ring. */
const inset = (s: [number, number][], d: number, c = [0, 0]) =>
  s.map(([a, b]): [number, number] => [a - d * Math.sign(a - c[0]), b - d * Math.sign(b - c[1])]);
/** The prism of the section `s` (across, up) through the stations [forward, inset]. */
const along = (
  out: number[],
  s: [number, number][],
  st: number[][],
  paint: Paint,
  caps?: boolean[],
) =>
  prism(
    out,
    st.map(([f, d]) => inset(s, d).map(([x, y]) => P(x, y, f))),
    i => P(0, 0, st[i][0]),
    paint,
    caps,
  );
/** The prism of the side view `s` (forward, up) through the stations [across, inset]. */
const across = (out: number[], s: [number, number][], st: number[][], paint: Paint) => {
  const c = [0, 1].map(k => s.reduce((m, p) => m + p[k] / s.length, 0));
  prism(
    out,
    st.map(([x, d]) => inset(s, d, c).map(([f, y]) => P(x, y, f))),
    i => P(st[i][0], c[1], c[0]),
    paint,
  );
};

/** The screen's face on its housing: its middle (forward, up) and how far it leans up from straight back. */
/** The housing's side view where it stands: HOUSING_SCALE of its drawing about its face's foot, HOUSING_SHIFT forward and up. */
const HOUSED = HOUSING.map(([f, y]): [number, number] => [
  HOUSING[5][0] + (f - HOUSING[5][0]) * HOUSING_SCALE + HOUSING_SHIFT[0],
  HOUSING[5][1] + (y - HOUSING[5][1]) * HOUSING_SCALE + HOUSING_SHIFT[1],
]);
const [FACE_TOP, FACE_FOOT] = [HOUSED[4], HOUSED[5]];
const TILT = Math.atan2(FACE_TOP[0] - FACE_FOOT[0], FACE_TOP[1] - FACE_FOOT[1]);
const MID = [0, 1].map(k => (FACE_TOP[k] + FACE_FOOT[k]) / 2);
/**
 * The screen in model space (display.ts readout() draws on it): its middle, the way it faces (back
 * and up, toward the eye), its up (up its face) and its half width and height.
 */
export const SCREEN = {
  at: model(P(0, MID[1], MID[0])),
  n: model(P(0, Math.sin(TILT), -Math.cos(TILT))).map((v, i) => v - AXIS_AT[i]) as Vec3,
  up: model(P(0, Math.cos(TILT), Math.sin(TILT))).map((v, i) => v - AXIS_AT[i]) as Vec3,
  half: SCREEN_HALF,
};

/** The deck's panel's dark plate, and the screen's glossy black. */
const plate: Paint = shade([0.015, 0.008, 0.035], [0.06, 0.025, 0.12]);
const gloss: Paint = () => GLOSS;

/** The panel let into the deck: a raised bevelled rim round a dark plate, in rings going in. */
const panel = (out: number[]) => {
  const { from, to, w, rim, lift } = PANEL;
  const y = RECEIVER[0][1];
  const c = 0.0015;
  /** The panel's outline `d` in from its edge, `h` over the deck. */
  const outline = (d: number, h: number): Vec3[] => {
    const [x, f0, f1] = [w - d, from + d, to - d];
    return [
      [x - c, f0],
      [x, f0 + c],
      [x, f1 - c],
      [x - c, f1],
      [c - x, f1],
      [-x, f1 - c],
      [-x, f0 + c],
      [c - x, f0],
    ].map(([a, f]) => P(a, y + h, f));
  };
  const rings = [
    outline(0, 0),
    outline(0.0008, lift),
    outline(rim - 0.0008, lift),
    outline(rim, 0.0002),
  ];
  rings
    .slice(1)
    .forEach((b, i) =>
      rings[i].forEach((p, k) =>
        face(
          out,
          [p, rings[i][(k + 1) % 8], b[(k + 1) % 8], b[k]],
          [0, 1, 0],
          i == 1 ? chromed(0.1) : chromed(0.25),
        ),
      ),
    );
  const m = P(0, y + 0.0002, (from + to) / 2);
  const last = rings[3];
  last.forEach((p, k) => face(out, [m, p, last[(k + 1) % 8]], [0, 1, 0], plate));
};

/** The rod along the top left edge, banded, lathed along the axis. */
const rod = (out: number[], lod: number) => {
  const { x, y, r, from, to } = ROD;
  const axes = basis(0, 0);
  const at = P(x, y, from);
  const from0 = out.length;
  lathe(
    out,
    [
      [0, 0],
      [r, 0],
      [r, to - from],
      [0, to - from],
    ],
    lod ? 1 : 0,
    at,
    [1, 1, 1],
    -1,
    axes,
    1,
    lod ? 7 : 3,
  );
  if (lod) {
    for (const f of ROD_BANDS) {
      ring(out, r + 0.0004, 0.0011, 1, P(x, y, f), axes, [1, 1, 1]);
    }
  }
  repaint(out, from0, chromed());
};

/** The receiver, in the AXIS frame. */
const receiverIn = (v: number[]) => {
  const [f0, f1] = RECEIVER_F;
  along(
    v,
    whole(RECEIVER),
    [
      [f0, RECEIVER_BEVEL],
      [f0 + RECEIVER_BEVEL, 0],
      [f1, 0],
    ],
    chromed(),
    // Its front is in the front block.
    [true, false],
  );
};
/** Appends the receiver alone, closed, in model space: where the grip goes up into the body. */
export const receiver = (out: number[]) => {
  const v: number[] = [];
  receiverIn(v);
  place(out, v, AXIS_AT, AXIS, [0, 0, 0], 1);
};

/** Appends the upper body at a level of detail (0 far, 1 near), in model space. */
export const body = (out: number[], lod: number) => {
  const v: number[] = [];
  receiverIn(v);
  const [b0, b1] = BLOCK_F;
  const [e0, e1] = BLOCK_BEVEL;
  along(
    v,
    whole(BLOCK),
    [
      [b0, e0],
      [b0 + e0, 0],
      [b1 - e1, 0],
      [b1, e1],
    ],
    chromed(),
  );
  across(
    v,
    HOUSED,
    [
      [-HOUSING_W, HOUSING_BEVEL],
      [HOUSING_BEVEL - HOUSING_W, 0],
      [HOUSING_W - HOUSING_BEVEL, 0],
      [HOUSING_W, HOUSING_BEVEL],
    ],
    chromed(0.05),
  );
  // The screen, glossy black, a hair out of its face: the counter lights on it (readout()).
  const [sw, sh] = SCREEN_HALF;
  const [n, up] = [
    [Math.sin(TILT), -Math.cos(TILT)],
    [Math.cos(TILT), Math.sin(TILT)],
  ];
  const on = (a: number, b: number) =>
    P(a, MID[1] + up[0] * b + n[0] * 0.0003, MID[0] + up[1] * b + n[1] * 0.0003);
  face(v, [on(-sw, -sh), on(sw, -sh), on(sw, sh), on(-sw, sh)], P(0, n[0], n[1]), gloss);
  if (lod) {
    // The small details: the lit pills, the status lights, the vents, the screws, the seams.
    greebles(
      v,
      (a, b, d) => P(a, MID[1] + up[0] * b + n[0] * d, MID[0] + up[1] * b + n[1] * d),
      sh,
    );
  }
  rod(v, lod);
  if (lod) {
    panel(v);
    across(
      v,
      SIGHT_BASE,
      [
        [-SIGHT_BASE_W, 0.001],
        [0.001 - SIGHT_BASE_W, 0],
        [SIGHT_BASE_W - 0.001, 0],
        [SIGHT_BASE_W, 0.001],
      ],
      chromed(0.15),
    );
    for (const s of [-1, 1]) {
      across(
        v,
        SIGHT,
        SIGHT_X.map(x => [s * x, 0]),
        chromed(0.2),
      );
    }
  }
  flanks(v, lod);
  place(out, v, AXIS_AT, AXIS, [0, 0, 0], 1);
};
