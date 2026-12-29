// The Krigare ship's four drums, staved and hooped like casks, a round shield's spokes and boss over each rotor; the
// oak beams that carry them; the shoulder plates and the tusks of the fore pair; and one rotor of axe blades.
import { basis, unit } from '../../../mesh';
import type { Vec3 } from '../../../mesh';
import type { Axes } from '../../../dropship/parts';
import { along } from '../../../shape/vec';
import { KRIGARE as K } from '../data';
import {
  about as middled,
  beam,
  bent,
  lathed,
  paired,
  panel,
  pipe,
  sides,
  stud,
  toned,
  worn,
} from '../kit';
import type { Rotor } from '../types';
import { DRUM, DRUMS, DRUM_TILT } from './data';

const [T, S] = [Math.cos(DRUM_TILT), Math.sin(DRUM_TILT)];
const AXES: Axes = [
  [1, 0, 0],
  [0, T, -S],
  [0, S, T],
];
/** A place about a drum's middle: `a` round it from its outer side toward the bow, `q` off its shaft, `y` up it. */
const about = (c: readonly number[], a: number, q: number, y: number): Vec3 =>
  along(along(along(c as Vec3, AXES[0], q * Math.cos(a)), AXES[2], -q * Math.sin(a)), AXES[1], y);
const TAU = 2 * Math.PI;

const drum = (o: number[], { c, r, h }: (typeof DRUMS)[number]) => {
  const n = DRUM.staves;
  const inner = r - DRUM.wall;
  // Staves, a little proud in their middle.
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * TAU, ((i + 1) / n) * TAU];
    panel(
      o,
      1,
      2,
      (u, v) =>
        about(
          c,
          a + (b - a) * (0.03 + 0.94 * u),
          r - 0.07 + 0.06 * Math.sin(v * Math.PI),
          (v - 0.5) * h,
        ),
      worn(K.timber, i, 60 + r, 0.2),
      { from: c as Vec3, t: [0, 0], edge: false },
    );
  }
  const L = AXES[1];
  // What shows between the staves.
  lathed(
    o,
    [
      [r - 0.075, -h / 2],
      [r - 0.075, h / 2],
    ],
    15,
    c as Vec3,
    L,
    K.soot,
  );
  // The rims, the inner wall, the well and the coals' light under it.
  const lip = (y: number, up: number) =>
    lathed(
      o,
      (up > 0
        ? [
            [r + 0.02, -0.12],
            [r + 0.02, 0],
            [r - 0.05, 0.06],
            [inner + 0.04, 0.06],
            [inner - 0.02, -0.02],
          ]
        : [
            [inner - 0.02, 0.02],
            [r - 0.05, -0.06],
            [r + 0.02, 0],
            [r + 0.02, 0.12],
          ]) as [number, number][],
      15,
      along(c as Vec3, L, y),
      L,
      K.iron,
    );
  lip(h / 2, 1);
  lip(-h / 2, -1);
  lathed(
    o,
    [
      [inner - 0.01, h / 2],
      [inner - 0.01, -h / 2],
    ],
    15,
    c as Vec3,
    L,
    toned(K.iron, 0.6),
  );
  lathed(
    o,
    [
      [inner, -0.12],
      [0, -0.12],
    ],
    12,
    c as Vec3,
    L,
    K.soot,
  );
  lathed(
    o,
    [
      [0, -0.2],
      [inner, -0.2],
    ],
    12,
    c as Vec3,
    L,
    K.soot,
  );
  lathed(
    o,
    [
      [inner * 0.62, -h * 0.42],
      [inner * 0.8, -h * 0.42],
    ],
    15,
    c as Vec3,
    L,
    K.ember,
  );
  for (const y of [-0.17, 0.17]) {
    lathed(
      o,
      [
        [r - 0.02, y * h - 0.055],
        [r + 0.025, y * h - 0.04],
        [r + 0.025, y * h + 0.04],
        [r - 0.02, y * h + 0.055],
      ],
      15,
      c as Vec3,
      L,
      K.steel,
    );
  }
  for (let i = 0; i < 10; i++) {
    const a = ((i + 0.5) / 10) * TAU;
    stud(o, about(c, a, r - DRUM.wall / 2, h / 2 + 0.05), L, 0.045, K.steel);
  }
  // Over the rotor: four spokes to a boss.
  for (let i = 0; i < 4; i++) {
    const a = ((i + 0.5) / 4) * TAU;
    beam(
      o,
      [
        about(c, a, 0.1, h / 2 + 0.13),
        about(c, a, r * 0.55, h / 2 + 0.11),
        about(c, a, r - 0.08, h / 2 + 0.05),
      ],
      [0.11, 0.06],
      K.steel,
      { up: L, open: true },
    );
  }
  lathed(
    o,
    [
      [0.3, 0.05],
      [0.3, 0.12],
      [0.24, 0.17],
      [0.16, 0.27],
      [0, 0.32],
    ],
    10,
    along(c as Vec3, L, h / 2),
    L,
    K.iron,
  );
  lathed(
    o,
    [
      [0, -0.12],
      [0.13, -0.12],
      [0.13, h / 2 + 0.1],
    ],
    7,
    c as Vec3,
    L,
    K.soot,
  );
};

/** The shoulder: three plates over the drum's outer side, each lapped over the next, studded. */
const shoulder = (o: number[], { c, r, h }: (typeof DRUMS)[number]) => {
  for (let k = 2; k >= 0; k--) {
    const wide = 1.75 - 0.18 * k;
    const f = (u: number, v: number): Vec3 => {
      const a = 0.35 + (u * 2 - 1) * wide;
      const drop = 0.34 * Math.sin((v * Math.PI) / 2);
      return about(
        c,
        a,
        r + 0.05 + 0.055 * k + 0.13 * v,
        h / 2 + 0.17 - 0.3 * k - drop + 0.06 * Math.cos(a - 0.35),
      );
    };
    panel(o, 12, 2, f, worn(K.iron, k, 80, 0.14), {
      from: c as Vec3,
      t: [0, 0.045],
      back: K.soot,
      edge: K.steel,
      rims: [false, true, true, true],
    });
    for (let i = 0; i < 9; i++) {
      const u = (i + 0.5) / 9;
      const p = f(u, 0.8);
      stud(o, along(p, [0, 0, 0]), unit([p[0] - c[0], 0.25, p[2] - c[2]]), 0.05, K.steel);
    }
  }
  // Its tusk, curved ahead and up.
  const root = about(c, 1.15, r + 0.1, 0.12);
  const tusk = bent(
    [
      root,
      along(root, [0.16, 0.02, -0.55]),
      along(root, [0.1, 0.32, -1.12]),
      along(root, [-0.12, 0.86, -1.4]),
    ],
    4,
  );
  pipe(o, tusk, t => 0.15 * (1 - t) ** 0.65 + 0.008, 8, K.horn);
  pipe(o, tusk.slice(0, 3), 0.175, 8, K.steel);
  pipe(o, tusk.slice(5, 7), 0.135, 8, K.steel);
};

/** The four drums, each about its rotor's middle, in rotors()' order. */
export const drums = (): number[][] =>
  DRUMS.flatMap((d, k) =>
    sides(o => {
      drum(o, d);
      if (!k) {
        shoulder(o, d);
      }
    }),
  ).map((v, i) => middled(v, rotors()[i].c));

/** The beams that carry them. */
export const carriers = (out: number[]) =>
  paired(out, o => {
    for (const { c, r } of DRUMS) {
      // Two beams from the hull into its foot.
      for (const s of [-0.5, 0.5]) {
        const z = c[2] + s * r;
        beam(
          o,
          [
            [1, c[1] - 0.3, z],
            [c[0] - 0.3, c[1] - 0.28, z],
          ],
          [0.24, 0.26],
          K.oak,
        );
        beam(
          o,
          [
            [1.86, c[1] - 0.29, z],
            [2.02, c[1] - 0.29, z],
          ],
          [0.29, 0.31],
          K.steel,
        );
      }
    }
  });

/** Where the four rotors turn. */
export const rotors = (): Rotor[] =>
  DRUMS.flatMap(({ c }) =>
    ([1, -1] as const).map(s => ({
      c: along([s * c[0], c[1], c[2]], AXES[1], 0.16),
      axes: AXES,
      way: s,
    })),
  );

/** One rotor: axe blades round a hub, their beards forward. It serves the drums of both sizes. */
export const rotor = (): number[] => {
  const out: number[] = [];
  const tip = DRUMS[1].r - DRUM.wall - 0.05;
  for (let k = 0; k < DRUM.blades; k++) {
    const [X, , F] = basis((k / DRUM.blades) * TAU, 0);
    panel(
      out,
      3,
      1,
      (u, v) => {
        const q = 0.16 + (tip - 0.16) * u;
        const w = 0.07 + 0.2 * u ** 2.2;
        const s = (v * 2 - 1) * w + 0.05 * u;
        return along(along([0, -0.4 * s * (1 - 0.4 * u), 0], X, q), F, s);
      },
      toned(K.steel, 1.1),
      { from: [0, -4, 0], t: [-0.012, 0.012], back: K.iron, edge: K.steel },
    );
  }
  lathed(
    out,
    [
      [0.18, -0.06],
      [0.18, 0.06],
      [0, 0.1],
    ],
    10,
    [0, 0, 0],
    [0, 1, 0],
    K.iron,
  );
  return out;
};
