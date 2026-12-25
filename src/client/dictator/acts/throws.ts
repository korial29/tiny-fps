// The Dictator's gestures as he throws his balls of energy from his shell (docs/BOSS.md "SHELL"),
// one a burst, by its kind: drawn in while the balls swell on the stones, thrown as they leave. The
// hands take turns to lead; no two are as strong.
import { BURST } from '../../../shared/boss/orbs';
import { mirrored, mixed, plus } from './body';
import type { Body } from './body';
import { bump, drift, eased, knock, shake } from './life';
import type { Gesture } from './moment';
import { COCKED, FLUNG, FURLED, HURLED, REARED, SHOVED, SLAMMED, STIRRING } from './shell-stances';
import { GESTURES, STIRS } from './timings';

const TAU = 2 * Math.PI;

/** The wound stance and the thrown one, by kind (BURST). */
const PAIRS: readonly (readonly [Body, Body])[] = [
  [
    {
      ...STIRRING,
      pelvis: [0.06, -0.3, 0],
      spine: [0, -0.18, -0.04],
      chest: [-0.04, -0.18, -0.04],
    },
    STIRRING,
  ],
  [FURLED, FLUNG],
  [COCKED, HURLED],
  [REARED, SLAMMED],
  [FURLED, SHOVED],
];

/** The arm `a` turned by `by` to his left about his shoulder. */
const swung = (a: number[], by: number): number[] => {
  const [s, c] = [Math.sin(by), Math.cos(by)];
  const o = [...a];
  for (const i of [0, 4, 7, 10]) {
    [o[i], o[i + 2]] = [c * a[i] + s * a[i + 2], c * a[i + 2] - s * a[i]];
  }
  return o;
};

/** `b` turned `off` to his left to throw that way: the trunk most of it, joint by joint, the arms the rest, each its share. */
const toward = (b: Body, off: number, armL: number, armR = armL): Body => ({
  ...plus(b, {
    pelvis: [0, 0.2 * off],
    spine: [0, 0.16 * off],
    chest: [0, 0.16 * off],
    neck: [0, 0.12 * off],
    head: [0, 0.14 * off],
  }),
  armL: swung(b.armL, armL * off),
  armR: swung(b.armR, armR * off),
});

/** The spiral stirred, `u` seconds after it was told: both hands round one middle, the high one ahead, the trunk after them. */
const stirred = (b: Body, u: number, n: number): Body => {
  const s = u - GESTURES[BURST.SPIRAL].out[0];
  const on = eased(s, [0, 0.5]);
  const { rate, high, low, twist } = STIRS;
  /** Never at one pace, nor as wide twice. */
  const at = (late: number) =>
    TAU * (rate * (s - late) + 0.16 * drift(s - late, 260 + (n % 7), 0.8)) + 0.6;
  const wide = (c: number) => on * (1 + 0.35 * drift(s, c, 0.9));
  const [r, l, h] = [at(0), at(0.13) + Math.PI, at(0.2)];
  return plus(b, {
    hips: [0.03 * on * Math.cos(h), 0.02 * on * Math.sin(h * 0.5), 0.03 * on * Math.sin(h)],
    pelvis: [0.03 * on * Math.cos(h), twist * on * Math.sin(h), 0.05 * on * Math.cos(h)],
    spine: [0.04 * on * Math.sin(at(0.28)), 0.7 * twist * on * Math.sin(at(0.27)), 0.04 * on],
    chest: [0.05 * on * Math.sin(at(0.3)), 0.7 * twist * on * Math.sin(at(0.34)), 0],
    neck: [0, -0.6 * twist * on * Math.sin(at(0.42)), 0],
    head: [0.04 * on * Math.cos(at(0.4)), -0.6 * twist * on * Math.sin(at(0.5)), 0],
    clavR: [0.1 * on * Math.sin(r), -0.1 * on * Math.cos(r)],
    clavL: [0.06 * on * Math.sin(l), -0.08 * on * Math.cos(l)],
    armR: [
      ...[
        high * wide(261) * Math.cos(r),
        0.05 * on * Math.sin(r + 0.9),
        0.7 * high * wide(262) * Math.sin(r),
        0,
      ],
      ...[
        0,
        0.3 * on * Math.sin(r),
        0,
        0.35 * on * Math.cos(at(0.09)),
        0.2 * on * Math.sin(at(0.1)),
        0,
      ],
    ],
    armL: [
      ...[
        low * wide(263) * Math.cos(l),
        0.05 * on * Math.cos(l),
        0.8 * low * wide(264) * Math.sin(l),
        0,
      ],
      ...[
        0,
        0.25 * on * Math.sin(l),
        0,
        0.3 * on * Math.cos(l - 0.5),
        0.2 * on * Math.sin(l - 0.4),
        0,
      ],
    ],
    legL: [
      0.03 * Math.cos(at(0.5)),
      0,
      0.05 * on * Math.sin(at(0.5)),
      0,
      0,
      0,
      0.1 * on * Math.sin(at(0.6)),
    ],
    legR: [
      0.03 * Math.cos(at(0.6)),
      0,
      0.07 * on * Math.sin(at(0.62)),
      0,
      0,
      0,
      0.12 * on * Math.sin(at(0.75)),
    ],
  });
};

/** His gestures for `throws` laid over `b` at `t`: the later over the earlier. */
export const throwing = (b: Body, t: number, throws: readonly Gesture[]): Body => {
  let o = b;
  for (const { at, kind, off, way, n } of throws) {
    const u = t - at;
    const G = GESTURES[kind];
    if (!G || u <= 0 || u >= G.over + 0.2) {
      continue;
    }
    // The spiral is stirred the way it turns; else one hand leads, then the other.
    const left = kind === BURST.SPIRAL ? way < 0 : !!(n & 1);
    const force = 0.94 + 0.1 * drift(n * 1.7, 250);
    const wound = PAIRS[kind][0];
    const cast = kind === BURST.SPIRAL ? stirred(PAIRS[kind][1], u, n) : PAIRS[kind][1];
    let [a, z] = left ? [mirrored(wound), mirrored(cast)] : [wound, cast];
    if (kind === BURST.FAN) {
      // Its balls leave aside of the mark and curl to it: so does his arm.
      const aside = Math.max(-1, Math.min(1, off));
      [a, z] = [
        toward(a, 0.5 * aside, left ? 0.1 : 0.5, left ? 0.5 : 0.1),
        toward(z, aside, left ? 0.55 : 0.1, left ? 0.1 : 0.55),
      ];
    } else {
      const turned = 0.22 * drift(n * 2.3, 251);
      [a, z] = [toward(a, -turned, 0.3), toward(z, turned, 0.3)];
    }
    const out = (late: number, over = 6) => eased(u, G.out, late, over);
    // Both hands of the wave come down with his back, not behind it.
    const lag = kind === BURST.WAVE ? 0.02 : 0.045;
    const lead = left ? lag : 0;
    const late = {
      pelvis: -0.05,
      spine: -0.025,
      chest: 0,
      clavL: lag - lead,
      clavR: lead,
      armL: lag + 0.01 - lead,
      armR: 0.01 + lead,
      neck: 0.02,
      head: 0.05,
      legL: 0.07,
      legR: 0.1,
    };
    const parts = Object.entries(late) as [keyof typeof late, number][];
    const went = Object.fromEntries(
      parts.map(([k, l]) => [k, out(l, k.startsWith('leg') ? 4 : 7)]),
    );
    /** In over the wind-up, away again once it is thrown, the trunk before the arms. */
    const held = (l: number) =>
      force * eased(u, [0, G.wind], 0.5 * l) * (1 - eased(u, [G.hold, G.over], 1.4 * l));
    const there = Object.fromEntries(parts.map(([k, l]) => [k, held(l)]));
    o = mixed(o, mixed(a, z, out(-0.03), went), held(0), there);
    // His arms go up and come down in arcs, out before him.
    const arc =
      kind === BURST.WAVE
        ? (l: number) =>
            -0.17 * force * (bump(u - l, 0, G.wind + 0.06) + 1.4 * bump(u - l, G.out[0], G.out[1]))
        : () => 0;
    // The strain as it is held in, the kick as it leaves him.
    const strain = eased(u, [0.1, G.out[0]]) * (1 - out(0, 0)) * force;
    const kick = (l: number, hz = 2.3) => force * knock(u - l, G.out[1] - 0.08, 0.5, hz);
    const S = (k: number, by: number) => by * strain * shake(t, k);
    o = plus(o, {
      hips: [S(30, 0.004), 0.035 * kick(0) - 0.02 * strain, 0.03 * kick(0.03)],
      spine: [S(31, 0.01) + 0.04 * kick(0.04)],
      chest: [S(32, 0.012) + 0.05 * kick(0.07)],
      neck: [0.05 * kick(0.1)],
      head: [S(33, 0.014) + 0.08 * kick(0.13, 2.7)],
      armL: [S(34, 0.007), S(35, 0.007) + 0.02 * kick(0.05), S(36, 0.007) + arc(0.05)],
      armR: [S(37, 0.007), S(38, 0.007) + 0.025 * kick(0.02), S(39, 0.007) + arc(0.02)],
      legL: [0, 0.02 * kick(0.1), 0.05 * kick(0.12, 1.7), 0, 0, 0, 0.12 * kick(0.16, 1.9)],
      legR: [0, 0.025 * kick(0.14), 0.06 * kick(0.16, 1.5), 0, 0, 0, 0.12 * kick(0.2, 1.7)],
    });
  }
  return o;
};
