// ACT.RISE into his last phase (docs/BOSS.md "SHELL"): from his knees he tears the stones out of the
// floor, heave by heave, is lifted off it among them, and draws them shut round him.
import { mixed, plus, through } from './body';
import type { Body } from './body';
import { reeling, spent } from './broken';
import { RISE, SPENT } from './data';
import { bump, drift, eased, knock, shake } from './life';
import { alive } from './moment';
import type { Moment } from './moment';
import { CLENCHED, DELVED, FURLED, HAULED, LIFTED, POISED, SHOVED } from './shell-stances';
import { poised } from './shell';
import { warped } from './rise';
import { adrift } from './storm';
import { cast } from './thrown';
import { RAISES } from './timings';

/** The stones shut on him: folded in, but upright, the fists together. */
const SHUT = mixed(FURLED, CLENCHED, 0.35, { armL: 0, armR: 0, clavL: 0, clavR: 0 });
/** The lock's kick: opened a little, short of a throw. */
const LOCKED = mixed(SHUT, SHOVED, 0.55);

export const raise = ({ t, left, blade, felled, fist }: Moment): Body => {
  const own = Number.isFinite(left) ? Math.max(0, RISE.length - Math.max(left, 0)) : t;
  const u = felled ? warped(own, RAISES.warp) : own;
  const K = RAISES.keys;
  const low = reeling(spent(blade), t + 3.1, 0.7 * (1 - eased(u, [0, 0.2])));
  let b = through(
    [
      [0, low],
      [K.delved, DELVED],
      [K.hauled, HAULED],
      [K.lifted, LIFTED],
      [K.shut, SHUT],
      [K.open, LOCKED],
      [K.poised, POISED],
    ],
    u,
    {
      pelvis: -0.05,
      spine: -0.02,
      chest: 0.01,
      neck: 0.03,
      head: 0.06,
      clavL: 0.02,
      armR: 0.015,
      armL: 0.06,
      legL: 0.02,
      legR: 0.05,
    },
  );
  // Both knees off the floor, one after the other, each on its spot until it is.
  ([b.legL, b.legR] as const).forEach((leg, i) => {
    leg[7] = 1 - eased(u, RAISES.knees, 0.04 * i);
    const free = eased(u, RAISES.free, 0.04 * i);
    const spot = i ? SPENT.legR : SPENT.legL;
    for (const k of [3, 4, 5]) {
      leg[k] = spot[k] + (leg[k] - spot[k]) * free;
    }
  });
  const hang = eased(u, RAISES.hangs);
  b = adrift(b, t, 0.8 * hang);
  // Each beat of stones is a heave: he gives, then the back and the arms jerk up with them.
  const heave = (late: number) =>
    RAISES.heaves.reduce(
      (sum, at, i) => sum + (0.75 + 0.2 * i) * knock(u - late, at, 0.42, 2.9 - 0.4 * i),
      0,
    ) *
    (1 - hang);
  const lock = (late: number, hz = 3.1) => knock(u - late, RAISES.lock, 0.42, hz);
  // The load shakes him until they hold by themselves.
  const load = eased(u, [0.05, 0.4]) * (1 - eased(u, [1.35, 1.6]));
  const S = (k: number, by: number) => by * load * shake(t, k);
  // Drawn shut turning a little after the stones.
  const wring = bump(u, K.lifted - 0.1, K.open + 0.15);
  b = plus(b, {
    hips: [0.02 * drift(t, 284, 1.2), 0.02 * heave(0) + 0.025 * lock(0), 0],
    pelvis: [-0.05 * heave(0), 0.16 * wring + 0.05 * heave(0.02), 0.03 * heave(0.04)],
    spine: [-0.07 * heave(0.03) + S(70, 0.01), 0.1 * wring, -0.04 * heave(0.06)],
    chest: [-0.08 * heave(0.05) + S(71, 0.013) - 0.05 * lock(0.03), 0.08 * wring, 0],
    neck: [0.05 * heave(0.08), -0.12 * wring, 0],
    head: [0.1 * heave(0.1) + S(72, 0.016) + 0.07 * lock(0.08), -0.14 * wring, S(73, 0.01)],
    clavL: [0.1 * heave(0.05) + S(74, 0.018), 0],
    clavR: [0.12 * heave(0.02) + S(75, 0.018), 0],
    armL: [S(76, 0.008), 0.05 * heave(0.06) + S(77, 0.009), 0.03 * lock(0.05) + S(78, 0.007)],
    armR: [S(79, 0.008), 0.06 * heave(0.03) + S(80, 0.009), 0.03 * lock(0.02) + S(81, 0.007)],
    legL: [0, 0, 0.05 * hang * lock(0.09, 1.9), 0, 0, 0, 0.1 * hang * lock(0.12, 2.1)],
    legR: [0, 0, 0.06 * hang * lock(0.13, 1.7), 0, 0, 0, 0.12 * hang * lock(0.16, 1.9)],
  });
  b = mixed(b, poised(t, 0.8), eased(u, [K.open, K.poised]) ** 2);
  // Out of an execution he was thrown down first: they lift him off the floor.
  if (felled) {
    // His hands come off the floor wide of his trunk, which is still folded.
    const wide = 0.16 * bump(t, 0.42, 1.05);
    b = plus(b, { armL: [-wide, 0, -0.7 * wide], armR: [1.6 * wide, 0, -3.4 * wide] });
  }
  return alive(felled ? cast(b, t, blade, fist) : b, t, 1.3);
};
