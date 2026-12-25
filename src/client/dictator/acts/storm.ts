// The Dictator in the air (docs/BOSS.md "STORM"): hanging, calling the lightning, spent. The host
// moves him; the bob, the trailing legs (his robes' tails are on them) and the jerks are drawn here.
import { mixed, plus } from './body';
import type { Body } from './body';
import { bump, drift, eased, knock, panting, shake } from './life';
import { alive } from './moment';
import type { Moment } from './moment';
import { CALLED, HUNG, SLUMPED } from './stances';
import { CASTS, HOVERS, SINKS } from './timings';

const TAU = 2 * Math.PI;

/** A slow uneven swing in about [-1, 1]: three rates that never meet, `c` the channel. */
export const sway = (t: number, c: number, rate = 1): number =>
  0.5 * Math.sin(TAU * (0.41 * rate * t + 0.37 * c)) +
  0.27 * Math.sin(TAU * (0.67 * rate * t + 0.61 * c)) +
  0.45 * drift(t, 210 + c, 1.1 * rate);

/** `b` hung from nothing, `k` of it: bobbing, the legs behind the bob, each joint swinging after the one over it. */
export const adrift = (b: Body, t: number, k: number): Body => {
  const bob = (late: number) => k * HOVERS.bob * sway(t - late, 0);
  const side = (late: number) => k * sway(t - late, 1, 0.8);
  const fore = (late: number) => k * sway(t - late, 2, 0.9);
  return plus(b, {
    hips: [0.035 * side(0), bob(0), 0.03 * fore(0)],
    pelvis: [0.06 * fore(0.05), 0.08 * k * sway(t, 3, 0.7), 0.05 * side(0.05)],
    spine: [0.05 * fore(0.2), 0.04 * k * sway(t, 3.6, 0.8), -0.04 * side(0.2)],
    chest: [-0.05 * fore(0.35), 0.05 * k * sway(t, 4, 0.9), -0.04 * side(0.35)],
    neck: [0.04 * k * sway(t, 5), 0.05 * k * sway(t, 6, 0.8), 0.04 * side(0.5)],
    head: [0.05 * k * sway(t, 7, 1.2), 0.07 * k * sway(t, 8, 0.9), 0.04 * k * sway(t, 9)],
    clavL: [-0.5 * bob(0.3) + 0.09 * k * sway(t, 44, 1.2), 0.09 * k * sway(t, 10, 1.3)],
    clavR: [-0.5 * bob(0.38) + 0.09 * k * sway(t, 45, 0.8), 0.08 * k * sway(t, 11, 0.8)],
    legL: [
      ...[0.04 * side(0.45), bob(0.24) + 0.03 * k * sway(t, 12), 0.09 * fore(0.4)],
      ...[0.03 * side(0.3), 0, 0, 0.13 * k * sway(t, 13), 0, 0.08 * k * sway(t, 14)],
      0.15 * k * sway(t, 15),
    ],
    legR: [
      ...[0.045 * side(0.55), bob(0.32) + 0.035 * k * sway(t, 16), 0.1 * fore(0.56)],
      ...[0.03 * side(0.36), 0, 0, 0.14 * k * sway(t, 17), 0, 0.08 * k * sway(t, 18)],
      0.15 * k * sway(t, 19),
    ],
    armL: [
      ...[0.03 * k * sway(t, 20), -0.8 * bob(0.3), 0.04 * k * sway(t, 21), 0],
      ...[0.1 * k * sway(t, 22), 0.1 * k * sway(t, 23), 0],
      ...[0.1 * k * sway(t, 24), 0.14 * k * sway(t, 25), 0.1 * k * sway(t, 26)],
    ],
    armR: [
      ...[0.03 * k * sway(t, 27), -0.8 * bob(0.4), 0.04 * k * sway(t, 28), 0],
      ...[0.1 * k * sway(t, 29), 0.1 * k * sway(t, 30), 0],
      ...[0.1 * k * sway(t, 31), 0.14 * k * sway(t, 32), 0.1 * k * sway(t, 33)],
    ],
  });
};

/** Between two volleys: he presses himself up, then hangs, looking down at them. */
export const hover = ({ t }: Moment): Body => {
  const lift = bump(t, ...(HOVERS.lift as [number, number]));
  const loose = eased(t, HOVERS.loosen);
  const b = plus(HUNG, {
    pelvis: [-0.06 * lift, 0, 0],
    chest: [-0.12 * lift, 0, 0],
    neck: [-0.2 * lift, 0, 0],
    head: [-0.22 * bump(t, 0.08, 1.4), 0, 0],
    clavL: [0.16 * lift, 0],
    clavR: [0.14 * lift, 0],
    // Straight under him as he leaves the floor, then left behind.
    legL: [0, -0.08 * lift, -0.12 * (1 - loose), 0, 0, 0, 0.15 * lift],
    legR: [0, -0.16 * lift, -0.2 * (1 - loose), 0, 0, 0, 0.05 * lift],
    armL: [-0.06 * lift, 0.13 * lift, 0],
    armR: [0.05 * lift, 0.1 * bump(t, 0.05, 1.35), 0],
  });
  return alive(adrift(b, t, 0.6 + 0.4 * loose), t, 1.6);
};

/** The lightning falling: the arms up, drawn in as a volley is told, thrown open as one falls. */
export const cast = ({ t, told, bolts }: Moment): Body => {
  const up = (late: number, over = 6) => eased(t, CASTS.up, late, over);
  let b = mixed(HUNG, CALLED, up(0), {
    chest: up(0.04),
    clavL: up(0.12, 9),
    clavR: up(0),
    armL: up(0.15, 7),
    armR: up(0.02, 7),
    neck: up(0.1),
    head: up(0.14, 7),
    legL: up(0.12),
    legR: up(0.08),
  });
  b = adrift(b, t, 0.7);
  /** The volleys' pull in, and their jerk, `late` behind: never twice as strong. */
  const pull = (late: number) =>
    Math.max(
      0,
      ...told.map(
        at =>
          bump(t - late, at + CASTS.gather[0], at + CASTS.gather[1]) * (0.8 + 0.3 * drift(at, 240)),
      ),
    );
  const jerk = (late: number, hz = 2.4) =>
    bolts.reduce(
      (sum, at) => sum + knock(t - late, at, CASTS.jerk, hz) * (0.85 + 0.3 * drift(at, 241)),
      0,
    );
  /** To one side or the other, volley by volley. */
  const way = (late: number) =>
    bolts.reduce((sum, at) => sum + knock(t - late, at, CASTS.jerk, 1.9) * drift(at * 3, 242), 0);
  const [p, q] = [pull(0), pull(0.07)];
  const S = (k: number, by: number) => by * (0.5 + p) * shake(t, k);
  return alive(
    plus(b, {
      hips: [0.02 * way(0), 0.05 * jerk(0) - 0.03 * p, -0.05 * jerk(0)],
      pelvis: [0.12 * p - 0.14 * jerk(0), 0.1 * way(0), 0.06 * way(0.02)],
      spine: [0.16 * p - 0.12 * jerk(0.03) + S(21, 0.008), 0.08 * way(0.04), 0],
      chest: [0.16 * q - 0.12 * jerk(0.05) + S(22, 0.01), 0.1 * way(0.06), 0.05 * way(0.05)],
      neck: [0.24 * q - 0.07 * jerk(0.05), 0, 0.06 * way(0.08)],
      head: [0.2 * pull(0.2) - 0.16 * jerk(0.15, 2.9) + S(23, 0.012), 0.1 * way(0.1), 0],
      clavL: [-0.12 * p + 0.06 * jerk(0.03) + 0.2 * way(0.04), 0.1 * p],
      clavR: [-0.1 * p + 0.06 * jerk(0.02) - 0.2 * way(0.02), 0.1 * p],
      legL: [
        ...[0.03 * way(0.1), 0.05 * p - 0.02 * jerk(0.08), -0.16 * p + 0.15 * jerk(0.09)],
        ...[0, 0, 0, -0.2 * p + 0.2 * jerk(0.13)],
      ],
      legR: [
        ...[0.04 * way(0.12), 0.06 * q - 0.02 * jerk(0.11), -0.12 * q + 0.11 * jerk(0.12)],
        ...[0, 0, 0, -0.2 * q + 0.2 * jerk(0.16)],
      ],
      armL: [
        ...[
          0.13 * q - 0.08 * jerk(0.05),
          -0.17 * q + 0.05 * jerk(0.05),
          -0.12 * q + 0.1 * jerk(0.05),
        ],
        ...[0, 0.2 * q, 0, 0, 0, -0.35 * q + 0.3 * jerk(0.09), S(24, 0.05)],
      ],
      armR: [
        ...[
          -0.1 * p + 0.08 * jerk(0.03),
          -0.2 * p + 0.04 * jerk(0.03),
          -0.14 * p + 0.11 * jerk(0.03),
        ],
        ...[0, 0.2 * p, 0, 0, 0, -0.35 * p + 0.3 * jerk(0.07), S(25, 0.05)],
      ],
    }),
    t,
    1.4,
  );
};

/** Spent: the strength runs out of him, he hangs low, heaving, then draws himself up at the end. */
export const sink = ({ t, left }: Moment): Body => {
  const go = Number.isFinite(left) ? 1 - Math.max(0, left) / SINKS.up : 0;
  const w = (late: number, over = 5) =>
    eased(t, SINKS.drop, late, over) * (1 - eased(go, [0.1, 1], late));
  let b = mixed(CALLED, SLUMPED, w(0.02), {
    head: w(-0.06, 9),
    neck: w(-0.04, 8),
    chest: w(0.02, 7),
    spine: w(0.05, 6),
    pelvis: w(0.1),
    armR: w(0.05, 3),
    armL: w(0.13, 3),
    clavL: eased(t, [0.3, 1.5], 0, 8) * (1 - eased(go, [0.1, 1])),
    clavR: w(-0.02, 6),
    legL: w(0.14, 6),
    legR: w(0.2, 6),
  });
  // Back to hanging, not to calling, as he draws himself up.
  b = mixed(b, HUNG, eased(go, [0, 1]));
  b = adrift(b, t, 0.75);
  const [rate, lift] = SINKS.breath;
  const tired = eased(t, [0.35, 1]) * (1 - eased(go, [0, 0.8]));
  const pant = (late: number) => panting(t - late, rate) * tired * lift;
  // The arms swing on after they fell; the head lifts at them once and gives up.
  const swing = (t0: number, hz: number) => knock(t, t0, 1.5, hz);
  const try1 = bump(t, 1.5, 2.6) * tired;
  return alive(
    plus(b, {
      hips: [0, -0.05 * knock(t, 0.3, 0.8, 1.3) + 0.25 * pant(0), 0],
      spine: [-0.6 * pant(0), 0, 0.04 * sway(t, 40, 0.7) * tired],
      chest: [-pant(0.04), 0.05 * sway(t, 41, 0.6) * tired, 0.03 * tired * drift(t, 243, 0.8)],
      neck: [0.4 * pant(0.12) - 0.16 * try1, 0, 0.05 * sway(t, 42, 0.6) * tired],
      head: [
        0.6 * pant(0.16) - 0.26 * bump(t, 1.6, 2.7) * tired,
        0.1 * sway(t, 43, 0.7) * tired,
        0,
      ],
      clavL: [1.1 * pant(0.08), 0],
      clavR: [0.9 * pant(0.03), 0],
      armL: [0.05 * swing(0.62, 0.9), 0.4 * pant(0.1), 0.11 * swing(0.55, 0.83)],
      armR: [0.04 * swing(0.55, 1.1), 0.4 * pant(0.05), 0.12 * swing(0.48, 0.92)],
      legL: [0, 0, 0.07 * swing(0.5, 0.75)],
      legR: [0, 0, 0.09 * swing(0.58, 0.68)],
    }),
    t,
    1.5,
  );
};
