// The Dictator's acts as he plays them (docs/BOSS.md), each a stance at a moment (Moment): on one
// knee, broken on both, risen in fury, and the execution as its victim before his last bar. A new
// act is one more function here and its line in SCENES.
import { ACT } from '../../../shared/boss/data';
import { EXEC } from '../../../shared/constants/health';
import { EXECUTE, PUMMEL } from '../../xeno/feast/constants';
import { mixed, plus } from './body';
import type { Body } from './body';
import {
  BROKEN,
  COILED,
  FLOORED,
  KNEEL,
  KNELT,
  LEG,
  OPEN,
  PROPPED,
  PUSHED,
  RISE,
  SPENT,
} from './data';
import { bump, drift, eased, falling, knock, panting, shake, swaying } from './life';

/** What an act is posed from. */
export interface Moment {
  /** Seconds since it started, and until it ends (Infinity: nobody said). */
  t: number;
  left: number;
  /** He stands so: the gait's feet and hips, before it and after it. */
  stand: Body;
  /** His katana in his hand. */
  blade: boolean;
  /** Any other weapon in it. */
  armed: boolean;
  /** RISE out of an execution: thrown down first. */
  felled: boolean;
  /** The execution's ticks (EXEC.TICKS at its end), and whether by the fists. */
  e: number;
  fist: boolean;
}

/** The execution's scene, beside the acts' (ACT). */
export const EXECUTION = -1;

/** The fine life every stance has: each joint's own slow drift, `k` of it. */
const alive = (b: Body, t: number, k = 1): Body => {
  const n = (c: number, by: number, rate?: number) => k * by * drift(t, c, rate);
  return plus(b, {
    hips: [n(1, 0.008), 0, n(2, 0.008)],
    pelvis: [n(3, 0.02), n(4, 0.03), n(5, 0.015)],
    spine: [n(6, 0.02), n(7, 0.025), n(8, 0.02)],
    chest: [n(9, 0.02), n(10, 0.03), n(11, 0.02)],
    neck: [n(12, 0.03, 1.7), n(13, 0.04, 1.5), n(14, 0.03, 1.6)],
    head: [n(15, 0.035, 2.1), n(16, 0.05, 1.8), n(17, 0.03, 2)],
    clavL: [n(18, 0.03), n(19, 0.03)],
    clavR: [n(20, 0.03), n(21, 0.03)],
    legL: [
      0,
      0,
      0,
      0,
      0,
      0,
      n(22, 0.02, 1.9) * (b.legL[7] > 0.5 ? 1 : 0),
      0,
      n(23, 0.02),
      n(24, 0.05, 1.1),
    ],
    legR: [0, 0, 0, 0, 0, 0, n(25, 0.03, 1.4), 0, n(26, 0.03), n(27, 0.06, 1.3)],
  });
};

/** On one knee: his legs give way, he props himself, heaves, looks up, and pushes himself up. */
const kneel = ({ t, left, stand, blade, armed }: Moment): Body => {
  const low = blade || armed ? { ...KNELT } : PROPPED;
  if (armed) {
    [low.armR, low.plant] = [SPENT.armR, SPENT.plant];
  }
  const down = falling(t, KNEEL.fall, 1.8);
  const bow = eased(t, KNEEL.bow, 0, 7);
  const prop = eased(t, KNEEL.prop);
  // Up again: his weight goes ahead first, then the legs drive, the trunk last.
  const go = Number.isFinite(left) ? 1 - Math.max(0, left) / KNEEL.up : 0;
  const drive = eased(go, [0.22, 0.95]);
  const lead = bump(go, 0, 0.8);
  const legs = Math.max(0, down - drive);
  const trunk = (w: number, late: number) => w * (1 - eased(go, [0.35, 1], late));
  let b = mixed(stand, low, legs, {
    pelvis: trunk(eased(t, KNEEL.bow, -0.06, 5), -0.05),
    spine: trunk(bow, 0.06),
    chest: trunk(eased(t, KNEEL.bow, 0.08, 8), 0.14),
    neck: trunk(eased(t, KNEEL.bow, 0.1, 9), 0.05),
    head: trunk(eased(t, KNEEL.bow, 0.15, 10), 0),
    legL: eased(t, [0.02, 0.25]) * (1 - eased(go, [0.55, 1])),
    legR: Math.max(0, falling(t, KNEEL.fall, 1.5) - eased(go, [0.4, 0.92])),
    armL: eased(t, [0.2, 0.7], 0, 4) * (1 - eased(go, [0.5, 1])),
    armR: prop * (1 - eased(go, [0.55, 1])),
    clavR: eased(t, KNEEL.prop, 0.09, 6) * (1 - eased(go, [0.3, 0.86])),
    plant: prop * (1 - eased(go, [0.5, 0.92])),
  });
  // A foot that steps is off the floor.
  const step = 0.09 * bump(t, 0.06, 0.36) + 0.05 * bump(go, 0.55, 1);
  const heel = 0.1 * bump(go, 0.42, 0.92);
  // The knee is on its spot only once he is on it.
  const on = (t > KNEEL.fall[1] ? 1 : down ** 3) * (1 - eased(go, [0.22, 0.42]));
  b.legR = b.legR.slice();
  b.legR[7] = on;
  // The foot tucks under after the knee, the toes last; pushing up, the toes leave it last.
  const tuck = eased(t, [KNEEL.toes[0], KNEEL.toes[1] - 0.1]) * (1 - eased(go, [0.46, 0.96]));
  b.legR[6] = stand.legR[6] + (low.legR[6] - stand.legR[6]) * tuck;
  b.legR[9] = low.legR[9] * eased(t, KNEEL.toes, 0, 4) * (1 - eased(go, [0.6, 1]));
  const hit = knock(t, KNEEL.fall[1], 0.55);
  const [rate, lift, calm] = KNEEL.breath;
  const tired = eased(t, [0.3, 0.8]) * (1 - eased(go, [0.3, 0.8]));
  const pant = panting(t, rate) * tired * (0.55 + 0.45 * Math.exp(-calm * t)) * lift;
  const late = panting(t - 0.09, rate) * tired * lift;
  // The head comes up slowly to look at them, not straight: it drops back once on the way.
  const look = eased(t, KNEEL.look, 0, 3) - 0.3 * bump(t, 1.25, 1.8);
  const [gn, gh] = KNEEL.glare;
  const up = look * (1 - eased(go, [0.5, 1]));
  const strain = bump(go, 0, 1);
  // The foot ahead lands on its ball, the heel after; it lifts again as he leans over it to push.
  const heels = 0.36 * bump(t, 0.06, 0.62) + 0.16 * bump(go, 0.02, 0.6);
  const sink = bump(t, KNEEL.sink[0], KNEEL.sink[1]);
  b = plus(b, {
    hips: [0.012 * drift(t, 30, 0.8) * tired, 0, -0.05 * lead + KNEEL.sink[2] * sink],
    pelvis: [
      0.1 * lead + 0.06 * hit + 0.14 * sink,
      0.08 * drift(t, 39, 0.8) * tired,
      0.02 * drift(t, 31, 0.7),
    ],
    spine: [
      -0.6 * pant - 0.12 * bump(t, 0, 0.26) + 0.1 * hit + 0.08 * lead - 0.05 * sink,
      0,
      0.05 * drift(t, 28, 0.9) * tired,
    ],
    chest: [
      -pant - 0.2 * bump(t, 0.02, 0.3) + 0.14 * knock(t, 0.44) + 0.012 * shake(t, 1) * strain,
      0.05 * hit,
      0,
    ],
    neck: [0.5 * late + gn * up + 0.2 * knock(t, 0.47), 0.08 * drift(t, 32, 0.6) * look, 0],
    head: [
      0.5 * late - 0.3 * bump(t, 0.02, 0.26) + gh * up + 0.25 * knock(t, 0.5),
      0.1 * drift(t, 33, 0.7) * tired,
      0.05 * drift(t, 34, 0.9),
    ],
    clavL: [0.9 * late, 0.3 * pant],
    clavR: [0.6 * pant + 0.03 * strain, 0],
    legL: [0, step, 0, 0.02 * drift(t, 35), 0, 0, heels],
    legR: [0, heel, 0],
    armL: [
      0,
      0.4 * pant,
      0.02 * drift(t, 36, 0.9),
      0,
      0,
      0,
      0,
      0.1 * drift(t, 37),
      0,
      0.12 * drift(t, 38),
    ],
    armR: [
      0.006 * shake(t, 2) * strain,
      0.25 * pant,
      0,
      0,
      0.15 * drift(t, 27, 1.3) + 0.3 * hit,
      0.2 * drift(t, 26, 1.1) + 0.8 * late,
      0,
    ],
  });
  return alive(b, t);
};

/** The stunned man's swaying laid over `b`, `k` of it: from the hips up, each joint after the one under it. */
const reeling = (b: Body, t: number, k: number, slack = 1): Body => {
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
  return plus(b, {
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
  });
};

const spent = (blade: boolean): Body => (blade ? { ...SPENT, drag: [1, SPENT.drag[1]] } : SPENT);

/** Broken: both knees to the floor, then stunned, swaying, dead arms, the head rolling. */
const broken = ({ t, stand, blade }: Moment): Body => {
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

/** RISE's clock at `u` seconds of one thrown down first (RISE.warp). */
const warped = (u: number): number => {
  const W = RISE.warp;
  const i = Math.max(
    1,
    W.findIndex(([a]) => a >= u),
  );
  const [[a, x], [b, y]] = u >= RISE.length ? [W[W.length - 2], W[W.length - 1]] : [W[i - 1], W[i]];
  return x + ((y - x) * (Math.min(u, RISE.length) - a)) / (b - a);
};

/** Up in fury: coiled on his knees, a foot ahead, driven up, the arms thrown wide; from the floor when `felled`. */
const rise = ({ t, left, stand, blade, armed, felled }: Moment): Body => {
  const own = Number.isFinite(left) ? Math.max(0, RISE.length - Math.max(left, 0)) : t;
  const u = felled ? warped(own) : own;
  const at = (k: number[], late = 0, over = 0) => eased(u, k, late, over);
  const coil = at(RISE.coil);
  let b = mixed(spent(blade), { ...COILED, drag: [0, SPENT.drag[1]] }, coil, {
    head: at(RISE.coil, 0.06, 5),
    neck: at(RISE.coil, 0.03, 5),
    armL: at([0.08, 0.6], 0, 5),
    armR: at([0.02, 0.52], 0, 6),
  });
  b = reeling(b, t + 3.1, 0.7 * (1 - coil));
  // The left foot planted ahead, then the hips driven up over it.
  const foot = at(RISE.step);
  const drive = at(RISE.drive);
  const [near, back] = [at([1.2, 1.55]), at(RISE.back)];
  const planted = KNELT.legL;
  b.legL = b.legL.map((v, i) => v + (planted[i] - v) * foot);
  b.legL = b.legL.map((v, i) => v + (stand.legL[i] - v) * near);
  b.legL[1] += 0.13 * bump(u, ...(RISE.step as [number, number])) + 0.05 * bump(u, 1.2, 1.55);
  b.legL[7] = 1 - at([RISE.step[0], RISE.step[0] + 0.12]);
  const tuck = at([0.3, 0.7]);
  b.legR = b.legR.map((v, i) => v + (KNELT.legR[i] - v) * tuck);
  b.legR = b.legR.map((v, i) => v + (stand.legR[i] - v) * back);
  b.legR[1] += 0.1 * bump(u, ...(RISE.back as [number, number]));
  b.legR[7] = 1 - at([RISE.drive[0], RISE.drive[0] + 0.2]);
  const low = b.hips[1];
  b.hips = b.hips.map((v, i) => v + (stand.hips[i] - v) * (i === 1 ? drive : at(RISE.drive, 0.08)));
  // Crouched under the last of it, then up with the arms.
  b.hips[1] = low + (stand.hips[1] - 0.1 - low) * drive + 0.06 * at(RISE.open);
  b.hips[2] -= 0.09 * bump(u, 0.6, 1.3);
  // The burst: the hips first, the chest, the arms, the head last, each past its place and back.
  const wide = (late: number, over: number) => at(RISE.open, late, over);
  const shown = { ...OPEN, hips: b.hips, legL: b.legL, legR: b.legR };
  b = mixed(b, shown, wide(0, 0), {
    pelvis: wide(-0.16, 4),
    spine: wide(-0.1, 7),
    chest: wide(-0.05, 8),
    clavL: wide(-0.02, 8),
    clavR: wide(-0.04, 8),
    armL: wide(0.02, 7),
    armR: wide(0, 8),
    neck: wide(0.04, 6),
    head: wide(0.08, 7),
  });
  const fury = coil * (0.4 + 0.6 * at([0.6, 1.4])) * (1 - 0.4 * wide(0.2, 0));
  const S = (k: number, by: number) => by * fury * shake(t, k);
  const roar = wide(0.05, 0);
  b = plus(b, {
    hips: [0.02 * drift(t, 90, 1.1), 0.006 * S(3, 1), 0],
    pelvis: [0.12 * bump(u, 0.55, 1.35), 0.12 * bump(u, 0.6, 1.4), -0.05 * bump(u, 0.55, 1.2)],
    spine: [0.12 * bump(u, 1.1, 1.52) + S(4, 0.008), -0.08 * bump(u, 0.9, 1.5), 0],
    chest: [0.14 * bump(u, 1.16, 1.56) + S(5, 0.012), 0.02 * S(1, 1), S(6, 0.008)],
    neck: [-0.24 * bump(u, 0.5, 1.45) + S(7, 0.012), 0, 0],
    head: [-0.3 * bump(u, 0.55, 1.5) + S(8, 0.016), 0.05 * roar * drift(t, 91, 2.6), 0],
    clavL: [S(9, 0.02), 0],
    clavR: [S(10, 0.02), 0],
    armL: [S(11, 0.007), S(12, 0.007) + 0.05 * drift(t, 92, 1.6) * roar, S(13, 0.006)],
    armR: [S(14, 0.007), S(15, 0.008) + 0.05 * drift(t, 93, 1.4) * roar, S(16, 0.006)],
  });
  if (armed) {
    b.armR = b.armR.slice();
  }
  return alive(felled ? thrown(b, t, blade) : b, t, 1 - 0.4 * fury);
};

/** Thrown down by the last blow: his side slams on the floor, bounces, his hands push him off it. */
const thrown = (b: Body, t: number, blade: boolean): Body => {
  const [slam, lie, up] = RISE.floored;
  const fall = falling(t, [0, slam], 1.6);
  const off = (late: number) => 1 - eased(t, [lie, up], late);
  const on = (late: number, late2 = late) => falling(t, [late, slam + late], 1.5) * off(late2);
  const hit = knock(t, slam, 0.4, 3.1);
  const lay = plus(FLOORED, {
    hips: [0, RISE.bounce * Math.max(0, bump(t, slam, slam + 0.2)), 0],
    spine: [0.12 * hit, 0.05 * hit, -0.1 * hit],
    chest: [0.12 * knock(t, slam + 0.02, 0.4), 0, -0.16 * bump(t, slam, slam + 0.2)],
    neck: [0, 0.1 * hit, -0.2 * bump(t, slam + 0.02, slam + 0.2)],
    head: [0.1 * drift(t, 95, 2), 0.1 * drift(t, 96, 2), -0.25 * bump(t, slam + 0.03, slam + 0.24)],
  });
  const w = fall * off(0);
  // His hips go round his left knee, not straight to the floor.
  const [px, py] = RISE.pivot;
  const polar = (h: number[]) => [
    Math.hypot(h[0] - px, h[1] - py),
    Math.atan2(px - h[0], h[1] - py),
  ];
  const [[r0, a0], [r1, a1]] = [polar(b.hips), polar(lay.hips)];
  const [r, a] = [r0 + (r1 - r0) * w, a0 + (a1 - a0) * w];
  const round = [px - r * Math.sin(a), py + r * Math.cos(a), b.hips[2] * (1 - w) + lay.hips[2] * w];
  // The right knee over the left one as they turn, not into it.
  const rolled = Math.sin(Math.PI * Math.min(1, w));
  lay.legL = plus(lay, {
    legL: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0.35 * hit + 0.3 * bump(t, slam + 0.1, lie + 0.2)],
  }).legL;
  lay.legR = lay.legR.map((v, i) => v + rolled * (i === 3 ? 0.06 : i === 4 ? 0.05 : 0));
  // His hands: on the floor as he fell, drawn in under his shoulders to push, then off it.
  const push = eased(t, [lie - 0.02, up - 0.2]);
  const arms = mixed(lay, PUSHED, push);
  // As he goes over, his knees no longer hold his pelvis level.
  const from = { ...b, legL: b.legL.slice(), legR: b.legR.slice() };
  for (const leg of [from.legL, from.legR]) {
    leg[7] *= Math.max(0, 1 - 5 * w);
  }
  return mixed(from, { ...lay, hips: round, armL: arms.armL, armR: arms.armR }, w, {
    hips: 1,
    // Rolled over with the thigh, or the knee would bend sideways.
    pelvis: w ** 0.75,
    spine: on(0.01, 0.04),
    chest: on(0.02, 0.08),
    neck: on(0.03, 0),
    head: on(0.05, -0.05),
    clavL: on(0, 0.05),
    clavR: on(0, 0.05),
    armL: falling(t, [0, slam], 1.5) * (1 - eased(t, [up - 0.12, up + 0.16])),
    armR: falling(t, [0, slam + 0.02], 1.5) * (1 - eased(t, [up - 0.06, up + 0.24])),
    drag: blade ? on(0) : 0,
  });
};

/** The execution's victim, on his knees already: he looks up at his killer, takes the first blow, folds on it, is left reeling for the last. */
const executed = ({ e, blade, fist }: Moment): Body => {
  const t = e / 60;
  const [home, held] = [EXECUTE.KNEEL[0] / 60, (fist ? PUMMEL.GUT[3] : EXECUTE.RAISE[0]) / 60];
  const end = EXEC.TICKS / 60;
  const see = eased(t, [0.05, home - 0.06], 0, 3);
  // In: thrown back by it, folded over it, then left to drop as it goes out.
  const take = t < home ? 0 : Math.min(1, (t - home) / 0.05);
  const stay = take * (1 - eased(t, [held, held + 0.3]));
  const after = eased(t, [held, held + 0.2]);
  // His head up to the last blow: dragged up by the fists' hand, by himself under the blade.
  const lift = eased(
    t,
    fist ? [PUMMEL.GRAB[0] / 60, PUMMEL.GRAB[1] / 60 + 0.05] : [end - 0.5, end - 0.14],
    0,
    3,
  );
  const k = 1 - 0.75 * see * (1 - after) - 0.5 * lift;
  const fold = fist ? 0.62 : 0.34;
  const F = (late: number) => {
    const u = t - home - late;
    return u <= 0 ? 0 : Math.min(1, u / 0.07) * (1 - eased(t, [held, held + 0.34], late));
  };
  const jerk = knock(t, held + 0.04, 0.4) * (fist ? 0.3 : 1);
  let b = plus(spent(blade), {
    hips: [0, 0, 0.05 * F(0) - 0.03 * jerk],
    pelvis: [-0.05 * see + 0.3 * fold * F(0), 0, 0],
    spine: [-0.1 * see + 0.55 * fold * F(0.02) + 0.12 * jerk - 0.08 * lift, 0, 0.03 * after],
    chest: [
      -0.12 * see + 0.6 * fold * F(0.03) + 0.14 * jerk - 0.12 * lift,
      0.08 * F(0),
      0.05 * after,
    ],
    neck: [-0.4 * see - 0.12 * F(0.02) + 0.3 * after - 0.48 * lift, 0, -0.05 * see],
    head: [
      -0.46 * see - 0.3 * bump(t, home, home + 0.16) + 0.42 * after + 0.15 * F(0.08) - 0.66 * lift,
      0.12 * after * (1 - lift),
      -0.08 * see,
    ],
    clavL: [0.25 * F(0.02), 0.25 * F(0.02)],
    clavR: [0.3 * F(0), 0.3 * F(0)],
  });
  // His hands thrown forward by it, then shut on what is in him; after it the right falls, the left stays on the wound.
  const [hy, hz] = fist ? [0.74, -0.3] : [0.86, -0.36];
  const grab = (late: number) => eased(t, [home + 0.03 + late, home + 0.17 + late], 0, 5);
  const clutch = (sd: number, x: number, y: number, z: number) => [
    ...[x, y, z, 0],
    ...[sd, -0.35, 0.5],
    ...[-sd * 0.8, 0.12, -0.45],
    ...[sd * 0.4, 0.1, -0.9],
  ];
  b = mixed(b, b, 0, {});
  const lr = grab(0) * (1 - eased(t, [held + 0.02, held + 0.36], 0, 4));
  const ll = grab(0.035) * (1 - 0.0 * lift);
  const hold = {
    ...b,
    armL: clutch(-1, -0.085, hy - 0.03, hz + 0.02),
    armR: clutch(1, 0.09, hy, hz),
  };
  const wound = { ...b, armL: clutch(-1, -0.07, fist ? 0.7 : 0.8, -0.2) };
  hold.armL = mixed(hold, wound, eased(t, [held, held + 0.22])).armL;
  b = mixed(b, hold, 0, { armL: ll, armR: lr });
  b = plus(b, {
    armL: [0, 0, 0.12 * -bump(t, home - 0.01, home + 0.12)],
    armR: [0, 0.03 * bump(t, home - 0.01, home + 0.12), -0.2 * bump(t, home - 0.01, home + 0.12)],
  });
  b = reeling(b, t + 1.7, 0.55 * k * (1 - 0.7 * stay), 1 - Math.max(lr, 0.0));
  const pain = 0.4 * stay + 0.25 * lift;
  return alive(
    plus(b, {
      chest: [0.02 * pain * shake(t, 21), 0, 0.012 * pain * shake(t, 22)],
      head: [0.02 * pain * shake(t, 23), 0.03 * pain * shake(t, 24), 0],
    }),
    t + 1.7,
  );
};

/** Each act's scene, by ACT; an act without one is his plain stance (FIGHT, and those still to come). */
export const SCENES: Partial<Record<number, (m: Moment) => Body>> = {
  [ACT.KNEEL]: kneel,
  [ACT.BROKEN]: broken,
  [ACT.RISE]: rise,
  [EXECUTION]: executed,
};

export { LEG };
