// The mortar pit's equipment and the ammunition dump's (shared/beachhead/gear.ts): the mortar on its baseplate,
// its rounds in a rack, crates, the rounds' tubes; the stack half under a tarpaulin, shells on a pallet, long crates.
import { GEAR } from '../../../../shared/beachhead/gear';
import { hash } from '../../../../shared/maths/hash';
import type { Vec3 } from '../../../mesh';
import { section, skin } from '../../../shape/sweep';
import { flat } from '../../paint';
import { always, plank } from '../kit';
import { CRATE, PAINTS } from './data';
import {
  block,
  cable,
  casing,
  crate,
  moved,
  pallet,
  pole,
  shell,
  stand,
  turned,
  type At,
} from './kit';
import type { Steps } from '../../../render/detail/steps';

/** The 120 mm mortar: a ribbed baseplate, the tube leaning to the sea under its muzzle cover, a bipod with its spreader, the sight. */
const mortar = (o: Steps) => {
  const at = stand(GEAR.mortar);
  const { olive, drab, steel, dark, canvas } = PAINTS;
  turned(
    o,
    at(0.3, -0.03, 0),
    at(0.3, 0.12, 0),
    [
      [0, 0.4],
      [0.5, 0.41],
      [0.7, 0.37],
      [0.75, 0.2],
      [1, 0.14],
    ],
    flat(drab),
    16,
  );
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3 + 0.3;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    pole(o, at(0.3 + 0.1 * c, 0.1, 0.1 * s), at(0.3 + 0.36 * c, 0.085, 0.36 * s), 0.022, olive, 5);
  }
  const [foot, top] = [at(0.32, 0.12, 0), at(-0.42, 1.5, 0)];
  turned(
    o,
    foot,
    top,
    [
      [0, 0.05],
      [0.03, 0.085],
      [0.1, 0.1],
      [0.14, 0.1],
      [0.15, 0.082],
      [0.55, 0.076],
      [0.56, 0.095],
      [0.62, 0.095],
      [0.63, 0.074],
      [0.86, 0.072],
    ],
    flat(olive),
    14,
  );
  // The cover over the muzzle, tied: not in use.
  turned(
    o,
    at(-0.3, 1.27, 0),
    at(-0.45, 1.55, 0),
    [
      [0, 0.08],
      [0.12, 0.096],
      [0.2, 0.086],
      [0.85, 0.1],
      [1, 0.07],
    ],
    flat(canvas),
    12,
  );
  const collar = at(-0.12, 0.95, 0);
  for (const s of [-1, 1]) {
    pole(o, collar, at(-0.58, 0.02, 0.37 * s), 0.027, drab, 8);
    pole(o, at(-0.36, 0.48, 0.19 * s), at(-0.58, 0.02, 0.37 * s), 0.035, olive, 8);
    turned(
      o,
      at(-0.58, -0.02, 0.37 * s),
      at(-0.58, 0.04, 0.37 * s),
      [
        [0, 0.08],
        [1, 0.06],
      ],
      flat(steel),
      8,
    );
  }
  pole(o, at(-0.47, 0.24, -0.28), at(-0.47, 0.24, 0.28), 0.014, steel);
  // The cross-level screw and the sight's bracket.
  pole(o, at(-0.14, 0.9, -0.2), at(-0.14, 0.9, 0.2), 0.022, steel, 8);
  turned(
    o,
    at(-0.14, 0.9, 0.2),
    at(-0.14, 0.9, 0.24),
    [
      [0, 0.05],
      [1, 0.05],
    ],
    flat(dark),
    10,
  );
  block(o, at, [-0.24, 0.98, -0.2], [-0.12, 1.12, -0.11], flat(dark));
};

/** A mortar round standing on its fins. */
const bomb = (o: Steps, at: At, x: number, y: number, z: number) => {
  const c = PAINTS;
  turned(
    o,
    at(x, y, z),
    at(x, y + 0.56, z),
    [
      [0, 0.05],
      [0.16, 0.05],
      [0.17, 0.022],
      [0.3, 0.024],
      [0.44, 0.052],
      [0.62, 0.06],
      [0.78, 0.045],
      [0.86, 0.026],
      [0.87, 0.028],
      [1, 0.008],
    ],
    [
      [0.31, c.steel],
      [0.6, c.olive],
      [0.64, c.band],
      [0.86, c.olive],
      [1, c.brass],
    ],
    8,
  );
};
/** The rounds' rack: a bench of timber, two rails that hold them, a round to a place. */
const bombs = (o: Steps) => {
  const at = stand(GEAR.bombs);
  const [w, d] = GEAR.bombs.half;
  for (const x of [-w + 0.05, 0, w - 0.05]) {
    for (const z of [-d + 0.04, d - 0.04]) {
      plank(o, at(x, -0.1, z), at(x, 0.62, z), [1, 0, 0], 0.045, 0.035, CRATE.batten, x * 10 + 50);
    }
  }
  for (const z of [-0.18, -0.06, 0.06, 0.18]) {
    plank(o, at(-w, 0.15, z), at(w, 0.15, z), [0, 0, 1], 0.055, 0.016, CRATE.light, z * 100 + 60);
  }
  for (const z of [-d + 0.015, d - 0.015]) {
    for (const y of [0.32, 0.55]) {
      plank(
        o,
        at(-w, y, z),
        at(w, y, z),
        [0, 1, 0],
        0.045,
        0.014,
        CRATE.light,
        y * 100 + z * 10 + 90,
      );
    }
  }
  for (let i = 0; i < 11; i++) {
    for (const z of [-0.12, 0.09]) {
      if (hash(i, z > 0 ? 1 : 0, 441) > 0.14) {
        bomb(o, at, -w + 0.13 + i * 0.169, 0.17, z);
      }
    }
  }
};
const mortarCrates = (o: Steps) => {
  const at = stand(GEAR.mortarCrates);
  crate(o, at, [-0.5, -0.35, 0.5, 0.35], 0, 0.36, 11);
  crate(o, at, [-0.47, -0.33, 0.5, 0.31], 0.37, 0.34, 12);
  casing(o, at, [-0.4, -0.27, 0.3, 0.22], 0.72, 0.25, PAINTS.olive, -1);
};
/** The rounds' fibre tubes, capped, stood in a low crate and leaning on each other. */
const tubes = (o: Steps) => {
  const at = stand(GEAR.tubes);
  crate(o, at, [-0.4, -0.4, 0.4, 0.4], 0, 0.3, 21);
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      const h = (k: number) => hash(i, j, 443 + k);
      if (h(0) < 0.12) {
        continue;
      }
      const [x, z] = [-0.27 + 0.18 * i, -0.27 + 0.18 * j];
      const [dx, dz] = [0.05 * (h(1) - 0.5), 0.05 * (h(2) - 0.5)];
      const top = 0.74 + 0.08 * h(3);
      turned(
        o,
        at(x, 0.25, z),
        at(x + dx, top, z + dz),
        [
          [0, 0.075],
          [0.8, 0.075],
          [0.81, 0.082],
          [0.98, 0.082],
          [1, 0.072],
        ],
        [
          [0.81, PAINTS.sand],
          [1, PAINTS.dark],
        ],
        9,
      );
    }
  }
};

/** The dump's stack on two pallets, four crates high at one end; the tarpaulin over the other. */
const stack = (o: Steps) => {
  const at = stand(GEAR.stack);
  pallet(o, at, [-1.42, -0.58, -0.03, 0.58], 31);
  pallet(o, at, [0.03, -0.58, 1.42, 0.58], 37);
  // The open end: crates and cases as they came.
  for (const [x0, x1] of [
    [0.06, 0.73],
    [0.75, 1.42],
  ]) {
    crate(o, at, [x0, -0.58, x1, 0.0], 0.13, 0.4, 41 + x0 * 10);
    crate(o, at, [x0, 0.02, x1, 0.58], 0.13, 0.4, 42 + x0 * 10);
    crate(o, at, [x0, -0.56, x1, 0.02], 0.54, 0.4, 43 + x0 * 10);
    crate(o, at, [x0, 0.04, x1, 0.6], 0.54, 0.4, 44 + x0 * 10);
  }
  crate(o, at, [0.1, -0.52, 1.36, 0.06], 0.95, 0.36, 51);
  casing(o, at, [0.16, 0.08, 0.76, 0.54], 0.95, 0.3, PAINTS.olive);
  casing(o, at, [0.82, 0.1, 1.38, 0.55], 0.95, 0.27, PAINTS.sand);
  casing(o, at, [0.3, -0.48, 1.1, 0.0], 1.32, 0.27, PAINTS.olive);
  // Under the tarpaulin, what shows at its hem.
  crate(o, at, [-1.38, 0.02, -0.72, 0.55], 0.13, 0.4, 61);
  crate(o, at, [-0.69, 0.02, -0.06, 0.55], 0.13, 0.4, 62);
  crate(o, at, [-1.38, -0.55, -0.06, 0], 0.13, 0.4, 63);
  tarpaulin(o, moved(at, -0.71, 0, 0), 0.74, 0.62, 1.58);
};
/** A tarpaulin over a stack `w` by `d` m either side and `h` m high: its hem in folds, roped down. */
const tarpaulin = (o: Steps, at: At, w: number, d: number, h: number) => {
  const n = 44;
  const ring = (y: number, k: number, fold: number): Vec3[] =>
    section(at(0, y, 0), [1, 0, 0], [0, 0, 1], w * k, d * k, n, 0.32).map((p, i) => {
      const a = (i / n) * 2 * Math.PI;
      const f = fold * (0.6 * Math.sin(9 * a + 1) + 0.4 * Math.sin(14 * a + 4));
      const c = at(0, y, 0);
      return [
        p[0] + (p[0] - c[0]) * f,
        p[1] +
          0.9 * fold * Math.sin(5 * a + 2) +
          (k < 0.9 ? 0.04 * Math.sin(7 * p[0] + 5 * p[2]) : 0),
        p[2] + (p[2] - c[2]) * f,
      ];
    });
  always(o, at(0, 0, 0), v => {
    skin(
      v,
      [
        ring(0.4, 1.0, 0.055),
        ring(0.62, 0.99, 0.04),
        ring(0.95, 0.965, 0.025),
        ring(1.3, 0.96, 0.012),
        ring(h - 0.12, 0.95, 0.006),
        ring(h - 0.03, 0.89, 0),
        ring(h, 0.7, 0),
        ring(h - 0.03, 0.35, 0),
        [at(0, h, 0)],
      ],
      flat(PAINTS.tarp),
    );
    // Darker in the folds' hollows, paler on the top where the dust lies.
    for (let i = 0; i < v.length; i += 10) {
      const k =
        0.72 +
        0.4 * Math.max(v[i + 4], 0) +
        0.14 * Math.sin(23 * v[i] + 9 * v[i + 1]) * Math.sin(17 * v[i + 2]);
      for (const c of [6, 7, 9]) {
        v[i + c] *= k;
      }
    }
  });
  for (const x of [-0.36, 0.34]) {
    const p: Vec3[] = (
      [
        [d * 1.01, 0.2],
        [d * 1.03, 0.6],
        [d * 1.0, 1.3],
        [d * 0.93, h],
        [d * 0.4, h + 0.035],
        [-d * 0.4, h + 0.035],
        [-d * 0.93, h],
        [-d * 1.0, 1.2],
        [-d * 1.03, 0.4],
      ] as [number, number][]
    ).map(([z, y]) => at(x, y, z));
    cable(o, p, 0.012, PAINTS.rope, 4);
  }
};
/** Shells of 155 mm standing on their pallet, strapped. */
const shells = (o: Steps) => {
  const at = stand(GEAR.shells);
  pallet(o, at, [-0.62, -0.55, 0.62, 0.55], 71);
  for (let i = 0; i < 6; i++) {
    for (let j = 0; j < 5; j++) {
      if (i < 5 || j > 1) {
        shell(
          o,
          at,
          [-0.51 + 0.204 * i, 0.13, -0.43 + 0.21 * j],
          0.088,
          0.8 + 0.01 * ((i + j) % 2),
        );
      }
    }
  }
  for (const y of [0.36, 0.58]) {
    const r: Vec3[] = section(at(0, y, 0), [1, 0, 0], [0, 0, 1], 0.615, 0.54, 20, 0.35);
    cable(o, [...r, r[0]], 0.01, PAINTS.steel, 4);
  }
};
const crates = (o: Steps) => {
  const at = stand(GEAR.crates);
  crate(o, at, [-0.52, -0.5, 0.5, 0], 0, 0.42, 81);
  crate(o, at, [-0.5, 0.02, 0.52, 0.5], 0, 0.42, 82);
  crate(o, at, [-0.5, -0.48, 0, 0.5], 0.43, 0.42, 83);
  crate(o, at, [0.02, -0.5, 0.52, 0.46], 0.43, 0.42, 84);
  crate(o, at, [-0.46, -0.44, 0.5, 0.1], 0.86, 0.36, 85);
};
const longCrates = (o: Steps) => {
  const at = stand(GEAR.longCrates);
  casing(o, at, [-0.95, -0.32, 0.93, 0.32], 0.02, 0.38, PAINTS.drab, -1);
  casing(o, at, [-0.9, -0.3, 0.95, 0.3], 0.41, 0.36, PAINTS.olive, -1);
};

/** Both rounds' large pieces. */
export const pits = (o: Steps) => {
  for (const piece of [mortar, bombs, mortarCrates, tubes, stack, shells, crates, longCrates]) {
    piece(o);
  }
};
