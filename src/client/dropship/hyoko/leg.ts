// The Hyoko ship's landing leg: two slim cheeks on the flank (still), then the thigh and the shin, a white shell on a
// dark bone each, their joints aglow, and a long flat foot, each about its joint as ../legs.ts turns them.
import type { Vec3 } from '../../mesh';
import { paired } from '../../caves/ship/kit';
import { CYAN, FROST, INK, JOINTS, LEG, SLATE, SNOW, STEEL, TEMPER } from './data';
import { bar } from '../lathe';
import type { Legs } from '../legs';
import { along } from '../limb';
import { box, drawn, wedge } from '../solid';
import type { Quad } from '../solid';
import { eye, flat, shell } from './shell';

/** What holds the four legs on the hull. */
export const housings = (all: number[], lod: number) =>
  paired(all, o => {
    if (!lod) {
      return;
    }
    const { x, h, cheek } = LEG.housing;
    const [hx, hy] = JOINTS.hip;
    const fine = lod > 2;
    const t = (cheek[1] - cheek[0]) / 2;
    for (const z of [-JOINTS.z, JOINTS.z]) {
      for (const s of [-1, 1]) {
        const m = z + (s * (cheek[0] + cheek[1])) / 2;
        // Round at the hip, square on the hull.
        const c = h * 0.45;
        const side = [
          [x[0], hy - h - 0.06],
          [x[1] - 0.06, hy - h],
          [hx + h - 0.02, hy - c],
          [hx + h - 0.02, hy + c],
          [x[1] - 0.06, hy + h],
          [x[0], hy + h + 0.12],
        ] as const;
        drawn(o, side, 'z', m - t, m + t, SNOW, { bevel: fine ? 0.03 : 0, but: [7] });
        if (fine) {
          const at = (d: number): Vec3 => [hx, hy, m + s * d];
          bar(o, at(t - 0.01), at(t + 0.035), [0.16, 0.15], 14, SLATE, 'b');
          eye(o, at(t + 0.036), [0, 0, s], 0.09, 12);
        }
      }
      box(o, [1.68, hy + 0.27, z], [0.13, 0.06, cheek[0] + 0.02], SLATE, { but: [2, 4, 5] });
    }
  });

/** The leg's three pieces; the thigh's stroke in `paint`. */
export const legsOf = (lod: number, paint: number[]): Legs => ({
  joints: JOINTS,
  temper: TEMPER,
  pieces: [thigh(lod, paint), shin(lod), foot(lod)],
});

const thigh = (lod: number, paint: number[]) => {
  const o: number[] = [];
  const { thigh: T, hip, knee } = LEG;
  const [x, y] = [JOINTS.knee[0] - JOINTS.hip[0], JOINTS.knee[1] - JOINTS.hip[1]];
  const end = along([x, y]);
  const fine = lod > 2;
  const [h0, h1] = T.h;
  const [w0, w1] = T.w;
  wedge(o, end(0, -h0, h0, w0), end(1, -h1, h1, w1), lod ? SLATE : SNOW, {
    bevel: fine ? 0.04 : 0,
    but: [0, 1],
  });
  if (!lod) {
    return o;
  }
  const [p, q] = [
    end(0.36, h0 + 0.01, h0 + 0.09, w0 + 0.05),
    end(1.04, h1 + 0.06, h1 + 0.13, w1 + 0.04),
  ];
  wedge(o, p, q, SNOW, { bevel: fine ? 0.025 : 0, but: fine ? [] : [2] });
  const pin = (h: number): [Vec3, Vec3] => [
    [x, y, -h],
    [x, y, h],
  ];
  bar(o, ...pin(knee.half), [knee.r, knee.r], fine ? 16 : 7, SLATE, true);
  for (const s of [-1, 1]) {
    eye(o, [x, y, s * (knee.half + 0.002)], [0, 0, s], 0.115, fine ? 14 : 6);
  }
  if (!fine) {
    return o;
  }
  bar(o, [0, 0, -w0 - 0.015], [0, 0, w0 + 0.015], [hip, hip], 14, INK, true);
  // The stroke down its shell, the ram under it.
  const back: Quad = [p[1], q[1], q[2], p[2]];
  const lift = (u: number, v: number): Vec3 =>
    back[0].map((a, i) => {
      const [b, c] = [back[1][i], back[3][i]];
      return a + (b - a) * u + (c - a) * v;
    }) as Vec3;
  const line = [lift(0.12, 0.42), lift(0.86, 0.42), lift(0.86, 0.58), lift(0.12, 0.58)];
  flat(o, line.map(([a, b, c]) => [a, b + 0.006, c]) as unknown as Quad, [0, -2, 0], paint);
  for (const s of [-1, 1]) {
    const z = s * 0.13;
    bar(o, [0.2, -0.3, z], [0.5, -0.45, z], [0.045, 0.045], 8, FROST, true);
    bar(o, [0.5, -0.45, z], [x - 0.04, y - 0.09, z], [0.024, 0.024], 6, STEEL);
  }
  return o;
};

const shin = (lod: number) => {
  const o: number[] = [];
  const { shin: S } = LEG;
  const [x, y] = [JOINTS.ankle[0] - JOINTS.knee[0], JOINTS.ankle[1] - JOINTS.knee[1]];
  // Off its axis is out (+x) for a positive height.
  const end = along([x, y]);
  const fine = lod > 2;
  const [h0, h1] = S.h;
  const [w0, w1] = S.w;
  wedge(o, end(0.05, -h0, h0, w0), end(1, -h1, h1, w1), lod ? SLATE : SNOW, {
    bevel: fine ? 0.03 : 0,
    but: [0, 1],
  });
  if (!lod) {
    return o;
  }
  const [p, q] = [
    end(0.15, h0 + 0.02, h0 + 0.1, w0 + 0.05),
    end(0.86, h1 + 0.02, h1 + 0.08, w1 + 0.03),
  ];
  wedge(o, p, q, SNOW, { bevel: fine ? 0.025 : 0, but: fine ? [] : [2] });
  if (!fine) {
    return o;
  }
  const face: Quad = [p[1], q[1], q[2], p[2]];
  const from: Vec3 = [-3, -0.5, 0];
  shell(o, face, SNOW, { from, t: 0.012, lod, seed: 531, cut: true });
  // Its collar, the dampers down each side to the foot, a line of light behind.
  wedge(
    o,
    end(0.88, -h1 - 0.03, h1 + 0.03, w1 + 0.035),
    end(0.95, -h1 - 0.02, h1 + 0.02, w1 + 0.03),
    FROST,
  );
  for (const s of [-1, 1]) {
    bar(o, [-0.02, -0.26, s * 0.2], [-0.09, -0.66, s * 0.17], [0.032, 0.032], 8, FROST, true);
    bar(o, [-0.09, -0.66, s * 0.17], [-0.17, -1.06, s * 0.15], [0.018, 0.018], 6, STEEL);
  }
  return o;
};

const foot = (lod: number) => {
  const o: number[] = [];
  const { x, at } = LEG.foot;
  const sole = -JOINTS.ankle[1];
  const fine = lod > 2;
  const side = (lod ? at : [at[0], at[1], at[3], at[4]]).map(([z, y]) => [z, sole + y] as const);
  drawn(o, side, 'x', -x, x, lod ? FROST : SNOW, {
    bevel: fine ? 0.03 : 0,
    but: lod ? [2] : [2, 4],
  });
  if (!lod) {
    return o;
  }
  for (const s of [-1, 1]) {
    const line: Quad = [
      [s * (x + 0.004), sole + 0.055, -0.46],
      [s * (x + 0.004), sole + 0.055, 0.46],
      [s * (x + 0.004), sole + 0.09, 0.46],
      [s * (x + 0.004), sole + 0.09, -0.46],
    ];
    flat(o, line, [0, sole, 0], CYAN, -2);
  }
  if (!fine) {
    return o;
  }
  // The ankle's pin and its yoke; treads under the toes, a white cap over each.
  bar(o, [0, 0.02, -0.17], [0, 0.02, 0.17], [0.085, 0.085], 12, SLATE, true);
  for (const s of [-1, 1]) {
    eye(o, [0, 0.02, s * 0.172], [0, 0, s], 0.04, 8);
    const toe: Quad = [
      [-x + 0.05, sole + 0.12, s * 0.55],
      [x - 0.05, sole + 0.12, s * 0.55],
      [x - 0.05, sole + 0.235, s * 0.27],
      [-x + 0.05, sole + 0.235, s * 0.27],
    ];
    shell(o, toe, SNOW, { from: [0, -3, 0], t: 0.03, lod, seed: 541 + s });
  }
  return o;
};
