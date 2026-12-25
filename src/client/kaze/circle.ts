// The great circle behind Kazehime: a rope and a steel hoop, paper charms that stand out from them, and in it
// crescents of wind. In the eye of the cyclone it is broken: the rope snapped, charms lost and torn.
import { SHINE, add, sub } from '../mesh';
import type { Vec3 } from '../mesh';
import { TAU } from '../../shared/physics';
import { clamp } from '../../shared/maths/clamp';
import { by } from './bench';
import type { Bench, Build, State } from './bench';
import { steps, stroke, weave } from './cloth';
import { JOINT as J } from './data/joints';
import { INK, PAPER, RED, ROPE, STEEL } from './data/paint';
import { CIRCLE } from './data/shape';
import { chance, cold, glow, plain } from './paint';

/** What is left of the rope and of the hoop once broken: from, to (radians from the top to her right), and how far each piece has slipped out. */
const WHOLE = [[0, TAU, 0, 0]] as const;
const BROKEN = [
  [0.5, 2.35, 0.03, -0.02],
  [2.75, 4.2, -0.05, -0.04],
  [4.55, 5.75, 0.02, 0.06],
] as const;
/** The charms the storm has taken. */
const LOST = [0, 4, 7, 11];

const round = (a: number, r: number, z = 0): Vec3 =>
  add(CIRCLE.at, [Math.sin(a) * r, Math.cos(a) * r, z]);

const hoop = (
  b: Bench,
  r: number,
  thick: number,
  dye: (u: number, v: number) => readonly number[],
  layer: number,
  twist: number,
  sides: number,
  n: number,
) => {
  for (const [from, to, dx, dy] of b.torn ? BROKEN : WHOLE) {
    const c = add(CIRCLE.at, [dx, dy, 0]);
    weave(
      {
        f: (u, v) => {
          const a = v;
          const s = u * TAU;
          const ply = twist ? 1 + 0.22 * Math.abs(Math.sin(s * 1 + a * twist)) : 1;
          const fray = b.torn ? clamp(Math.min(a - from, to - a) * 9, 0.15, 1) : 1;
          const k = thick * ply * fray;
          return add(c, [
            Math.sin(a) * (r + Math.cos(s) * k),
            Math.cos(a) * (r + Math.cos(s) * k),
            Math.sin(s) * k,
          ]);
        },
        us: steps(0, 1, sides),
        vs: steps(from, to, Math.max(3, Math.round((n * (to - from)) / TAU))),
        away: p => {
          const d = sub(p, c);
          const l = Math.hypot(d[0], d[1]) || 1;
          return [d[0] - (d[0] / l) * r, d[1] - (d[1] / l) * r, d[2]];
        },
        dye: (u, v) => dye(u, v),
        layer,
        closed: true,
      },
      () => b.on(J.CIRCLE),
    );
  }
};

/** A charm at `a`, seen from both sides: a strip of paper with a border and a red seal, brushed signs under it. */
const charm = (b: Bench, i: number) => {
  const out = b.on(J.CIRCLE);
  const {
    charms,
    charm: [r0, r1],
  } = CIRCLE;
  const a = (i / charms) * TAU + (b.torn ? 0.16 * (chance(i, 3) - 0.5) : 0);
  const long = i % 2 ? 0.86 : 1;
  const [r, w] = [r0 + (r1 - r0) * long, 0.076];
  // Off the paper by enough for its curl between two of its rows.
  const over = [0.02, 0.009, 0.005][b.q];
  const bend = 0.03 + 0.05 * chance(i, 9);
  const lay = (x: number, v: number, h = 0): Vec3 => {
    const l = r0 - 0.03 + (r - r0 + 0.03) * v;
    const p = round(
      a,
      l,
      0.012 + h + bend * Math.sin(v * 2.6 + i) * v + 0.012 * Math.sin(x * 20 + i),
    );
    return add(p, [Math.cos(a) * x, -Math.sin(a) * x, 0]);
  };
  const rip = b.torn ? 0.25 + 0.5 * chance(i, 5) : 0;
  const cut = (u: number) =>
    1 - rip * (0.35 + 0.65 * Math.abs(Math.sin(u * 5 + i * 2))) * (u > 0.12 ? 1 : 0.2);
  weave(
    {
      f: (u, v) => lay((u * 2 - 1) * w, v),
      us: steps(0, 1, by(b, 1, 2, 4)),
      vs: steps(0, 1, by(b, 2, 4, 5)),
      away: () => [0, 0, -1],
      dye: plain(PAPER, undefined, 0.35),
      layer: -1,
      hem: b.torn ? cut : undefined,
      back: { dye: plain(PAPER.map(v => v * 0.8)), thick: 0.003 },
    },
    () => out,
  );
  for (const side of [-1, 1]) {
    const on = (x: number, v: number) => lay(x, v, side * over + (side > 0 ? 0 : -0.003));
    const way: Vec3 = [0, 0, side];
    const mark = (path: [number, number, number][], rgb: readonly number[]) => {
      const seen = path.filter(([x, v]) => v < cut(x / w / 2 + 0.5) - 0.02 || !b.torn);
      if (seen.length > 1) {
        stroke(out, on, seen, rgb, -1, way);
      }
    };
    // The seal, near the rope; then the signs, or far off one broad stroke for them.
    mark(
      steps(0.13, 0.33, 2).map(v => [0, v, 0.045]),
      RED,
    );
    if (!b.q) {
      mark(
        [
          [0, 0.45, 0.02],
          [0, 0.86, 0.02],
        ],
        INK,
      );
      continue;
    }
    const n = 3;
    for (let k = 0; k < n; k++) {
      const v = 0.44 + k * 0.165;
      mark(
        [
          [-0.036, v, 0.008],
          [0.036, v + 0.012, 0.006],
        ],
        INK,
      );
      mark(
        [
          [0.004 * (k - 1), v - 0.045, 0.0075],
          [0.012 * (k - 1), v + 0.075, 0.005],
        ],
        INK,
      );
      if (b.q > 1 && side < 0) {
        mark(
          [
            [-0.004, v + 0.02, 0.006],
            [-0.033, v + 0.075, 0.002],
          ],
          INK,
        );
        mark(
          [
            [0.004, v + 0.02, 0.006],
            [0.036, v + 0.07, 0.002],
          ],
          INK,
        );
      }
    }
    if (b.q > 1) {
      for (const s of [1, -1]) {
        mark(
          steps(0.05, 0.96, 3).map(v => [s * 0.064, v, 0.0022]),
          INK,
        );
      }
    }
  }
};

export const circle: Build = b => {
  hoop(
    b,
    CIRCLE.rope,
    by(b, 0.026, 0.024, 0.023),
    (u, v) => ROPE.map(c => c * (0.62 + 0.55 * Math.abs(Math.sin(u * TAU + v * 30)))),
    -1,
    30,
    by(b, 4, 5, 7),
    by(b, 24, 58, 80),
  );
  hoop(
    b,
    CIRCLE.hoop,
    by(b, 0.011, 0.009, 0.009),
    () => STEEL,
    SHINE,
    0,
    by(b, 3, 3, 4),
    by(b, 24, 36, 52),
  );
  for (let i = 0; i < CIRCLE.charms; i++) {
    if (!b.torn || !LOST.includes(i)) {
      charm(b, i);
    }
  }
};

/** A crescent along an arc: from `a0` over `span`, its middle `r` from the circle's, `w` half as wide at its thickest, thick `t`; its points sweep out by `out`. */
export const crescent = (
  s: State,
  c: Vec3,
  a0: number,
  span: number,
  r: number,
  w: number,
  t: number,
  sweep: number,
  to: number[],
  rgb: (u: number, v: number) => readonly number[],
  layer: number,
  n: number,
) =>
  weave(
    {
      f: (u, v) => {
        const a = a0 + span * v;
        const k = Math.sin(Math.PI * clamp(v, 0, 1) ** 1.25) ** 0.85;
        const l = r + sweep * v * v;
        const x = u * TAU;
        // Its outer side is sharp.
        const edge = Math.cos(x) * w * k;
        return add(c, [Math.sin(a) * (l + edge), Math.cos(a) * (l + edge), Math.sin(x) * t * k]);
      },
      us: steps(0, 1, by(s, 3, 4, 5)),
      vs: steps(0, 1, n),
      away: p => [0, 0, p[2] - c[2]],
      dye: rgb,
      layer,
      closed: true,
    },
    () => to,
  );

/** The wind in the circle: crescents that chase one another between the hoop and the rope and out past them. */
export const gusts: Build = b => {
  const out = b.on(J.GUSTS);
  const { gusts: count, hoop: r } = CIRCLE;
  const lit = b.torn && !b.dead ? glow(b, 0.75) : undefined;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * TAU;
    const pale = (u: number, v: number) =>
      cold((1.55 - 0.7 * v) * (0.85 + 0.25 * Math.cos(u * TAU)));
    crescent(
      b,
      add(CIRCLE.at, [0, 0, 0.035]),
      a,
      0.92,
      r + 0.04,
      0.05,
      0.016,
      0.24,
      out,
      lit ? (_, v) => lit.rgb.map(x => x * (1 - 0.5 * v)) : pale,
      lit ? lit.layer : -1,
      by(b, 4, 9, 11),
    );
    if (b.q) {
      crescent(
        b,
        add(CIRCLE.at, [0, 0, 0.05]),
        a + 0.42,
        0.6,
        r + 0.17,
        0.018,
        0.009,
        0.16,
        out,
        pale,
        -1,
        by(b, 5, 6, 10),
      );
    }
  }
};
