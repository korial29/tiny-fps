// ACT.BROKEN: on both knees, stunned, swaying.
import { mixed, plus } from './body';
import type { Body, Parts } from './body';
import { BROKEN, SPENT } from './data';
import { bump, drift, eased, falling, knock, panting, swaying } from './life';
import { alive } from './moment';
import type { Moment } from './moment';

/** The stunned man's swaying laid over `b`, `k` of it: from the hips up, each joint after the one under it. */
export const reeling = <B extends Pick<Body, 'armL' | 'armR'> & Parts<B>>(
  b: B,
  t: number,
  k: number,
  slack = 1,
): B => {
  const at = (late: number) => swaying(t - late).map(v => v * k) as [number, number];
  const [p, s, c, n, h, a, l] = [0, 0.09, 0.17, 0.3, 0.42, 0.24, 0.34].map(at);
  const T = BROKEN.trunk;
  const [hn, hh] = BROKEN.head;
  const pant = panting(t, BROKEN.breath[0]) * BROKEN.breath[1] * k;
  const late = panting(t - 0.1, BROKEN.breath[0]) * BROKEN.breath[1] * k;
  /** A dead arm: it stays under the shoulder as the trunk goes, then swings after it. */
  const arm = (sd: number, w: [number, number], v: [number, number]) => {
    const [x, z] = [w[0] - v[0], w[1] - v[1]];
    return [
      slack * (0.05 * w[0] + 0.1 * x + 0.02 * drift(t, 40 + sd)),
      slack * 0.008 * Math.abs(x),
      slack * (0.06 * w[1] + 0.12 * z + 0.03 * drift(t, 43 + sd)),
      ...[0, 0, 0, 0],
      ...[slack * 0.25 * x, 0, slack * (0.3 * z + 0.2 * drift(t, 46 + sd, 1.1))],
      ...[0, 0, slack * 0.15 * drift(t, 49 + sd, 0.8)],
    ];
  };
  const sway: Partial<Body> = {
    hips: [-BROKEN.hips * p[0], 0, -0.8 * BROKEN.hips * p[1]],
    pelvis: [0.25 * T * p[1], k * (0.12 * drift(t, 52, 0.7) + 0.05 * s[0]), 0.1 * T * p[0]],
    spine: [0.4 * T * s[1] - 0.5 * pant, 0.05 * s[0], 0.45 * T * s[0]],
    chest: [0.45 * T * c[1] - pant, 0.08 * c[0], 0.55 * T * c[0]],
    neck: [0.45 * hn * n[1] + 0.4 * late, 0.12 * n[0], 0.6 * hn * n[0]],
    head: [
      0.4 * hh * h[1] + 0.5 * late,
      0.3 * h[0] * T + 0.1 * k * drift(t, 53, 0.9),
      0.5 * hh * h[0],
    ],
    clavL: [0.7 * late + 0.05 * c[0], 0.06 * l[1]],
    clavR: [0.9 * pant - 0.05 * a[0], 0.05 * a[1]],
    // His feet drag behind him as he goes, each its own way, the toes catching.
    legL: [
      k * (0.03 * l[0] + 0.03 * drift(t, 54, 0.7)),
      0,
      0,
      0,
      0,
      0,
      k * 0.1 * drift(t, 55, 1.2),
      0,
      k * 0.12 * l[0],
      k * (0.12 * drift(t, 56, 1.6) + 0.06 * a[1]),
    ],
    legR: [
      k * (0.012 * h[0] + 0.02 * drift(t, 57, 0.9)),
      0,
      0,
      0,
      0,
      0,
      k * 0.12 * drift(t, 58, 1),
      0,
      k * 0.1 * h[0],
      k * 0.12 * drift(t, 59, 1.4),
    ],
    armL: arm(-1, c, a),
    armR: arm(1, c, l),
  };
  return plus(b, sway as Partial<Parts<B>>);
};

export const spent = (blade: boolean): Body =>
  blade ? { ...SPENT, drag: [1, SPENT.drag[1]] } : SPENT;

/** Broken: both knees to the floor, then stunned, swaying, dead arms, the head rolling. */
export const broken = ({ t, stand, blade }: Moment): Body => {
  const F = BROKEN.fall;
  const down = falling(t, F, 1.8);
  const w = (late: number, over = 6) => eased(t, BROKEN.slack, late, over);
  const b = mixed(stand, spent(blade), down, {
    spine: w(-0.1),
    chest: w(-0.04, 8),
    neck: w(0.03, 9),
    head: w(0.08, 10),
    clavL: w(0),
    clavR: w(0.06),
    legL: falling(t, F, 1.5),
    legR: falling(t, [F[0] + 0.05, F[1] + BROKEN.after], 1.6),
    armL: eased(t, [0.1, 0.62], 0, 8),
    armR: eased(t, [0.14, 0.7], 0, 7),
    drag: eased(t, [0.25, 0.65]),
  });
  b.legL = b.legL.slice();
  b.legL[7] = t > F[1] ? 1 : down ** 3;
  b.legR = b.legR.slice();
  b.legR[7] = falling(t, [F[0] + 0.05, F[1] + BROKEN.after], 5);
  b.legR[3] += 0.09 * bump(t, 0.2, 0.52);
  const hit = knock(t, F[1], 0.6);
  return alive(
    reeling(
      plus(b, {
        spine: [0.16 * hit - 0.14 * bump(t, 0, 0.3), 0, 0],
        chest: [0.18 * knock(t, F[1] + 0.03, 0.6) - 0.2 * bump(t, 0.02, 0.34), 0, 0],
        neck: [0.2 * knock(t, F[1] + 0.07, 0.6), 0, 0],
        head: [0.3 * knock(t, F[1] + 0.1, 0.7) - 0.35 * bump(t, 0.02, 0.32), 0, 0],
        armL: [0, 0.05 * hit, -0.1 * bump(t, 0.1, 0.55)],
        armR: [0, 0.04 * hit, -0.14 * bump(t, 0.08, 0.5)],
      }),
      t,
      eased(t, [0.25, 1.1]),
    ),
    t,
  );
};
