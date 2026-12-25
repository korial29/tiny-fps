// The Dictator's charge (docs/BOSS.md "Escaping him"): told low behind his point (ACT.AIM), then run
// bent forward behind it (ACT.CHARGE), on the gait's own feet.
import { mixed, plus } from './body';
import type { Body } from './body';
import { bump, drift, eased, shake } from './life';
import { alive } from './moment';
import type { Moment } from './moment';
import { LEVELLED, SPEARED } from './stances';
import { AIMS, CHARGES } from './timings';

/** Down over wide legs at once, the blade drawn back level at his mark, then sinking into his spring. */
export const aim = ({ t, stand }: Moment): Body => {
  const w = (late: number, over = 6) => eased(t, AIMS.draw, late, over);
  const from = { ...stand, blade: [w(0, 0), 0.1, 0.2, -1, 0, 0] };
  let b = mixed(from, LEVELLED, w(0), {
    hips: w(0, 5),
    pelvis: w(0),
    spine: w(0.02),
    chest: w(0.03, 7),
    neck: w(0.01),
    head: w(0.02, 5),
    armR: w(0.02),
    armL: w(0.05, 7),
    clavL: w(0.04),
    legL: w(0, 0),
    legR: w(0.05, 0),
  });
  b = plus(b, {
    legL: [0, 0.06 * bump(t, 0, 0.22), 0],
    legR: [0, 0.06 * bump(t, 0.05, 0.27), 0],
  });
  const more = eased(t, AIMS.more);
  const held = eased(t, [0.2, 0.4]);
  const S = (k: number, by: number) => by * held * (0.5 + 0.7 * more) * shake(t, k);
  return alive(
    plus(b, {
      hips: [0.012 * drift(t, 280, 1.5) * held, -0.04 * more, 0.06 * more],
      pelvis: [0.08 * more, -0.05 * more, 0.02 * drift(t, 281, 1.3)],
      spine: [0.03 * more + S(51, 0.007), -0.05 * eased(t, AIMS.more, 0.06), 0],
      chest: [S(52, 0.009), -0.05 * eased(t, AIMS.more, 0.1), 0.02 * drift(t, 282, 1.7)],
      neck: [-0.06 * more, 0.06 * more, 0],
      head: [-0.05 * more + S(53, 0.009), 0.07 * more + 0.03 * drift(t, 283, 1.6), 0],
      clavL: [S(54, 0.012), 0.03 * more],
      clavR: [S(55, 0.012), -0.08 * more],
      armR: [0, 0.03 * more + 0.02 * drift(t, 284, 1.8) + S(56, 0.005), 0],
      armL: [
        0.02 * drift(t, 285, 1.4),
        0.025 * drift(t, 286, 1.7),
        -0.03 * more,
        0,
        0,
        0,
        0,
        0,
        S(57, 0.05),
      ],
      blade: [0, 0.02 * drift(t, 287, 2), 0.02 * drift(t, 288, 2.3) + S(58, 0.008)],
    }),
    t,
  );
};

/** Bent into the run behind his point; the free arm and the trunk work with the legs. */
export const charge = ({ t, stand }: Moment): Body => {
  const w = (late: number, over = 5) => eased(t, CHARGES.out, late, over);
  /** The stride: how far his right foot is ahead of the left. */
  const step = Math.max(-1, Math.min(1, (stand.legL[2] - stand.legR[2]) / 0.8));
  const run = {
    ...SPEARED,
    legL: stand.legL,
    legR: stand.legR,
    // Out of his crouch he comes up over the first strides, not at once.
    hips: [
      stand.hips[0],
      stand.hips[1] - 0.06 - CHARGES.low * (1 - eased(t, CHARGES.rise)),
      stand.hips[2] - 0.02,
    ],
  };
  const from = { ...LEVELLED, legL: stand.legL, legR: stand.legR, hips: run.hips };
  const b = mixed(from, run, w(0), {
    armR: w(0.03, 8),
    armL: w(0.02),
    head: w(0.05),
    chest: w(0.02),
    blade: w(0),
  });
  return alive(
    plus(b, {
      pelvis: [0.02 * drift(t, 290, 2), 0.12 * step, 0.03 * step],
      spine: [0.03 * drift(t, 291, 2.4), -0.1 * step, -0.02 * step],
      chest: [0.03 * drift(t, 292, 2.9), -0.12 * step, 0],
      neck: [0.03 * drift(t, 293, 2.2), 0.06 * step, 0],
      head: [0.04 * drift(t, 294, 2.6), 0.05 * step, 0.03 * drift(t, 295, 1.9)],
      clavL: [0.03 * step, 0.1 * step],
      armL: [0.02 * step, 0.05 * Math.abs(step), -0.22 * step, 0, 0, 0, 0, 0, 0, -0.2 * step],
      armR: [0.03 * step, 0.03 * drift(t, 296, 2.7), 0.05 * step],
      blade: [0, 0.04 * step + 0.02 * drift(t, 297, 2.3), 0.035 * drift(t, 298, 2.9)],
    }),
    t,
    1.5,
  );
};
