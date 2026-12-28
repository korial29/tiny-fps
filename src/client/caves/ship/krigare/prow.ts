// The Krigare ship's prow: the oak stem in iron hoops rising into a beast's head, its curled horns and its lit eyes,
// the ram under it; and the stern's posts.
import { unit } from '../../../mesh';
import type { Vec3 } from '../../../mesh';
import { KRIGARE as K } from '../data';
import { beam, bent, block, lathed, paired, panel, pipe, stud, toned } from '../kit';
import type { Coat } from '../kit';
import { HORN, STEM } from './data';
import { side } from './hull';

/** The skull and the jaw in rings: z, half width, the underside, the top. */
const SKULL = [
  [-5.78, 0.17, 4.05, 4.4],
  [-6.0, 0.25, 4.02, 4.52],
  [-6.22, 0.27, 4.06, 4.55],
  [-6.42, 0.2, 4.1, 4.42],
  [-6.7, 0.15, 4.12, 4.32],
  [-6.92, 0.14, 4.1, 4.29],
  [-7.0, 0.09, 4.13, 4.24],
] as const;
const JAW = [
  [-5.95, 0.17, 3.9, 4.06],
  [-6.3, 0.17, 3.82, 3.98],
  [-6.65, 0.12, 3.82, 3.94],
  [-6.85, 0.08, 3.86, 3.95],
] as const;

const loft = (out: number[], rows: readonly (readonly number[])[], coat: Coat) => {
  const n = rows.length - 1;
  const mid = rows[1];
  panel(
    out,
    n,
    12,
    (u, v) => {
      const k = Math.min(n - 1, Math.floor(u * n));
      const t = u * n - k;
      const [z, w, a, b] = rows[k].map((x, i) => x + (rows[k + 1][i] - x) * t);
      const s = v * 2 * Math.PI;
      const sq = (x: number) => Math.sign(x) * Math.abs(x) ** 0.7;
      return [w * sq(Math.cos(s)), (a + b) / 2 + ((b - a) / 2) * sq(Math.sin(s)), z];
    },
    coat,
    { from: [0, (mid[2] + mid[3]) / 2, (rows[0][0] + rows[n][0]) / 2], t: [0, 0], edge: false },
  );
  // Its two ends.
  for (const [z, w, a, b] of [rows[0], rows[n]]) {
    block(out, [0, (a + b) / 2, z], [w * 0.8, ((b - a) / 2) * 0.8, 0.015], coat, 0.02);
  }
};

export const prow = (out: number[]) => {
  const stem = bent(STEM, 4);
  beam(out, stem, [0.32, 0.5], K.oak, { up: [0, 0, 1], k: t => 1 - 0.32 * t });
  // An iron shoe along its fore edge, hoops round it.
  beam(
    out,
    stem.slice(2).map(([x, y, z], i): Vec3 => [x, y - (i < 5 ? 0.1 : 0), z - 0.22 + 0.004 * i]),
    [0.16, 0.12],
    K.steel,
    {
      up: [0, 0, 1],
      k: t => 1 - 0.3 * t,
    },
  );
  for (const i of [5, 7, 10, 12, 15]) {
    const [p, q] = [stem[i], stem[i + 1]];
    const d = unit([0, q[1] - p[1], q[2] - p[2]]);
    beam(
      out,
      [
        [0, p[1] - d[1] * 0.07, p[2] - d[2] * 0.07],
        [0, p[1] + d[1] * 0.07, p[2] + d[2] * 0.07],
      ],
      [0.42 - i * 0.004, 0.62 - i * 0.012],
      K.iron,
      { up: [0, 0, 1] },
    );
  }
  // The head.
  loft(out, SKULL, K.iron);
  loft(out, JAW, toned(K.iron, 0.85));
  beam(
    out,
    [
      [0, 4.56, -5.8],
      [0, 4.62, -6.2],
      [0, 4.44, -6.5],
      [0, 4.36, -6.96],
    ],
    [0.1, 0.08],
    K.steel,
  );
  paired(out, o => {
    // The brow over a lit eye; the nostril; the teeth.
    beam(
      o,
      [
        [0.05, 4.47, -6.52],
        [0.22, 4.47, -6.36],
        [0.3, 4.42, -6.05],
      ],
      [0.09, 0.1],
      K.steel,
    );
    block(o, [0.215, 4.36, -6.37], [0.035, 0.035, 0.06], K.eye, 0.015);
    block(o, [0.1, 4.25, -6.97], [0.03, 0.025, 0.04], K.soot, 0.01);
    for (let i = 0; i < 5; i++) {
      const z = -6.45 - i * 0.1;
      const x = 0.15 - i * 0.012;
      lathed(
        o,
        [
          [0.028, 0],
          [0, i === 4 ? 0.17 : 0.1],
        ],
        4,
        [x, 4.12, z],
        [0, -1, 0],
        K.horn,
      );
      if (i < 4) {
        lathed(
          o,
          [
            [0.024, 0],
            [0, 0.08],
          ],
          5,
          [x - 0.02, 3.93, z + 0.05],
          [0, 1, 0],
          K.horn,
        );
      }
    }
    // The horn, ringed at its root.
    const horn = bent(HORN, 3);
    pipe(o, horn, t => 0.125 * (1 - t) ** 0.7 + 0.008, 8, K.horn);
    pipe(o, horn.slice(0, 3), 0.145, 8, K.steel);
    pipe(o, horn.slice(4, 6), 0.115, 8, K.steel);
    // The mane down the neck: iron blades laid back.
    for (let i = 0; i < 4; i++) {
      const y = 4.12 - i * 0.27;
      const z = -5.85 - i * 0.05;
      panel(
        o,
        3,
        1,
        (u, v) => [
          (0.14 + 0.16 * u) * (1 - 0.35 * v * u),
          y - 0.3 * u + 0.05 * Math.sin(v * 3),
          z + 0.42 * u + (v - 0.5) * 0.3 * (1 - 0.75 * u),
        ],
        toned(K.iron, 1.15 - 0.08 * i),
        { from: [0, y - 0.1, z], t: [0, 0.03], back: K.iron, edge: K.steel },
      );
    }
    // The straps that tie the ram to the bows.
    for (const y of [1.62, 1.98]) {
      // Along the planks, wherever they are that high.
      const strap = [-6.0, -5.75, -5.5, -5.25, -5, -4.75, -4.5].map((z): Vec3 => {
        const [x, q] = Array.from({ length: 21 }, (_, i) => side(z, i / 20, 0.07)).reduce((a, b) =>
          Math.abs(b[1] - y - 0.1) < Math.abs(a[1] - y - 0.1) ? b : a,
        );
        return [Math.max(0.17, x), Math.min(q, y + 0.12), z];
      });
      beam(o, strap, [0.13, 0.06], K.iron, { up: [1, 0, -0.4], laid: true });
      for (const i of [2, 4, 6]) {
        stud(o, [strap[i][0] + 0.03, strap[i][1], strap[i][2]], unit([1, 0, -0.45]), 0.04, K.steel);
      }
    }
  });
  // The ram: a forged beak.
  const beak: Vec3[] = [
    [0, 1.86, -5.5],
    [0, 1.88, -6.1],
    [0, 1.86, -6.55],
    [0, 1.78, -6.95],
  ];
  beam(out, beak, [0.42, 0.58], K.iron, {
    k: t => (t < 0.7 ? 1 - 0.35 * t : 0.76 * (1 - (t - 0.7) / 0.32)),
  });
  beam(
    out,
    [
      [0, 1.87, -6.02],
      [0, 1.87, -6.2],
    ],
    [0.46, 0.62],
    K.steel,
  );
};

/** The stern's posts either side of the ramp, curled out to a horn's tip, and the lintel between them. */
export const sternPosts = (out: number[]) => {
  paired(out, o => {
    const post = bent(
      [
        [1.52, 1.0, 4.66],
        [1.56, 2.4, 4.72],
        [1.66, 3.5, 4.86],
        [1.86, 4.1, 5.2],
      ],
      3,
    );
    beam(o, post, [0.26, 0.24], K.oak, { up: [1, 0, 0], k: t => 1 - 0.3 * t });
    const tip = bent([post[8], [1.9, 4.32, 5.34], [2.12, 4.5, 5.3], [2.3, 4.46, 5.1]], 3);
    pipe(o, tip, t => 0.105 * (1 - t) ** 0.7 + 0.008, 8, K.horn);
    for (const i of [1, 4, 7]) {
      const p = post[i];
      beam(o, [p, post[i + 1]], [0.32, 0.3], K.steel, { up: [1, 0, 0] });
    }
  });
};
