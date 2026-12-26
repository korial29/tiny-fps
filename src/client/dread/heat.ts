// What burns in the Dreadnought: the reactor in its back, the stacks over it, the vents, the reactor bare in
// its chest, its eye and its lens. The lit pieces are apart, so that they can go out.
import { add, mix } from '../mesh';
import type { Vec3 } from '../mesh';
import { TAU } from '../../shared/physics';
import { armour, hideOf, layOn } from './barrel';
import { bar, block, decal, drum, flat, oblong } from './forge';
import type { Ink } from './forge';
import { by, sized } from './bench';
import type { Build } from './bench';
import { JOINT as J, POINTS } from './data/joints';
import { CHEST, FLAP, HEAD, HULL, LOUVRES, REACTOR, SLIT, STACK } from './data/hull';
import { COBALT, EYE, GLOWING, GUNMETAL, HOT, IRON, SLATE, OUT, STEEL } from './data/paint';
import { coat, light, metal } from './paint';
import type { State } from './paint';

const skin = hideOf(HULL);
const BACK: Vec3 = [0, 0, 1];
const AHEAD: Vec3 = [0, 0, -1];

/** Hotter toward the middle: white, orange, red over `r` metres round `c`; dark when it is out. */
const fire = (c: Vec3, r: number, { dead, q }: State): Ink => ({
  layer: -2,
  q,
  tint: p => {
    if (dead) {
      return OUT;
    }
    const k = Math.min(1, Math.hypot(p[0] - c[0], p[1] - c[1]) / r) * 2;
    return k < 1 ? mix(HOT[0], HOT[1], k) : mix(HOT[1], HOT[2], k - 1);
  },
});

/** Bars across a round mouth, from `r0` to `r1` out of its middle. */
const vanes = (o: number[], c: Vec3, way: Vec3, n: number, r0: number, r1: number, ink: Ink) => {
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) * TAU) / n;
    const d: Vec3 = [Math.cos(a), Math.sin(a), 0];
    bar(
      o,
      add(c, [d[0] * r0, d[1] * r0, 0]),
      d,
      way,
      [
        [0.034, 0.03, 0],
        [0.018, 0.022, r1 - r0],
      ],
      0.008,
      ink,
      [1, 0],
    );
  }
};

/** The housings, which stay whatever burns. */
export const reactor: Build = b => {
  const o = b.on(J.HULL);
  const { at, housing, vanes: n } = REACTOR;
  const c = at as unknown as Vec3;
  drum(o, c, BACK, housing, by(b, 11, 22, 38), metal(GUNMETAL, b, true), [0, 0]);
  vanes(o, add(c, [0, 0, 0.29]), BACK, n, 0.1, 0.4, metal(IRON, b));
  drum(
    o,
    add(c, [0, 0, 0.26]),
    BACK,
    [
      [0.11, 0],
      [0.12, 0.02],
      [0.12, 0.06],
      [0.08, 0.08],
    ],
    by(b, 8, 16, 24),
    metal(STEEL, b, true),
  );
  // Four clamps of armour round its rim.
  for (const a of [45, 135, 225, 315]) {
    const [s, k] = [Math.sin((a * Math.PI) / 180), Math.cos((a * Math.PI) / 180)];
    const d: Vec3 = [s, k, 0];
    bar(
      o,
      add(c, [s * 0.4, k * 0.4, 0.22]),
      d,
      BACK,
      [
        [0.13, 0.13, 0],
        [0.12, 0.15, 0.05],
        [0.1, 0.12, 0.14],
        [0.08, 0.06, 0.2],
      ],
      0.03,
      coat(COBALT, b, 3),
    );
  }
  for (const s of [1, -1]) {
    const foot: Vec3 = [s * STACK.at[0], STACK.at[1], STACK.at[2]];
    const { way, r, long } = STACK;
    drum(
      o,
      foot,
      way as unknown as Vec3,
      [
        [r * 1.35, 0],
        [r * 1.35, 0.16],
        [r, 0.2],
        [r, long - 0.1],
        [r * 1.2, long - 0.08],
        [r * 1.2, long],
        [r * 0.9, long],
        [r * 0.85, long - 0.05],
      ],
      by(b, 6, 10, 20),
      metal(GUNMETAL, b, true),
      [0, 0],
    );
  }
};
/** The reactor's own light, its cells and the mouths of the stacks. */
export const core: Build = b => {
  const o = b.on(J.HULL);
  const c = REACTOR.at as unknown as Vec3;
  drum(o, c, BACK, REACTOR.dish, by(b, 14, 26, 40), fire(c, 0.37, b), [0, 1]);
  const cell = light(b.dead ? OUT : HOT[1], b);
  const lay = flat(add(c, [0, 0, 0.34]), BACK, [0, 1, 0]);
  for (let i = 0; i < REACTOR.cells; i++) {
    const a = ((i + 0.5) * TAU) / REACTOR.cells;
    decal(
      o,
      (u, v, h) => lay(0.42 * Math.sin(a) + u, 0.42 * Math.cos(a) + v, h),
      [block(0.028, 0.028, 0.016, b.q)],
      0.004,
      cell,
    );
  }
  // The spine's slots, over it and under it.
  for (const [t, w] of [
    [3.12, 0.56],
    [3.19, 0.5],
    [3.26, 0.42],
    [2.05, 0.46],
  ]) {
    decal(o, layOn(skin, 180, t), [oblong(w, 0.04, 0.008)], t < 2.5 ? 0.085 : 0.015, cell);
  }
  for (const s of [1, -1]) {
    const p: Vec3 = [0, 1, 2].map(
      i => STACK.at[i] * (i ? 1 : s) + STACK.way[i] * (STACK.long - 0.05),
    ) as Vec3;
    decal(
      o,
      flat(p, STACK.way as unknown as Vec3, BACK),
      [oblong(STACK.r * 1.7, STACK.r * 1.7, STACK.r * 0.5)],
      0,
      cell,
    );
  }
};

/** The flaps over the vents, each on its hinge. */
export const flaps: Build = b => {
  const left = FLAP.map(([a, t]) => [-a, t] as const).reverse();
  (
    [
      [J.VENT_R, FLAP],
      [J.VENT_L, left],
    ] as const
  ).forEach(([j, q]) => armour(b.on(j), skin, q, sized(b, 0.06, true), coat(SLATE, b, 3)));
};
/** The louvres under them: `hot` when it vents. */
export const louvres =
  (hot: boolean): Build =>
  b => {
    const o = b.on(J.HULL);
    const { deg, from, to, n, wide } = LOUVRES;
    for (const s of [1, -1]) {
      const lay = layOn(hideOf(HULL, true), s * deg, (from + to) / 2);
      decal(
        o,
        lay,
        [oblong(wide, to - from + 0.04, 0.03)],
        0.012,
        hot ? fire(lay(0, 0, 0), 0.24, b) : metal(OUT, b),
      );
      for (let i = 0; b.q && i < n; i++) {
        const v = ((i + 0.5) / n - 0.5) * (to - from);
        const [p, q] = [lay(-wide / 2, v, 0.03), lay(wide / 2, v, 0.03)];
        const d: Vec3 = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
        bar(
          o,
          p,
          d,
          [0, 1, 0],
          [
            [0.03, 0.011, 0],
            [0.03, 0.011, Math.hypot(...d)],
          ],
          0.005,
          metal(IRON, b),
        );
      }
      if (b.q > 1 && hot) {
        // The flap's inside catches it: a lit seam round the mouth.
        decal(
          o,
          lay,
          [oblong(wide + 0.05, 0.02, 0.004)].map(q =>
            q.map(([u, v]) => [u, v + (to - from) / 2 + 0.03] as const),
          ),
          0.02,
          light(GLOWING, b),
        );
      }
    }
  };

/** The chest's own reactor: its collar and the bent ribs over it. */
export const cage: Build = b => {
  const o = b.on(J.HULL);
  const c = CHEST.at as unknown as Vec3;
  drum(o, c, AHEAD, CHEST.collar, by(b, 9, 20, 36), metal(STEEL, b, true), [0, 0]);
  vanes(o, add(c, [0, 0, -0.2]), AHEAD, by(b, 3, 5, 5), 0.12, 0.33, metal(IRON, b));
  [
    [-0.2, 0.3, 0.02],
    [0.04, 0.2, -0.05],
    [0.24, 0.31, 0.04],
  ].forEach(([x, top, bend]) => {
    for (const s of b.q ? [1, -1] : []) {
      // Each broken in its middle: a stub from above, one from below.
      const long = s > 0 ? top : 0.3 - top * 0.4;
      bar(
        o,
        [x, 2.62 + s * 0.42, -0.68],
        [bend * s, -s, -0.12],
        AHEAD,
        [
          [0.034, 0.03, 0],
          [0.03, 0.026, long * 0.7],
          [0.012, 0.01, long],
        ],
        0.01,
        metal(STEEL, b, true),
      );
    }
  });
};
export const heart: Build = b => {
  const c = CHEST.at as unknown as Vec3;
  drum(b.on(J.HULL), c, AHEAD, CHEST.dome, by(b, 9, 18, 32), fire(c, 0.33, b), [0, 1]);
};

/** Its eye and its two lenses. */
export const eye: Build = b => {
  const ink = light(b.dead ? OUT : EYE, b);
  const lay = layOn(hideOf(HEAD), 0, (SLIT.from + SLIT.to) / 2);
  const n = by(b, 4, 8, 14);
  // As wide as the slit, a facet at a time round its curve.
  const w = 0.6;
  const h = (SLIT.to - SLIT.from) / 2;
  decal(
    b.on(J.HEAD),
    lay,
    Array.from({ length: n }, (_, i) => {
      const [x, y] = [(i / n - 0.5) * w, ((i + 1) / n - 0.5) * w];
      return [
        [x, -h],
        [y, -h],
        [y, h],
        [x, h],
      ] as const;
    }),
    0.012,
    ink,
  );
  for (const p of [POINTS.lens.at, POINTS.lensBack.at] as unknown as Vec3[]) {
    const s = Math.sign(p[2]);
    drum(
      b.on(J.HULL),
      [p[0], p[1], p[2] - s * 0.03],
      [0, 0, s],
      [
        [0.05, 0],
        [0.04, 0.025],
        [0.01, 0.036],
      ],
      by(b, 6, 10, 18),
      light(b.dead ? OUT : [1.9, 0.18, 0.12], b),
      [0, 1],
    );
  }
};
