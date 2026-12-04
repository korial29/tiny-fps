// The Hunter's wrist laser: a slim pewter body clamped on the thumb's side of his right bracer, a
// hooked blade over three thin barrels that turn round a lit core. frame.ts has its place on the
// arm. No DOM.
import { glow } from '../../flag';
import { SHINE } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { bronze, graphite, silver } from '../constants';
import { alloy, rim } from '../model/constants';
import { block, facing, frame, hull } from '../model/solids';
import { sweep } from '../model/surface';
import type { Model } from '../model/types';
import { BORE, BREECH, TIP } from './frame';

export type RepeaterLod = 0 | 1 | 2;
/** How hot it is (heat()): 2 firing, 0 cold. */
export type Heat = 0 | 1 | 2;
/** How bright its light is then. */
const LIT = [0.3, 0.9, 1.7];
const VENT = [0.06, 0.45, 1.4];

/** A point `t` metres ahead of the hand's joint along the forearm, `side` toward the back of the hand and `rise` off the arm, from the bore's axis. */
const at = (t: number, side: number, rise: number): Vec3 => [BORE[0] + side, -t, BORE[2] - rise];
/** A hull()'s stations in metres ahead of the hand's joint. */
const gun = frame([BORE[0], 0, BORE[2]], [BORE[0], -1, BORE[2]], [0, 0, -1]);
/** The slits' black. */
const SLOT: Vec3 = [0.05, 0.055, 0.055];
/** Its light, the beams' red (the wrist computer's). */
const RED: Vec3 = [1, 0.1, 0.06];

/** How far the bracer reaches from the forearm's axis `y` up from the wrist, the larger of the own view's and a runner's. */
const bracer = (y: number) => 0.05 + 0.013 * Math.min(1, Math.max(0, (y - 0.06) / 0.1)) ** 1.3;
/** A point on the saddle, `lift` off the bracer, `a` degrees round the forearm (0 the back of the hand, -90 the thumb's side). */
const round = (y: number, a: number, lift: number): Vec3 => {
  const [r, t] = [bracer(y) + lift, (a * Math.PI) / 180];
  return [r * Math.cos(t), y, r * Math.sin(t)];
};

/** The clamp round the bracer from `y0` to `y1`, from the angle `a0` to `a1`: its face and its edges down into the bracer. */
const clamp = (m: Model, [y0, y1, a0, a1]: number[], lift: number, tint: Vec3) => {
  const n = [3, 5, 8][m.lod];
  const core: Vec3 = [0, (y0 + y1) / 2, 0];
  const face = (u: number, v: number) => round(y0 + (y1 - y0) * v, a0 + (a1 - a0) * u, lift);
  const sunk = (p: Vec3, k: number): Vec3 => [p[0] * (1 - 0.16 * k), p[1], p[2] * (1 - 0.16 * k)];
  facing(m, face, n, 1, tint, core);
  for (const v of [0, 1]) {
    const inner: Vec3 = [0, v ? y0 : y1, 0];
    facing(m, (u, k) => sunk(face(u, v), k), n, 1, tint, inner);
  }
  for (const u of [0, 1]) {
    facing(m, (v, k) => sunk(face(u, v), k), 1, 1, tint, face(0.5, 0.5));
  }
};

/** A flat mark on the body's flank `s` (1 or -1), `side` from the axis: its corners ahead and up. */
const mark = (m: Model, s: number, side: number, corners: number[][], tint: Vec3) => {
  const [p, q, r, e] = corners.map(([t, rise]) => at(t, s * side, rise));
  facing(
    m,
    (u, v) =>
      [0, 1, 2].map(
        k => (1 - v) * ((1 - u) * p[k] + u * q[k]) + v * ((1 - u) * r[k] + u * e[k]),
      ) as Vec3,
    1,
    1,
    tint,
    at(corners[0][0], 0, corners[0][1]),
  );
};

const square = (t: number, side: number, rise: number, half: number): Vec3[] =>
  [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([i, j]) => at(t + i * half, side, rise + j * half));

/** A turned part about the line along the forearm through `x`, `z`: each station how far ahead of the hand's joint, and its radius. */
const lathe = (m: Model, [x, z]: number[], stations: number[][], tint: Vec3) =>
  sweep(
    m,
    stations.map(([t]): Vec3 => [x, -t, z]),
    stations.map(([, r]) => r),
    [6, 8, 12][m.lod],
    tint,
    SHINE,
  );

const bodies: number[][] = [];
/** What does not turn, its vents `hot`, in the right wrist's space; the far level has no vents. Made once each. */
export const repeaterBody = (lod: RepeaterLod, hot: Heat): number[] => {
  const key = 3 * lod + hot;
  if (bodies[key]) {
    return bodies[key];
  }
  const m: Model = { lod, parts: {}, out: [] };
  if (!lod) {
    // Far off, the body alone, down to the bracer.
    hull(
      m,
      gun,
      [
        [-BREECH, 0.007, -0.034, 0, 0.003],
        [-0.085, 0.0155, -0.036, 0.018, 0.006],
        [0.008, 0.011, -0.026, 0.016, 0.005],
      ],
      alloy,
    );
    return (bodies[key] = m.out);
  }
  // The saddle, and the two bronze clamps over it.
  clamp(m, [0.04, 0.165, -112, -50], 0.003, rim);
  clamp(m, [0.048, 0.062, -122, -42], 0.006, bronze);
  clamp(m, [0.14, 0.154, -122, -42], 0.006, bronze);
  // The body: from a drawn-out tail to a nose that closes round the barrels.
  hull(
    m,
    gun,
    [
      [-BREECH, 0.007, -0.022, -0.006, 0.003],
      [-0.145, 0.013, -0.026, 0.008, 0.005],
      [-0.07, 0.0155, -0.028, 0.0125, 0.006],
      [-0.02, 0.0145, -0.026, 0.0125, 0.006],
      [0.008, 0.0115, -0.014, 0.0115, 0.005],
    ],
    alloy,
  );
  // The two pylons it stands on, down into the saddle.
  for (const t of [-0.145, -0.048]) {
    hull(
      m,
      frame(at(t, -0.004, -0.045), at(t + 0.004, 0, -0.02), [0, 1, 0]),
      [
        [0, 0.015, -0.011, 0.011, 0.004],
        [1, 0.011, -0.008, 0.008, 0.003],
      ],
      graphite,
    );
  }
  // The spine along its top, which the blade slides out of.
  hull(
    m,
    gun,
    [
      [-0.15, 0.002, 0.004, 0.0105, 0.0008],
      [-0.1, 0.0065, 0.008, 0.0195, 0.003],
      [0.002, 0.0065, 0.009, 0.0185, 0.003],
    ],
    silver,
  );
  // The dark mouth the barrels come out of.
  lathe(
    m,
    [BORE[0], BORE[2]],
    [
      [0.007, 0.0092],
      [0.0084, 0.0088],
    ],
    SLOT,
  );
  for (const s of [-1, 1]) {
    // Raked vents on the flanks, their bottom lit by the heat.
    for (let i = 0; i < 5; i++) {
      const t = -0.105 + i * 0.017;
      const slit = (grow: number): number[][] => [
        [t - grow, -0.013 - grow],
        [t + 0.007 + grow, -0.013 - grow],
        [t + 0.007 - grow, 0.004 + grow],
        [t + 0.014 + grow, 0.004 + grow],
      ];
      mark(m, s, 0.0158, slit(0), SLOT);
      const from = m.out.length;
      mark(m, s, 0.0161, slit(-0.0013), RED);
      glow(m.out, from, VENT[hot]);
    }
    if (lod > 1) {
      for (const t of [-0.128, -0.012]) {
        block(
          m,
          square(t, s * 0.012, -0.018, 0.0032),
          square(t, s * 0.0172, -0.018, 0.0022),
          bronze,
        );
      }
    }
  }
  if (lod > 1) {
    // A cable from the body's tail into the bracer, on the outer side.
    const cable = [0, 1, 2, 3, 4, 5, 6].map((k): Vec3 => {
      const a = (Math.PI * k) / 6;
      return at(
        -0.15 - 0.03 * Math.sin(a),
        0.012 + 0.007 * (1 - Math.cos(a)),
        -0.012 - 0.022 * (1 - Math.cos(a)),
      );
    });
    sweep(
      m,
      cable,
      cable.map(() => 0.0042),
      6,
      graphite,
      SHINE,
    );
  }
  return (bodies[key] = m.out);
};

const fores: number[][] = [];
/** The blade over the barrels and the collar they turn in, which slide out of the body; the far level has the barrels alone. Made once. */
export const repeaterFore = (lod: RepeaterLod): number[] => {
  if (fores[lod]) {
    return fores[lod];
  }
  const m: Model = { lod, parts: {}, out: [] };
  if (!lod) {
    sweep(m, [at(0, 0, 0), at(-TIP, 0, 0)], [0.01, 0.008], 5, graphite, SHINE);
    return (fores[lod] = m.out);
  }
  hull(
    m,
    gun,
    [
      [-0.004, 0.005, 0.01, 0.0165, 0.0015],
      [0.045, 0.005, 0.0115, 0.0165, 0.0015],
      [0.085, 0.0035, 0.0105, 0.0145, 0.001],
      [-TIP - 0.004, 0.001, 0.0095, 0.0105, 0.0003],
    ],
    silver,
  );
  lathe(
    m,
    [BORE[0], BORE[2]],
    [
      [0.073, 0.0085],
      [0.0742, 0.0118],
      [0.0848, 0.0118],
      [0.086, 0.0095],
    ],
    rim,
  );
  return (fores[lod] = m.out);
};

const turning: number[][] = [];
/** The three barrels round their core, `hot` 0 to 2, about the bore's axis (y from the wrist). Made once each. */
export const repeaterBarrels = (lod: 1 | 2, hot: Heat): number[] => {
  const key = 3 * lod + hot;
  if (turning[key]) {
    return turning[key];
  }
  const m: Model = { lod, parts: {}, out: [] };
  for (let i = 0; i < 3; i++) {
    const a = (2 * Math.PI * i) / 3;
    const on = (t: number): Vec3 => [0.0056 * Math.cos(a), -t, 0.0056 * Math.sin(a)];
    sweep(m, [on(0), on(-TIP - 0.002)], [0.0031, 0.0027], [0, 5, 7][lod], silver, SHINE);
    const from = m.out.length;
    const end = on(-TIP - 0.0015);
    sweep(m, [end, [end[0], TIP, end[2]]], [0.0016, 0.0012], 4, RED);
    glow(m.out, from, LIT[hot]);
  }
  const from = m.out.length;
  sweep(
    m,
    [
      [0, 0, 0],
      [0, TIP + 0.012, 0],
    ],
    [0.0024, 0.0024],
    5,
    RED,
  );
  glow(m.out, from, LIT[hot]);
  // The discs that hold them together.
  for (const t of lod > 1 ? [0.022, 0.056] : [0.04]) {
    lathe(
      m,
      [0, 0],
      [
        [t, 0.003],
        [t + 0.0005, 0.0095],
        [t + 0.004, 0.0095],
        [t + 0.0045, 0.003],
      ],
      bronze,
    );
  }
  return (turning[key] = m.out);
};
