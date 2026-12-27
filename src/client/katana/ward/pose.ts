// The held guard's poses (state.ts): the hands and the blade, the trunk, the hips, and an attacker
// parried, his blade flung aside. Seeded smooth noise keeps it alive; no allocation it can spare.
import { clamp } from '../../../shared/maths/clamp';
import { TAU } from '../../../shared/physics';
import { drift, dwell } from '../../ready/life';
import { JOINT as J, axis, mul, slerp } from '../../rig';
import type { Pose, Quat } from '../../rig';
import { ease } from '../../shape/ease';
import { WORN } from '../flow';
import { through } from '../keys';
import { curve as splined, sample } from '../own/spline';
import {
  ALIVE,
  BREATH,
  CLEAR,
  DRIFT,
  FLUNG,
  FLUNG_OWN,
  FLUNG_TRUNK,
  HIPS,
  HIT_OWN,
  LATE,
  LET,
  OWN,
  PASS,
  ROLL_OWN,
  SEEN,
  SHIFT,
  SHOCK,
  SHOCK_HIPS,
  SHOCK_OWN,
  SHOCK_TRUNK,
  SHUDDER,
  SPENT,
  SQUARED,
  SWEEP,
  SWEEP_HIPS,
  SWEEP_OWN,
  SWEEP_TRUNK,
  TRUNK,
  WALKED,
  WALK_SINK,
  WIDE,
} from './data';
import type { Holds } from './data';
import { PART_HANDS, PART_HEAD, PART_HIPS, PART_TRUNK } from './state';
import type { Ward } from './state';

const ONE = [0];
/** A curve of [seconds, value] at `t`: 0 before it and after it. */
const curve = (K: number[][], t: number) =>
  t <= 0 || t >= K[K.length - 1][0] ? 0 : through(K, t, ONE)[0];

/** How much of the guard's `part` is on: gone by WORN of a cut started from it, at `prog`. */
export const warded = (w: Ward | undefined, part: number, prog = -1): number =>
  w ? w.s[part] * (prog < 0 ? 1 : 1 - ease(prog / WORN)) : 0;

/** No two hits as hard: this one's strength. */
const force = (w: Ward) => 1 + 0.14 * drift(w.n * 1.7, w.seed + 40, 1);
const shock = (w: Ward, late: number) =>
  w.kind === 'block' ? force(w) * curve(w.own ? SHOCK_OWN : SHOCK, w.hit - late) : 0;
const sweep = (w: Ward, late: number) =>
  w.kind === 'parry' ? force(w) * curve(w.own ? SWEEP_OWN : SWEEP, w.hit - late) : 0;
const HITS = { block: splined(HIT_OWN.block), parry: splined(HIT_OWN.parry) };
const OFF = [0, 0, 0, 0, 0, 0];
/** His own hold's way off the guard through a hit: one array, rewritten. */
const struck = (w: Ward): number[] =>
  w.hit > 0 && w.hit < 1 ? sample(HITS[w.kind], w.hit, OFF).map(v => v * force(w)) : OFF.fill(0);

/** The roll of his own view as his guard meets a cut, radians to the left. */
export const wardRoll = (w: Ward): number =>
  w.s[PART_TRUNK] * (shock(w, LATE[1]) * ROLL_OWN[0] + sweep(w, LATE[1]) * ROLL_OWN[1]);

/** The hold `k` (grip, blade) taken into the guard `H` as far as it is up, through a block or a parry: `k` itself, rewritten. */
export const wardHold = (k: number[], w: Ward | undefined, H: Holds, prog = -1): number[] => {
  const u = warded(w, PART_HANDS, prog);
  if (!w || Math.abs(u) < 1e-3) {
    return k;
  }
  const [hit, swept] = [shock(w, 0), sweep(w, 0)];
  const by = w.own ? struck(w) : undefined;
  // The steel rings in his hands.
  const buzz = w.hit > 0 && w.hit < 0.4 ? SHUDDER[0] * Math.exp(-SHUDDER[2] * w.hit) : 0;
  for (let i = 0; i < 6; i++) {
    const live = ALIVE[i < 3 ? 0 : 1] * drift(w.t, w.seed + i, ALIVE[2] * (1 + 0.11 * i));
    const ring = i < 3 || !buzz ? 0 : buzz * Math.sin(SHUDDER[1] * w.hit * (1 + 0.13 * i) + i);
    const met = by ? by[i] : hit * H.block[i] + swept * (H.parry[i] - H.guard[i]);
    const g = H.guard[i] + live + met + ring;
    k[i] += (g - k[i]) * u;
  }
  const n = Math.hypot(k[3], k[4], k[5]) || 1;
  [k[3], k[4], k[5]] = [k[3] / n, k[4] / n, k[5] / n];
  if (H === SEEN) {
    CLEAR.forEach((v, i) => (k[i] += u * w.aside * v));
  }
  if (H === OWN) {
    const low = clamp(3 * u) * Math.exp(-(((k[3] - PASS.at) / PASS.width) ** 2));
    PASS.by.forEach((v, i) => (k[i] += low * v));
  }
  return k;
};

/** The parts of the trunk in LATE: the waist, the chest, the neck, the head. */
export const [WAIST, CHEST, NECK, HEAD] = [1, 2, 3, 4];

/** The guard's own twist, bend and lean at `part` (WAIST, CHEST, NECK or HEAD), late as it takes a hit, added to `out`. */
export const wardTrunk = (w: Ward | undefined, part: number, prog: number, out: number[]) => {
  const u = warded(w, part < NECK ? PART_TRUNK : PART_HEAD, prog);
  if (!w || Math.abs(u) < 1e-3) {
    return out;
  }
  const t = w.t - 2.2 * LATE[part];
  const [hit, swept] = [shock(w, LATE[part]), sweep(w, LATE[part])];
  const breath = Math.sin(TAU * (BREATH.hz * t + 0.16 * drift(t, w.seed + 20, 0.31)));
  for (let i = 0; i < 3; i++) {
    out[i] +=
      u *
      (TRUNK[i] * (i ? 1 : 1 - SQUARED * w.aside) +
        DRIFT[0] * drift(t, w.seed + 21 + i + 5 * part, DRIFT[1] * (1 + 0.17 * i)) +
        (i === 1 ? BREATH.bend * breath : 0) +
        hit * SHOCK_TRUNK[i] +
        swept * SWEEP_TRUNK[i]);
  }
  return out;
};

const WAY = [0, 0, 0, 0, 0, 0, 0];
/** His hips' way in it (ahead, down, to the right) as footwork() takes it, the feet where they are: one array, rewritten. */
export const wardHips = (w: Ward, prog: number, speed = 0): number[] => {
  const u = warded(w, PART_HIPS, prog);
  const [hit, swept] = [shock(w, LATE[0]), sweep(w, LATE[0])];
  const on = dwell(w.t, w.seed + 30, SHIFT.every, SHIFT.go);
  const live = [
    0.5 * SHIFT.x * drift(w.t, w.seed + 31, 0.53),
    SHIFT.sink * (drift(w.t, w.seed + 32, 0.71) + 0.6 * (1 - on * on)),
    SHIFT.x * on,
  ];
  for (let i = 0; i < 3; i++) {
    WAY[i] = u * (HIPS[i] + live[i] + hit * SHOCK_HIPS[i] + swept * SWEEP_HIPS[i]);
  }
  WAY[1] *= 1 - WALK_SINK * clamp(speed / WALKED);
  return WAY;
};

/** Whether his cut was parried and he is still thrown open. */
export const thrown = (w: Ward | undefined): w is Ward => !!w && w.open < Infinity;
/** How much of the parried cut is still in him. */
export const spent = (w: Ward): number => 1 - ease(w.open / SPENT);
/** How far his arms are flung, `late` seconds late. */
const flung = (w: Ward, late = 0) => curve(FLUNG, w.open - late);

/** The hold `k` of his own view, his blade flung up to the right: `k`, rewritten. */
export const flungOwn = (k: number[], w: Ward): number[] => {
  const u = clamp(flung(w), 0, 1.1);
  for (let i = 0; i < 6; i++) {
    k[i] += (FLUNG_OWN[i] - k[i]) * u;
  }
  const n = Math.hypot(k[3], k[4], k[5]) || 1;
  [k[3], k[4], k[5]] = [k[3] / n, k[4] / n, k[5] / n];
  return k;
};

/**
 * `pose` of a parried attacker: the right arm thrown out and up with the blade, the left hand off the
 * grip, the trunk after them, the head last. The gait's stumble carries the hips
 * and the legs.
 */
export const flungOpen = (pose: Pose, w: Ward): Pose => {
  const rot: Quat[] = pose.rot.slice();
  const t = w.t;
  WIDE.forEach(([out, ahead, bend, wrist, turn], n) => {
    const s = n ? 1 : -1;
    const arm = n ? J.ARM_R : J.ARM_L;
    // Each joint after the one above it.
    const [a, f, h] = [0, 0.02, 0.045].map(l => clamp(flung(w, l + (n ? 0 : LET)), 0, 1));
    const live = (i: number) => 0.13 * drift(t, w.seed + 60 + 7 * n + i, 3.1 + 0.37 * i);
    const to = mul(
      mul(axis([0, 0, 1], s * (out + live(0))), axis([1, 0, 0], ahead + live(1))),
      axis([0, 1, 0], turn),
    );
    rot[arm] = slerp(rot[arm], to, a);
    rot[arm + 1] = slerp(rot[arm + 1], axis([1, 0, 0], bend + live(2)), f);
    rot[arm + 2] = slerp(rot[arm + 2], axis([1, 0, 0], wrist + live(3)), h);
  });
  for (const [j, k, late] of [
    [J.SPINE, 0.4, 0],
    [J.CHEST, 0.6, 0.02],
    [J.NECK, -0.25, 0.05],
    [J.HEAD, -0.2, 0.08],
  ]) {
    const u = k * flung(w, late);
    const [a, b, c] = FLUNG_TRUNK;
    rot[j] = mul(
      rot[j],
      mul(mul(axis([0, 1, 0], a * u), axis([1, 0, 0], -b * u)), axis([0, 0, 1], c * u)),
    );
  }
  return { ...pose, rot };
};
