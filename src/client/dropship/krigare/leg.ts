// The Krigare ship's landing leg: its housing on the flank (still), then the thick thigh, the shin that narrows, the
// claw of six toes, each about its joint as ../legs.ts turns them.
import type { Vec3 } from '../../mesh';
import { paired } from '../../caves/ship/kit';
import { BLACK, GUN, IRON, JOINTS, LEG, SHELL, STEEL, WORNED } from './data';
import { bar } from '../lathe';
import type { Legs } from '../legs';
import { box, plateOn, wedge } from '../solid';
import type { Quad } from '../solid';

/** What holds the four legs on the hull: two cheeks and a cap round each thigh's root. */
export const housings = (all: number[], lod: number) =>
  paired(all, o => {
    if (!lod) {
      return;
    }
    const { x, y, cheek } = LEG.housing;
    const [hx, hy] = JOINTS.hip;
    const fine = lod > 2;
    const mx = (x[0] + x[1]) / 2;
    const hw = (x[1] - x[0]) / 2;
    for (const z of [-JOINTS.z, JOINTS.z]) {
      const bevel = fine ? 0.04 : 0;
      for (const s of [-1, 1]) {
        const m = z + (s * (cheek[0] + cheek[1])) / 2;
        const t = (cheek[1] - cheek[0]) / 2;
        box(o, [mx, (y[0] + y[1]) / 2, m], [hw, (y[1] - y[0]) / 2, t], IRON, {
          but: fine ? [5] : [0, 5],
        });
        if (fine) {
          // The hip's pin through it: a six-sided nut, its bright end.
          bar(
            o,
            [hx, hy, m + s * t * 0.9],
            [hx, hy, m + s * (t + 0.05)],
            [0.19, 0.17],
            6,
            GUN,
            'b',
          );
          bar(
            o,
            [hx, hy, m + s * (t + 0.04)],
            [hx, hy, m + s * (t + 0.09)],
            [0.08, 0.08],
            6,
            STEEL,
            'b',
          );
        }
      }
      box(o, [mx - 0.03, y[1] + 0.06, z], [hw, 0.07, cheek[1] + 0.02], GUN, {
        bevel,
        but: [5],
        worn: 1.4,
      });
      if (fine) {
        const cap: Quad = [
          [x[0] + 0.1, y[1] + 0.13, z + 0.42],
          [x[1] - 0.12, y[1] + 0.13, z + 0.42],
          [x[1] - 0.12, y[1] + 0.13, z - 0.42],
          [x[0] + 0.1, y[1] + 0.13, z - 0.42],
        ];
        plateOn(o, cap, WORNED, {
          from: [1.8, 1, z],
          t: 0.025,
          lod,
          seed: 281 + z,
          wear: 0.6,
          rivets: 0.4,
        });
      }
    }
  });

/** The leg's three pieces; its thigh's back in `paint`. */
export const legsOf = (lod: number, paint: number[]): Legs => ({
  joints: JOINTS,
  pieces: [thigh(lod, paint), shin(lod), claw(lod)],
});

/** Sections square to the way from the origin to (x, y): `t` of the way, from h0 to h1 off its axis, `w` half as wide. */
const along = ([x, y]: readonly [number, number]) => {
  const l = Math.hypot(x, y);
  const up = x < 0 || Math.abs(y) > Math.abs(x) ? [-y / l, x / l] : [-y / l, x / l];
  return (t: number, h0: number, h1: number, w: number): Quad => {
    const at = (h: number, z: number): Vec3 => [t * x + h * up[0], t * y + h * up[1], z];
    return [at(h0, w), at(h1, w), at(h1, -w), at(h0, -w)];
  };
};

const thigh = (lod: number, paint: number[]) => {
  const o: number[] = [];
  const { thigh: T, hip, knee } = LEG;
  const to = [JOINTS.knee[0] - JOINTS.hip[0], JOINTS.knee[1] - JOINTS.hip[1]] as const;
  const end = along(to);
  const fine = lod > 2;
  const [h0, h1] = T.h;
  const [w0, w1] = T.w;
  wedge(o, end(0, -h0, h0, w0), end(1, -h1, h1, w1), IRON, {
    bevel: fine ? 0.06 : 0,
    but: fine ? [] : [0, 1],
  });
  if (!lod) {
    return o;
  }
  // Its armour, standing off its back.
  const [p, q] = [
    end(0.3, h0 + 0.02, h0 + 0.1, w0 + 0.05),
    end(1.02, h1 + 0.03, h1 + 0.12, w1 + 0.02),
  ];
  wedge(o, p, q, paint, { but: [2] });
  bar(
    o,
    [to[0], to[1], -knee.half],
    [to[0], to[1], knee.half],
    [knee.r, knee.r],
    fine ? 8 : 6,
    GUN,
    true,
  );
  if (!fine) {
    return o;
  }
  const back: Quad = [p[1], q[1], q[2], p[2]];
  plateOn(o, back, paint, { from: [0, -2, 0], t: 0.014, lod, seed: 291, wear: 1, rivets: 0.17 });
  bar(o, [0, 0, -w0 - 0.03], [0, 0, w0 + 0.03], [hip, hip], 10, GUN);
  bar(
    o,
    [to[0], to[1], -knee.half - 0.06],
    [to[0], to[1], knee.half + 0.06],
    [0.12, 0.12],
    6,
    STEEL,
    true,
  );
  for (const s of [-1, 1]) {
    // A ram down each side, a plate behind it.
    const z = s * (w0 + 0.05);
    bar(o, [0.14, -0.12, z], [0.44, -0.27, z], [0.055, 0.055], 7, BLACK, true);
    bar(o, [0.44, -0.27, z], [to[0] - 0.06, to[1] - 0.02, z], [0.03, 0.03], 5, STEEL);
  }
  return o;
};

const shin = (lod: number) => {
  const o: number[] = [];
  const { shin: S } = LEG;
  const to = [JOINTS.ankle[0] - JOINTS.knee[0], JOINTS.ankle[1] - JOINTS.knee[1]] as const;
  // Down it, off its axis is out (+x) for a positive height.
  const end = along(to);
  const fine = lod > 2;
  const [h0, h1] = S.h;
  const [w0, w1] = S.w;
  wedge(o, end(0.06, -h0, h0, w0), end(1, -h1, h1, w1), GUN, {
    bevel: fine ? 0.05 : 0,
    but: fine ? [] : [0, 1],
  });
  if (!lod) {
    return o;
  }
  // Its guard, outside.
  const [p, q] = [
    end(0.16, h0 - 0.02, h0 + 0.07, w0 * 0.8),
    end(0.74, h1 + 0.03, h1 + 0.1, w1 * 0.85),
  ];
  wedge(o, p, q, WORNED, { but: [2] });
  if (!fine) {
    return o;
  }
  const face: Quad = [p[1], q[1], q[2], p[2]];
  plateOn(o, face, WORNED, { from: [-2, 0, 0], t: 0.012, lod, seed: 296, wear: 1, rivets: 0.18 });
  // Collars round it, a damper down each side to the claw, the hose.
  for (const t of [0.5, 0.82]) {
    const h = h0 + (h1 - h0) * t + 0.02;
    const w = w0 + (w1 - w0) * t + 0.02;
    wedge(o, end(t, -h, h, w), end(t + 0.07, -h + 0.01, h - 0.01, w - 0.01), SHELL);
  }
  for (const s of [-1, 1]) {
    bar(o, [0, -0.3, s * 0.27], [-0.02, -0.66, s * 0.235], [0.045, 0.045], 6, BLACK, true);
    bar(o, [-0.02, -0.66, s * 0.235], [-0.04, -1.03, s * 0.2], [0.026, 0.026], 5, STEEL);
  }
  return o;
};

const claw = (lod: number) => {
  const o: number[] = [];
  const { n, r, w, h } = LEG.claw;
  const sole = -JOINTS.ankle[1];
  const fine = lod > 2;
  if (!lod) {
    bar(o, [0, sole, 0], [0, sole + h[0], 0], [r[1], 0.12], 3, GUN);
    return o;
  }
  for (let k = 0; k < n; k++) {
    const a = (k * 2 * Math.PI) / n;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const end = (d: number, half: number, high: number, low = 0): Quad => {
      const at = (x: number, y: number): Vec3 => [d * c - x * s, sole + y, d * s + x * c];
      return [at(-half, low), at(half, low), at(half, high), at(-half, high)];
    };
    if (!fine) {
      wedge(o, end(r[0], w[0], h[0]), end(r[1], w[1], h[1]), IRON, {
        but: [0, 1, 2],
      });
      continue;
    }
    // A knuckle, then the talon, ground bright on what it stands on.
    wedge(o, end(r[0], w[0], h[0]), end(0.36, 0.105, 0.21), IRON, {
      but: [0, 1, 2],
      worn: 1.5,
    });
    wedge(o, end(0.34, 0.075, 0.18), end(r[1], w[1], h[1]), STEEL, {
      bevel: 0,
      but: [0],
      worn: 1.2,
    });
  }
  if (!fine) {
    return o;
  }
  bar(o, [0, sole + 0.3, 0], [0, sole + 0.46, 0], [0.19, 0.15], 6, GUN, true);
  bar(o, [0, 0, -0.2], [0, 0, 0.2], [0.075, 0.075], 6, STEEL, true);
  return o;
};
