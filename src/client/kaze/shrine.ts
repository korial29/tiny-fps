// One of Kazehime's shrines, as its priest guards it: a stone foot, a red post, a small house under an upswept
// roof with her light in it, a rope and paper charms; struck, then broken to its foot. Its origin is the
// middle of its foot on the floor, its open side to -z; 0.6 m round and 2.2 m high (boss/kaze/data.ts SHRINE_BOX).
import { SHINE } from '../mesh';
import type { Vec3 } from '../mesh';
import { TAU } from '../../shared/physics';
import { clamp } from '../../shared/maths/clamp';
import { fbm } from '../../shared/maths/noise';
import { bar, block, drum, loft } from '../dread/forge';
import type { Ink } from '../dread/forge';
import { blend } from '../shape/vec';
import { steps, stroke, weave } from './cloth';
import {
  ICE,
  INK,
  IRON,
  MOSS,
  OUT,
  PAPER,
  RED,
  ROPE,
  SLATE,
  STEEL,
  STONE,
  WOOD,
} from './data/paint';
import { chance, plain } from './paint';

/** Its looks: whole, struck (under half its health), broken: what is left once it has fallen. */
export const SHRINE = { WHOLE: 0, STRUCK: 1, BROKEN: 2 } as const;
export const SHRINES = 3;

const stone = (q: number, rgb: readonly number[] = STONE): Ink => ({
  layer: -1,
  q,
  tint: p => {
    const n = fbm(p[0] * 9 + 3, p[1] * 8 + p[2] * 9, 5, 3);
    const c = rgb.map(v => v * (0.62 + 0.75 * n));
    return blend(c, MOSS, clamp((n - 0.42) * 2 - p[1] * 1.6 + 0.35, 0, 0.55));
  },
});
const wood = (q: number, rgb: readonly number[] = WOOD): Ink => ({
  layer: -1,
  q,
  tint: p => {
    const n = fbm(p[0] * 22, p[1] * 3 + p[2] * 20, 8, 2);
    return rgb.map(v => v * (0.72 + 0.6 * n));
  },
});
const UP: Vec3 = [0, 1, 0];
const IN: Vec3 = [0, 0, 1];

/** An upright block of `rows` [half width, half depth, height], its corners cut, leaning by `lean` a metre. */
const pile = (
  out: number[],
  rows: readonly (readonly [number, number, number])[],
  cut: number,
  ink: Ink,
  at: Vec3 = [0, 0, 0],
  lean: readonly [number, number] = [0, 0],
  chip = 0,
) =>
  loft(
    out,
    rows.map(([w, d, y]) =>
      block(w, d, Math.min(cut, w * 0.6, d * 0.6), ink.q).map(([x, z], i): Vec3 => {
        const k = chip ? 1 - chip * chance(i, y * 7 + w) : 1;
        return [at[0] + x * k + lean[0] * y, at[1] + y, at[2] + z * k + lean[1] * y];
      }),
    ),
    ink,
  );

/** The roof: two slopes that sweep up to their eaves, thick, a ridge beam and its horns; `gone` how much of its left side is broken off. */
const roof = (out: number[], q: number, gone: number, lean: number) => {
  const top = 2.03;
  const f = (u: number, v: number): Vec3 => {
    const x = (u * 2 - 1) * 0.56;
    const s = v * 2 - 1;
    const run = Math.abs(s);
    // It curves out from the ridge, its corners lifted.
    const y =
      top - 0.33 * run ** 0.72 + 0.075 * run ** 3 + 0.075 * Math.abs(u * 2 - 1) ** 3 * (0.35 + run);
    return [x + lean * (y - 1), y, s * 0.5];
  };
  const [n, m] = [[4, 8, 18][q], [4, 10, 18][q]];
  const us = steps(0, 1, n).filter(u => u >= gone * 0.8);
  const from = us[0];
  weave(
    {
      f: (u, v) => f(gone && u === from ? u + 0.06 * chance(Math.round(v * m), 3) : u, v),
      us,
      vs: steps(0, 1, m),
      away: () => UP,
      dye: (u, v, p) => {
        // Slate tiles, row under row.
        const row = Math.floor(Math.abs(v * 2 - 1) * 7);
        const k =
          0.75 +
          0.35 * chance(row * 13 + Math.floor(u * 14), 2) +
          0.3 * (Math.abs(v * 2 - 1) > 0.9 ? 1 : 0);
        return blend(
          SLATE.map(c => c * 1.5 * k),
          MOSS,
          clamp(fbm(p[0] * 6, p[2] * 6, 4, 2) - 0.5, 0, 0.3) * 1.5,
        );
      },
      layer: -1,
      back: { dye: plain(WOOD), thick: 0.05 },
    },
    () => out,
  );
  const x0 = -0.6 + gone * 1.05;
  bar(
    out,
    [x0, top + 0.012, 0],
    [1, 0, 0],
    UP,
    [
      [0.034, 0.03, 0],
      [0.034, 0.03, 0.6 - x0],
    ],
    0.008,
    wood(q, SLATE),
  );
  if (q) {
    for (const s of gone ? [1] : [1, -1]) {
      // The crossed horns of the gable.
      for (const z of [1, -1]) {
        bar(
          out,
          [s * 0.5, top - 0.05, z * 0.05],
          [s * 0.12, 1, -z * 0.55],
          [1, 0, 0],
          [
            [0.02, 0.026, 0],
            [0.013, 0.02, 0.2],
          ],
          0.005,
          wood(q, RED),
        );
      }
    }
    for (const x of gone ? [0.12] : [-0.2, 0, 0.2]) {
      drum(
        out,
        [x, top + 0.055, -0.075],
        [0, 0, 1],
        [
          [0.026, 0],
          [0.031, 0.075],
          [0.026, 0.15],
        ],
        5 + q * 2,
        wood(q, WOOD),
      );
    }
  }
};

/** A strip of paper folded in zigzag, hung at `at`. */
const slip = (out: number[], at: Vec3, long: number, q: number, seed: number, face: Vec3) => {
  const n = [2, 4, 4][q];
  for (let i = 0; i < n; i++) {
    const [a, b] = [i / n, (i + 1) / n];
    const s = i % 2 ? 0.028 : -0.012;
    stroke(
      out,
      (x, y) => [
        at[0] + x,
        at[1] - y,
        at[2] + 0.02 * Math.sin(y * 9 + seed) + (i % 2) * 0.006 * face[2],
      ],
      [
        [s, a * long, 0.024],
        [s + 0.012, b * long, 0.024],
      ],
      PAPER.map(v => v * (i % 2 ? 0.86 : 1.02)),
      -1,
      face,
    );
  }
};

/** The shrine in its look `n` (SHRINE) at the level `q`: 0 far, 1 near, 2 close. */
export const shrine = (n: number, q: number): number[] => {
  const out: number[] = [];
  const s = stone(q);
  const struck = n === SHRINE.STRUCK;
  // Three courses of stone, the first the widest: what is left of it when it has fallen.
  pile(
    out,
    [
      [0.43, 0.43, 0],
      [0.43, 0.43, 0.13],
      [0.405, 0.405, 0.16],
    ],
    0.09,
    s,
  );
  pile(
    out,
    [
      [0.34, 0.34, 0.15],
      [0.34, 0.34, 0.27],
      [0.315, 0.315, 0.3],
    ],
    0.07,
    s,
    [0, 0, 0],
    [0, 0],
    n ? 0.06 : 0,
  );
  if (n === SHRINE.BROKEN) {
    pile(
      out,
      [
        [0.16, 0.16, 0.29],
        [0.155, 0.155, 0.48],
        [0.06, 0.1, 0.62],
        [0.01, 0.02, 0.7],
      ],
      0.04,
      wood(q),
      [0.02, 0, 0],
      [0.06, 0.03],
      0.35,
    );
    // The house in pieces at its foot, the roof on its edge, its light out.
    for (let i = 0; i < [4, 9, 14][q]; i++) {
      const a = (i * TAU * 0.382) % TAU;
      const r = 0.4 + 0.28 * chance(i, 4);
      const w = 0.05 + 0.07 * chance(i, 6);
      const d: Vec3 = [Math.cos(a * 3), 0.35 * chance(i, 8), Math.sin(a * 3)];
      bar(
        out,
        [Math.sin(a) * r - d[0] * w, 0.05, -Math.cos(a) * r - d[2] * w],
        d,
        UP,
        [
          [w * 0.45, 0.032, 0],
          [w * 0.5, 0.042, w * 1.9],
        ],
        0.012,
        i % 3 ? wood(q, i % 2 ? WOOD : SLATE.map(v => v * 1.4)) : s,
      );
    }
    weave(
      {
        f: (u, v) => [
          -0.38 + 0.74 * u + 0.05 * Math.sin(v * 9),
          0.06 + 0.42 * v * (1 - 0.35 * chance(Math.round(u * 10), 2)),
          -0.42 - 0.12 * v + 0.05 * Math.sin(u * 3),
        ],
        us: steps(0, 1, [3, 8, 12][q]),
        vs: steps(0, 1, [2, 4, 7][q]),
        away: () => [0, 0.4, -1],
        dye: (u, v) =>
          SLATE.map(c => c * (1.1 + 0.8 * chance(Math.floor(u * 9) + 11 * Math.floor(v * 5), 2))),
        layer: -1,
        back: { dye: plain(WOOD), thick: 0.04 },
      },
      () => out,
    );
    slip(out, [0.1, 0.5, -0.19], 0.3, q, 1, [0, 0, -1]);
    return out;
  }
  const lean = struck ? 0.075 : 0;
  pile(
    out,
    [
      [0.13, 0.13, 0.29],
      [0.115, 0.115, 0.36],
      [0.105, 0.105, 0.98],
      [0.2, 0.2, 1.08],
    ],
    0.035,
    wood(q),
    [-lean * 0.3, 0, 0],
    [lean, 0],
  );
  const o = lean * 0.75;
  // The house: its floor, four posts, a back and two sides, a lintel; open ahead.
  pile(
    out,
    [
      [0.36, 0.33, 1.06],
      [0.36, 0.33, 1.13],
    ],
    0.02,
    wood(
      q,
      SLATE.map(v => v * 1.3),
    ),
    [o, 0, 0],
  );
  const wall = wood(q);
  for (const x of [1, -1]) {
    for (const z of q ? [1, -1] : [-1]) {
      pile(
        out,
        [
          [0.03, 0.03, 1.12],
          [0.03, 0.03, 1.74],
        ],
        0.008,
        wood(q, RED),
        [o + x * 0.27, 0, z * 0.24],
      );
    }
    pile(
      out,
      [
        [0.014, 0.22, 1.12],
        [0.014, 0.22, 1.74],
      ],
      0.004,
      wall,
      [o + x * 0.265, 0, 0],
    );
  }
  pile(
    out,
    [
      [0.27, 0.014, 1.12],
      [0.27, 0.014, 1.74],
    ],
    0.004,
    wall,
    [o, 0, 0.23],
  );
  bar(
    out,
    [o - 0.33, 1.7, -0.255],
    [1, 0, 0],
    UP,
    [
      [0.028, 0.036, 0],
      [0.028, 0.036, 0.66],
    ],
    0.008,
    wood(q, RED),
  );
  roof(out, q, struck ? 0.34 : 0, lean);
  // Her light: a mirror of ice on its stand; struck, cracked and dim.
  const lit = struck ? ICE.map(v => v * 0.55) : ICE;
  drum(
    out,
    [o, 1.42, -0.02],
    [0, 0, -1],
    [
      [0.165, -0.02],
      [0.175, 0.0],
      [0.165, 0.02],
      [0.142, 0.024],
    ],
    [8, 16, 28][q],
    { layer: SHINE, q, tint: () => STEEL },
    [1, 0],
  );
  drum(
    out,
    [o, 1.42, -0.043],
    [0, 0, -1],
    [
      [0.145, 0],
      [0.1, 0.008],
      [0.004, 0.012],
    ],
    [8, 16, 28][q],
    { layer: -2, q, tint: p => lit.map(v => v * (1.15 - 2.6 * Math.hypot(p[0] - o, p[1] - 1.42))) },
    [0, 1],
  );
  pile(
    out,
    [
      [0.1, 0.05, 1.13],
      [0.05, 0.03, 1.27],
    ],
    0.01,
    { layer: SHINE, q, tint: () => IRON },
    [o, 0, -0.02],
  );
  if (struck) {
    for (const way of [
      [
        [-0.13, 1.5],
        [-0.05, 1.46],
        [-0.02, 1.4],
        [0.06, 1.38],
        [0.12, 1.3],
      ],
      [
        [-0.02, 1.4],
        [-0.06, 1.34],
        [-0.05, 1.29],
      ],
      [
        [0.06, 1.38],
        [0.09, 1.45],
        [0.07, 1.53],
      ],
    ]) {
      stroke(
        out,
        (x, y) => [o + x, y, -0.062],
        way.map(([x, y]) => [x, y, 0.006]),
        OUT,
        -1,
        [0, 0, -1],
      );
    }
    // The splits in its foot.
    stroke(
      out,
      (x, y) => [x, y, -0.347],
      [
        [-0.1, 0.285, 0.009],
        [-0.07, 0.24, 0.006],
        [-0.1, 0.2, 0.005],
        [-0.08, 0.165, 0.002],
      ],
      INK,
      -1,
      [0, 0, -1],
    );
  }
  // The rope across its front and round it, thick in its middle, and its paper.
  const sag = (x: number) => 1.655 + 0.55 * x * x - (struck ? 0.09 * clamp(0.3 - x, 0, 0.6) : 0);
  weave(
    {
      f: (u, v) => {
        const x = (v * 2 - 1) * 0.31;
        const r =
          (0.018 + 0.017 * (1 - (v * 2 - 1) ** 2)) * (1 + 0.16 * Math.sin(u * TAU * 2 + v * 34));
        return [o + x, sag(x) + Math.cos(u * TAU) * r, -0.315 + Math.sin(u * TAU) * r];
      },
      us: steps(0, 1, [4, 6, 9][q]),
      vs: steps(0, 1, [4, 16, 34][q]),
      away: p => [0, p[1] - sag(p[0] - o), p[2] + 0.315],
      dye: (u, v) => ROPE.map(c => c * (0.7 + 0.45 * Math.sin(u * TAU * 2 + v * 34) ** 2)),
      layer: -1,
      closed: true,
    },
    () => out,
  );
  for (const [i, x] of (struck ? [-0.02, 0.2] : [-0.2, 0, 0.2]).entries()) {
    slip(out, [o + x, sag(x) - 0.02, -0.33], 0.25, q, i, [0, 0, -1]);
  }
  // A charm pasted down each side of the post.
  for (const z of [-1, 1]) {
    stroke(
      out,
      (x, y) => [o * 0.6 + x, y, z * 0.112],
      [
        [0, 0.56, 0.05],
        [0, 0.88, 0.05],
      ],
      PAPER,
      -1,
      IN.map(v => v * z) as Vec3,
    );
    stroke(
      out,
      (x, y) => [o * 0.6 + x, y, z * 0.116],
      [
        [0, 0.79, 0.027],
        [0, 0.85, 0.027],
      ],
      RED,
      -1,
      IN.map(v => v * z) as Vec3,
    );
    stroke(
      out,
      (x, y) => [o * 0.6 + x, y, z * 0.116],
      [
        [-0.004, 0.6, 0.007],
        [0.006, 0.76, 0.01],
      ],
      INK,
      -1,
      IN.map(v => v * z) as Vec3,
    );
  }
  return out;
};
