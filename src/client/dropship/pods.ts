// The dropship's four lift pods: the stub wings swept out to them from the hull (the X seen from
// above), the nacelle under each, the duct with its team-painted rim, the fan's dark well and hub.
// The blades turn: blades() builds one fan's, in its own frame, for draw.ts to spin.
import type { Vec3 } from '../mesh';
import {
  BLADES,
  DARK,
  GEAR,
  POD_H,
  POD_IN,
  POD_R,
  POD_TILT,
  POD_Y,
  PODS,
  STEEL,
  WING_C,
  WING_ROOT_X,
  WING_ROOT_Z,
  WING_T,
  WING_Y,
} from '../../shared/tactics/dropship/data';
import type { Axes } from './parts';
import { slab, turned } from './parts';

/** Each pod's centre and axes (right, the duct's axis tilted forward, its back), mirrored in x. */
export const podFrames = (): { c: Vec3; axes: Axes }[] =>
  PODS.flatMap(([x, z]) =>
    [-1, 1].map(side => ({
      c: [side * x, POD_Y, z] as Vec3,
      axes: [
        [1, 0, 0],
        [0, Math.cos(POD_TILT), -Math.sin(POD_TILT)],
        [0, Math.sin(POD_TILT), Math.cos(POD_TILT)],
      ] as Axes,
    })),
  );

/**
 * turned()'s frame for a lathe along the pod's axis (its second, A): place() runs the profile along
 * its third and wants right × up = -third, so up is right × A.
 */
const lathed = ([X, A]: Axes): Axes => [
  X,
  [X[1] * A[2] - X[2] * A[1], X[2] * A[0] - X[0] * A[2], X[0] * A[1] - X[1] * A[0]],
  A,
];

const add = (c: Vec3, [X, Y, Z]: Axes, x: number, y: number, z: number): Vec3 => [
  c[0] + X[0] * x + Y[0] * y + Z[0] * z,
  c[1] + X[1] * x + Y[1] * y + Z[1] * z,
  c[2] + X[2] * x + Y[2] * y + Z[2] * z,
];

/** The four pods and their wings, the rims in `paint`; each pod less its wing goes to its own of `each`, when given. */
export const pods = (all: number[], lod: number, paint: number[], each?: number[][]) => {
  const n = lod ? 16 : 8;
  for (const [i, { c, axes }] of podFrames().entries()) {
    const side = Math.sign(c[0]);
    const front = c[2] < 0;
    wing(all, lod, [side * WING_ROOT_X, WING_Y, WING_ROOT_Z[front ? 0 : 1]], c, side);
    const out = each?.[i] ?? all;
    const base = add(c, axes, 0, -POD_H / 2, 0);
    const L = lathed(axes);
    const [r, q, h] = [POD_R, POD_IN, POD_H];
    // The duct: its outer wall, the lips rolled over, its inner wall, closed.
    // Far, the outer wall alone with the top lip in the team's paint (the rim seen from above).
    const duct: [number, number][] = lod
      ? [
          [q, 0],
          [r, 0],
          [r, h - 0.12],
          [r - 0.07, h],
        ]
      : [
          [r, 0],
          [r, h],
        ];
    turned(out, duct, n, base, L, STEEL);
    if (lod) {
      // The top lip in the team's paint (what the tactics camera sees of the ring), the inner wall bare.
      turned(
        out,
        [
          [r - 0.07, h],
          [q, h],
        ],
        n,
        base,
        L,
        paint,
      );
      turned(
        out,
        [
          [q, h],
          [q, 0],
        ],
        n,
        base,
        L,
        STEEL,
      );
    }
    // The team's band round the duct's upper wall.
    const band: [number, number][] = lod
      ? [
          [r, h - 0.38],
          [r + 0.03, h - 0.35],
          [r + 0.03, h - 0.15],
        ]
      : [
          [r, h],
          [q, h],
        ];
    turned(out, band, n, base, L, paint);
    // The fan's well (dark, facing up) and the hub's dome over it.
    turned(
      out,
      [
        [q + 0.01, h * 0.45],
        [0, h * 0.45],
      ],
      n,
      base,
      L,
      DARK,
    );
    if (lod) {
      turned(
        out,
        [
          [0.26, h * 0.45],
          [0, h * 0.78],
        ],
        8,
        base,
        L,
        GEAR,
      );
      // The nacelle under the duct, between the wing and the duct's foot: a chamfered block.
      slab(
        out,
        add(c, axes, -side * 0.1, -h / 2 - 0.25, 0),
        axes,
        [0.3, 0.28, 0.75],
        0.12,
        STEEL,
        -1,
        true,
      );
      // The exhaust nozzle at the nacelle's rear.
      turned(
        out,
        [
          [0.22, 0],
          [0.22, 0.25],
          [0, 0.25],
        ],
        8,
        add(c, axes, -side * 0.1, -h / 2 - 0.25, 0.7),
        [axes[0], [0, -1, 0], [0, 0, 1]].map(v => v as Vec3) as Axes,
        DARK,
      );
    }
  }
};

/** A stub wing from its root on the hull to the pod at `c`, swept on the diagonal. */
const wing = (out: number[], lod: number, root: Vec3, c: Vec3, side: number) => {
  // To the pod's inner wall, a little short of its centre.
  const tip: Vec3 = [c[0] - side * POD_R * 0.6, WING_Y, c[2] - Math.sign(c[2]) * 0.3];
  const d: Vec3 = [tip[0] - root[0], 0, tip[2] - root[2]];
  const len = Math.hypot(d[0], d[2]);
  const X: Vec3 = [d[0] / len, 0, d[2] / len];
  const Z: Vec3 = [-X[2], 0, X[0]];
  const mid: Vec3 = [(root[0] + tip[0]) / 2, WING_Y, (root[2] + tip[2]) / 2];
  // Along its length the slab's Z, so its long edges take the chamfer.
  slab(
    out,
    mid,
    [Z, [0, 1, 0], X],
    [WING_C / 2, WING_T / 2, len / 2],
    lod ? 0.1 : 0,
    STEEL,
    -1,
    true,
  );
};

/**
 * One fan's blades in its own frame (its axis +y, at the duct's middle): BLADES thin slabs pitched
 * round the hub, for draw.ts to turn.
 */
export const blades = () => {
  const out: number[] = [];
  const len = POD_IN - 0.3;
  for (let k = 0; k < BLADES; k++) {
    const a = (k * 2 * Math.PI) / BLADES;
    const X: Vec3 = [Math.cos(a), 0, Math.sin(a)];
    const p = 0.45;
    // Across the blade (its chord), pitched by p about its length.
    const C: Vec3 = [-Math.sin(a) * Math.cos(p), Math.sin(p), Math.cos(a) * Math.cos(p)];
    const N: Vec3 = [
      X[1] * C[2] - X[2] * C[1],
      X[2] * C[0] - X[0] * C[2],
      X[0] * C[1] - X[1] * C[0],
    ];
    const r = 0.26 + len / 2;
    slab(out, [X[0] * r, POD_H * 0.05, X[2] * r], [C, N, X], [0.12, 0.015, len / 2], 0, GEAR);
  }
  return out;
};
