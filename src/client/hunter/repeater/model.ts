// The Hunter's wrist laser: a slim pewter body strapped on the thumb's side of his right bracer
// (mount.ts), a hooked blade over three thin barrels that turn round a lit core. frame.ts has its
// place on the arm. No DOM.
import { glow } from '../../flag';
import { SHINE } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { bronze, graphite, silver } from '../constants';
import { alloy, rim } from '../model/constants';
import { facing, frame, hull } from '../model/solids';
import { sweep } from '../model/surface';
import type { Model } from '../model/types';
import { BODY, BORE, BREECH, TIP, at, section } from './frame';
import { mount } from './mount';

export type RepeaterLod = 0 | 1 | 2;
/** How hot it is (heat()): 2 firing, 0 cold. */
export type Heat = 0 | 1 | 2;
/** How bright its light is then. */
const LIT = [0.3, 0.9, 1.7];
const VENT = [0.06, 0.45, 1.4];

/** A hull()'s stations in metres ahead of the hand's joint. */
const gun = frame([BORE[0], 0, BORE[2]], [BORE[0], -1, BORE[2]], [0, 0, -1]);
/** The slits' black. */
const SLOT: Vec3 = [0.05, 0.055, 0.055];
/** Its light, the beams' red (the wrist computer's). */
const RED: Vec3 = [1, 0.1, 0.06];

/** A flat mark on the body's flank `s` (1 or -1), `off` out from it: its corners ahead and up. */
const mark = (m: Model, s: number, off: number, corners: number[][], tint: Vec3) => {
  const [p, q, r, e] = corners.map(([t, rise]) => at(t, s * (section(-t)[1] + off), rise));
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
  // The body, set on the bracer by its mount.
  hull(m, gun, BODY, alloy);
  mount(m);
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
  // The dark mouth the barrels come out of, in the nose's bevelled lip, and the slot in the
  // spine's end the blade comes out of.
  lathe(
    m,
    [BORE[0], BORE[2]],
    [
      [0.0118, 0.0092],
      [0.0132, 0.0086],
    ],
    SLOT,
  );
  facing(
    m,
    (u, v) => at(0.0024, 0.0112 * u - 0.0056, 0.0093 + 0.0082 * v),
    1,
    1,
    SLOT,
    at(-0.01, 0, 0.013),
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
      mark(m, s, 0.0003, slit(0), SLOT);
      const from = m.out.length;
      mark(m, s, 0.0006, slit(-0.0013), RED);
      glow(m.out, from, VENT[hot]);
    }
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
