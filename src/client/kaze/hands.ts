// Kazehime's hands, closed round her fans, and a fan's leaf: a steel rib with a point and its share of paper.
import { MOTTLED, SHINE, sub } from '../mesh';
import type { Vec3 } from '../mesh';
import { TAU } from '../../shared/physics';
import { clamp } from '../../shared/maths/clamp';
import { bar, curve } from '../dread/forge';
import type { Ink } from '../dread/forge';
import { along, blend } from '../shape/vec';
import { by, twin } from './bench';
import type { Build, State } from './bench';
import { frameOf, steps, weave } from './cloth';
import { CHAINS, GRASP, GRIP, JOINT as J, OUT, REACH, inFist } from './data/joints';
import { INK, IRON, PAPER, PORCELAIN, RED, SLATE, STEEL } from './data/paint';
import { FAN } from './data/shape';
import { chance, plain } from './paint';

/** A round thing along `pts`, thick `r` at each. */
export const tube = (
  out: number[],
  pts: readonly Vec3[],
  r: readonly number[],
  sides: number,
  per: number,
  rgb: readonly number[],
  layer: number,
  tip = false,
) => {
  const n = pts.length - 1;
  const line = (v: number) =>
    v < 0
      ? along(pts[0], sub(pts[1], pts[0]), v)
      : v > n
        ? along(pts[n], sub(pts[n], pts[n - 1]), v - n)
        : curve(pts, v);
  const seen = frameOf(line, [0.21, 0.37, 0.9]);
  const thick = r.map(x => [x]);
  weave(
    {
      f: (u, v) => {
        const { p, s, f } = seen(v);
        const close = tip ? Math.sqrt(clamp((n - v) * 3, 0, 1)) : 1;
        const k = curve(thick, v)[0] * close;
        return along(along(p, s, Math.cos(u * TAU) * k), f, Math.sin(u * TAU) * k);
      },
      us: steps(0, 1, sides),
      vs: steps(0, n, n * per),
      away: p => sub(p, nearest(pts, p)),
      dye: plain(rgb, undefined, 0.12),
      layer,
      closed: true,
    },
    () => out,
  );
};
const nearest = (pts: readonly Vec3[], p: Vec3): Vec3 =>
  pts.reduce((a, b) => (Math.hypot(...sub(a, p)) < Math.hypot(...sub(b, p)) ? a : b));

const wrist = CHAINS.arms[0].pts[2];
const elbow = CHAINS.arms[0].pts[1];
const right: Build = b => {
  const hand = b.on(J.WRIST_R);
  const sides = by(b, 3, 5, 6);
  // The forearm's end, in the sleeve, then the back of the hand to the knuckles.
  const back = along(along(GRIP, OUT, 0.03), REACH, 0.02);
  tube(
    b.on(J.ELBOW_R),
    [along(wrist, sub(elbow, wrist), 0.45), wrist],
    [0.036, 0.029],
    sides,
    1,
    PORCELAIN,
    MOTTLED,
  );
  weave(
    {
      f: (u, v) => {
        const a = u * TAU;
        const p = [0, 1, 2].map(k => wrist[k] + (back[k] - wrist[k]) * v * 1.12) as Vec3;
        const close = Math.sqrt(clamp((1 - v) * 5, 0, 1));
        const [w, t] = [
          (0.027 + 0.023 * Math.sin(Math.min(1, v * 1.25) * 1.57)) * close,
          (0.026 - 0.006 * v) * close,
        ];
        return along(along(p, GRASP, Math.cos(a) * w), OUT, Math.sin(a) * t);
      },
      us: steps(0, 1, sides + 2),
      vs: steps(0, 1, by(b, 2, 4, 6)),
      away: p => sub(p, [0, 1, 2].map(k => (wrist[k] + back[k]) / 2) as Vec3),
      dye: plain(PORCELAIN, undefined, 0.12),
      layer: MOTTLED,
      closed: true,
    },
    () => hand,
  );
  const per = by(b, 1, 1, 3);
  const count = by(b, 2, 4, 4);
  for (let i = 0; i < count; i++) {
    const l = b.q ? 0.039 - i * 0.0255 : 0.027 - i * 0.05;
    const w = (b.q ? 0.0125 : 0.022) * [0.96, 1, 0.96, 0.84][i];
    tube(
      b.on(J.FINGERS_R),
      [inFist(0.046, 30, l), inFist(0.049, 70, l), inFist(0.043, 108, l)],
      [w * 1.08, w * 1.02, w],
      sides,
      per,
      PORCELAIN,
      MOTTLED,
    );
    tube(
      b.on(J.TIPS_R),
      [inFist(0.043, 108, l), inFist(0.039, 158, l), inFist(0.034, 212, l)],
      [w, w * 0.94, w * 0.8],
      sides,
      per,
      PORCELAIN,
      MOTTLED,
      true,
    );
    if (b.q > 1) {
      // A long dark nail.
      tube(
        b.on(J.TIPS_R),
        [inFist(0.041, 196, l), inFist(0.037, 232, l), inFist(0.021, 256, l - 0.004)],
        [w * 0.62, w * 0.55, 0.0012],
        6,
        2,
        BLOODY,
        MOTTLED,
      );
    }
  }
  // The thumb, up over the first finger.
  tube(
    hand,
    [
      inFist(0.036, 292, 0.0),
      inFist(0.043, 236, 0.045),
      inFist(0.044, 172, 0.062),
      inFist(0.047, 120, 0.063),
    ],
    [0.018, 0.0165, 0.0145, 0.011],
    sides,
    per,
    PORCELAIN,
    MOTTLED,
    true,
  );
};
const BLOODY = blend(RED, INK, 0.45);
export const hands = twin(right, [
  [J.ELBOW_R, J.ELBOW_L],
  [J.WRIST_R, J.WRIST_L],
  [J.FINGERS_R, J.FINGERS_L],
  [J.TIPS_R, J.TIPS_L],
]);

/** Radians between two leaves, wide open. */
export const STEP = ((FAN.span / 360) * TAU) / (FAN.leaves - 1);
/** How many ways a leaf is torn: 0 whole. */
export const TORN = 4;

const ink = (rgb: readonly number[], layer: number, q: number): Ink => ({
  layer,
  q,
  tint: () => rgb as number[],
});
/**
 * A leaf of a fan along +y from its pivot, facing +z: `how` 0 whole, over it torn its own way; `guard` one of
 * the two outer ones, all steel.
 */
export const leaf = (s: State, how: number, guard: boolean): number[] => {
  const out: number[] = [];
  const { paper, long, tail } = FAN;
  const [w, t] = guard ? [0.017, 0.0065] : [0.0095, 0.0022];
  const point: [number, number, number][] = s.q
    ? [
        [w * 0.8, t, -tail],
        [w, t, long - 0.06],
        [0.0015, t * 0.4, long + (guard ? 0.03 : 0.015)],
      ]
    : [
        [w * 0.8, t, -tail],
        [w * 0.4, t, long + 0.015],
      ];
  const fine: [number, number, number][] = [
    [w * 0.8, t, -tail],
    [w, t, 0.05],
    [w * (guard ? 1.35 : 0.85), t, long - 0.075],
    [w * (guard ? 1.5 : 1.5), t, long - 0.04],
    [0.0015, t * 0.4, long + (guard ? 0.03 : 0.015)],
  ];
  bar(
    out,
    [0, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
    s.q > 1 ? fine : point,
    0.002,
    ink(guard ? STEEL : IRON, SHINE, s.q),
    [1, 0],
  );
  const half = STEP * 0.62;
  const cut = (u: number) => {
    if (!how) {
      return 1;
    }
    const x = Math.abs(((u * (how + 1)) % 1) * 2 - 1);
    return 1 - (0.12 + 0.55 * chance(Math.floor(u * (how + 1)), how)) * (1 - 0.75 * x);
  };
  const face =
    (rgb: number): ((u: number, v: number) => readonly number[]) =>
    (u, v) => {
      // White paper, a broad red band, a slate edge: the bands join from leaf to leaf into arcs.
      const c =
        v > 0.885 ? SLATE : v > 0.515 && v < 0.805 ? RED : v > 0.435 && v < 0.485 ? RED : PAPER;
      return c.map(x => x * (0.92 + 0.16 * u) * rgb);
    };
  weave(
    {
      f: (u, v) => {
        const r = paper + (long - 0.045 - paper) * v;
        const a = (u * 2 - 1) * half;
        // Folded once along its rib.
        return [Math.sin(a) * r, Math.cos(a) * r, 0.0043 - 0.0022 * Math.abs(u * 2 - 1)];
      },
      us: steps(0, 1, by(s, 2, 2, how ? 6 : 2)),
      vs: by(
        s,
        [0, 0.5, 0.52, 0.8, 1],
        [0, 0.5, 0.52, 0.8, 0.82, 1],
        [0, 0.43, 0.44, 0.48, 0.49, 0.51, 0.52, 0.8, 0.81, 0.89, 0.9, 1],
      ),
      away: () => [0, 0, 1],
      dye: face(1),
      layer: -1,
      hem: how ? cut : undefined,
      back: s.q ? { dye: face(0.8), thick: 0.0015 } : undefined,
    },
    () => out,
  );
  return out;
};
