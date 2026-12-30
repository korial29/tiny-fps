import { TAU } from '../../shared/physics';
import { clamp } from '../../shared/maths/clamp';
import { add, cross, unit } from '../mesh';
import type { Vec3 } from '../mesh';

import { X } from './constants';
import { FINGER_R, SHELL, STRAP, THICK, WRIST_LIGHTS, tube } from './fingers';
import type { Ring } from './fingers';
import { palmAt, palmNormal } from './palm';
import type { Row } from './palm';
import { along } from './reach';
import type { Root } from './weld';
import {
  BLOCK_BEVEL,
  BLOCK_SIDES,
  BUCKLE_H,
  BUCKLE_IN,
  BUCKLE_W,
  KNUCKLE_GAP,
  KNUCKLE_X,
  LIGHT_H,
  LIGHT_W,
  PAD_H,
  PAD_K,
  PAD_OVER,
  PAD_SHADE,
  PAD_SIDES,
  PAD_W,
  PAD_Z,
  SHELL_D,
  SHELL_END,
  SHELL_FROM,
  SHELL_MID,
  SHELL_H,
  SHELL_OVER,
  SHELL_RINGS,
  SHELL_SIDES,
  SHELL_STEP,
  SHELL_SWELL,
  SHELL_Z,
  SINEW_BACK,
  SINEW_HAIR,
  SINEW_IN,
  SINEW_ON,
  SINEW_OVER,
  SINEW_R,
  SINEW_RISE,
  SINEW_ROOT,
  SINEW_RUN,
  SINEW_SIDES,
  STITCHES,
  STITCH_DASH,
  STITCH_HALF,
  STITCH_L,
  STITCH_OVER,
  STITCH_SHADE,
  STITCH_SQUARE,
  STITCH_W,
  STITCH_Z,
  STRAP_FROM,
  STRAP_ROUND,
  STRAP_SHADE,
  STRAP_SINK,
  STRAP_TIP,
} from './data/gear';
import { kit } from '../classes/kit';
import { cells, mean, quad } from '../shape/emit';

/**
 * The xeno's tendons over the back of its hand, through `put`: each from the wrist straight
 * to its finger's root and on along the finger's first bone, `first(f)` (the user, 2026-11-17: in
 * line with it). `PALM` is the palm's rows and `roots` the fingers' (weld()).
 */
export const sinews = (
  put: (p: Vec3, n: Vec3) => void,
  PALM: Row[],
  roots: Root[],
  first: (f: number) => Vec3,
) => {
  /** The top of the palm's back at (x, z). */
  const top = (x: number, z: number): Vec3 => {
    const n = Math.min(
      Math.max(
        PALM.findIndex(r => r[0] > z),
        1,
      ),
      PALM.length - 1,
    );
    const [a, b] = [PALM[n - 1], PALM[n]];
    const f = clamp((z - a[0]) / (b[0] - a[0]));
    const [y, w, h] = [1, 2, 3].map(k => a[k] + (b[k] - a[k]) * f);
    return [x, y + h * Math.sqrt(Math.max(1 - (x / w) ** 2, 0)) + SINEW_OVER, z];
  };
  roots.forEach(([at], f) => {
    const d1 = first(f);
    const up = unit(cross(d1, X));
    const r = FINGER_R * THICK[f];
    // On the finger: over its root, then down into its first bone.
    const [on, end] = SINEW_ON.map((l, k) =>
      add(along(at, d1, l), up.map(v => v * r * SINEW_RISE[k]) as Vec3),
    );
    // The same line back to the wrist, a little drawn in toward its middle.
    const back = SINEW_BACK.map(z => {
      const u = (SINEW_ROOT - z) / SINEW_RUN;
      return top((at[0] - d1[0] * (SINEW_ROOT - z)) * (1 - SINEW_IN * u), z);
    });
    const pts = [...back, on, end];
    tube(
      pts.map((c, k): Ring => {
        // Out of the wrist as a hair (tube() starts on a ring), into the bone as a point.
        const w = k == pts.length - 1 ? 0 : k ? SINEW_R : SINEW_HAIR;
        return [c, [w, 0, 0], [0, w, 0]];
      }),
      SINEW_SIDES,
      put,
    );
  });
};

/**
 * A tactical glove's gear, through `put` (the user, 2026-11-09: more detail): a hard shell over the
 * knuckles, a padded plate on the back with its stitching, a strap round the wrist with its buckle,
 * or the marine's lit buttons (`lights`). `PALM` is the palm's rows; `ink`
 * sets the colour `put` writes and `lay` its layer.
 */
export const gear = (
  put: (p: Vec3, n: Vec3) => void,
  PALM: Row[],
  tint: number[],
  lights: boolean,
  CS: number,
  ink: (f: (r: number) => number[]) => void,
  lay: (l: number) => void,
  /** The ninja's (Grip's `kote`): a padded ridge and a steel plate in this layer (ninja/tekko.ts), no stitched pad. */
  kote?: number,
) => {
  /** The back of the palm at `z` forward and `x` across, its height in the hand. */
  const back = (z: number, x = 0) => {
    const k = PALM.findIndex(r => r[0] > z);
    const [a, b] = [PALM[k - 1], PALM[k]];
    const t = (z - a[0]) / (b[0] - a[0]);
    const [y, w, h] = [1, 2, 3].map(i => a[i] + (b[i] - a[i]) * t);
    return y + h * Math.sqrt(Math.max(1 - (x / w) ** 2, 0));
  };
  /** The others': a hard shell over the knuckles, a padded plate on the back with its stitching. */
  const shellAndPad = () => {
    // The knuckles' shell: a hard ridge across their backs, swelling over each.
    ink(() => SHELL);
    tube(
      Array.from({ length: SHELL_RINGS }, (_, i) => SHELL_FROM + i * SHELL_STEP).map(
        (x, i, a): Ring => {
          // A swell over each knuckle (the fingers 2.25 cm apart), the ends rounded off.
          const swell = 1 + SHELL_SWELL * Math.cos(((x - KNUCKLE_X) / KNUCKLE_GAP) * TAU);
          const e = clamp((-SHELL_FROM - Math.abs(x - SHELL_MID)) / SHELL_STEP);
          // Each end a ring of almost nothing then a point: tube() starts on a ring.
          const k = i == a.length - 1 ? 0 : swell * Math.max(Math.sqrt(e * (2 - e)), SHELL_END);
          return [
            [-x, back(SHELL_Z, x) + SHELL_OVER, SHELL_Z],
            [0, SHELL_H * k, 0],
            [0, 0, SHELL_D * k],
          ];
        },
      ),
      SHELL_SIDES,
      put,
    );
    // A padded plate on the back of the hand, and the strap round the wrist with its buckle.
    ink(() => tint.map(v => v * PAD_SHADE));
    tube(
      PAD_Z.map((z, i): Ring => {
        const k = PAD_K[i];
        return [
          [0, back(z) + PAD_OVER, z],
          [PAD_W * k, 0, 0],
          [0, PAD_H * k, 0],
        ];
      }),
      PAD_SIDES,
      put,
    );
    // Its stitching, light dashes round it a little inside its edge.
    ink(() => tint.map(v => v * STITCH_SHADE));
    const top = (x: number, z: number): Vec3 => [
      x,
      back(z) + PAD_OVER + PAD_H * Math.sqrt(Math.max(1 - (x / PAD_W) ** 2, 0)) + STITCH_OVER,
      z,
    ];
    const loop = (t: number): number[] => {
      // Round a rounded rectangle, 3 cm by 3.4, from 0 to 1.
      const a = t * TAU;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      return [
        STITCH_W * Math.sign(c) * Math.abs(c) ** STITCH_SQUARE,
        STITCH_Z + STITCH_L * Math.sign(s) * Math.abs(s) ** STITCH_SQUARE,
      ];
    };
    for (let i = 0; i < STITCHES; i++) {
      const [a, b] = [loop(i / STITCHES), loop((i + STITCH_DASH) / STITCHES)];
      const d = unit([b[0] - a[0], 0, b[1] - a[1]]);
      const w: Vec3 = [-d[2] * STITCH_HALF, 0, d[0] * STITCH_HALF];
      const q = [a, b].flatMap(([x, z]) => [top(x + w[0], z + w[2]), top(x - w[0], z - w[2])]);
      for (const v of [q[0], q[2], q[3], q[0], q[3], q[1]]) {
        put(v, [0, 1, 0]);
      }
    }
  };
  if (kote === undefined) {
    shellAndPad();
  } else {
    kit.ninja.tekko(put, back, tint, kote, ink, lay);
  }
  ink(() => tint.map(v => v * STRAP_SHADE));
  // On the palm's own skin, the heel of the hand's pad with it, the same way off it all round
  // (2026-12-30): an ellipse of its own, the pad came out through it and the rest stood in a bead.
  const [z0, z1] = [PALM[0][0] + STRAP_FROM, PALM[0][0] + STRAP_FROM + STRAP.w];
  const worn = (z: number, out: number, tip: number) =>
    Array.from({ length: CS + 1 }, (_, i): [Vec3, Vec3] => {
      const a = ((i % CS) * TAU) / CS;
      const n = palmNormal(PALM, a, z);
      return [along(palmAt(PALM, a, z), n, out), unit([n[0], n[1], n[2] + tip])];
    });
  const rows = [
    worn(z0, -STRAP_SINK, -STRAP_TIP),
    worn(z0 + STRAP_ROUND, STRAP.out, 0),
    worn(z1 - STRAP_ROUND, STRAP.out, 0),
    worn(z1, -STRAP_SINK, STRAP_TIP),
  ];
  cells(rows.length - 1, CS, q => {
    const at = q.map(([r, i]) => rows[r][i]);
    quad(
      at.map(v => v[0]),
      mean(at.map(v => v[1])),
      k => put(...at[k]),
    );
  });
  const zb = (z0 + z1) / 2;
  const yb = palmAt(PALM, TAU / 4, zb)[1] + STRAP.out;
  /** A small block on the strap's back, `x` across, `w` and `d` its half sizes, `h` high. */
  const block = (x: number, w: number, d: number, h: number) =>
    tube(
      [x - w, x - w * BLOCK_BEVEL, x + w * BLOCK_BEVEL, x + w].map((q, i): Ring => {
        const s = i % 3 ? 1 : i ? 0 : 0.1;
        return [
          [q, yb, zb],
          [0, h * s, 0],
          [0, 0, d * s],
        ];
      }),
      BLOCK_SIDES,
      put,
    );
  if (!lights) {
    ink(() => SHELL);
    block(0, BUCKLE_W, STRAP.w / 2 - BUCKLE_IN, BUCKLE_H);
  } else {
    // Lit: unshaded, they bloom.
    lay(-2);
    for (const [x, c] of WRIST_LIGHTS) {
      ink(() => c);
      block(x, LIGHT_W, LIGHT_W, LIGHT_H);
    }
    lay(-1);
  }
};
