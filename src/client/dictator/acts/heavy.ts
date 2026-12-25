// The Dictator's heavy blow (docs/BOSS.md "Escaping him"): told ahead (ACT.WINDUP), released
// (ACT.HEAVY, the blade on his mark as the host strikes, HEAVY_AT), and what it costs him (ACT.REST).
import { ACT } from '../../../shared/boss/data';
import { mixed, plus, through } from './body';
import type { Body } from './body';
import { bump, drift, eased, knock, panting, shake } from './life';
import { alive } from './moment';
import type { Moment } from './moment';
import { CARRIED, FOLLOWED, OVERHEAD, SPEARED, STRUCK, WINDED, WOUND } from './stances';
import { FALLS, RESTS_AT, WINDS } from './timings';

/** `b` with the foot `leg` lifted `up` metres on its way. */
const lifted = (b: Body, leg: 'legL' | 'legR', up: number): Body =>
  plus(b, { [leg]: [0, up, 0, 0, 0, 0, 1.2 * up] });

/** Drawn far back over his right leg at once, then wound further and held, trembling. */
export const windup = ({ t, stand }: Moment): Body => {
  const w = (late: number, over = 6) => eased(t, WINDS.draw, late, over);
  const from = { ...stand, armL: stand.armL, blade: [w(0, 0), 0.1, 0.5, -0.8, 0, 0] };
  let b = mixed(from, WOUND, w(0), {
    pelvis: w(-0.03),
    spine: w(0.03),
    chest: w(0.06, 9),
    neck: w(0),
    head: w(0.01, 4),
    armR: w(0.01, 5),
    armL: w(0.02, 0),
    clavR: w(0.02),
    blade: w(0.03, 7),
    legR: w(0, 0),
    legL: w(0.05, 0),
  });
  b = lifted(lifted(b, 'legR', 0.07 * bump(t, 0, 0.2)), 'legL', 0.05 * bump(t, 0.05, 0.25));
  const more = eased(t, WINDS.more);
  const held = eased(t, [0.18, 0.4]);
  const S = (k: number, by: number) => by * held * (0.6 + 0.7 * more) * shake(t, k);
  return alive(
    plus(b, {
      hips: [0.02 * more + 0.01 * drift(t, 250, 1.6) * held, -0.045 * more, 0.05 * more],
      pelvis: [0.05 * more, -0.08 * more, 0.02 * drift(t, 251, 1.4)],
      spine: [S(31, 0.008), -0.07 * eased(t, WINDS.more, 0.05), 0],
      chest: [-0.05 * more + S(32, 0.01), -0.06 * eased(t, WINDS.more, 0.09), S(33, 0.008)],
      neck: [0.04 * more, 0.08 * more + 0.03 * drift(t, 252, 1.8), 0],
      head: [0.03 * more + S(34, 0.01), 0.1 * more, 0.04 * more],
      clavL: [S(35, 0.015), 0.04 * more],
      clavR: [0.06 * more + S(36, 0.015), -0.05 * more],
      legR: [0, 0, 0, 0, 0.03 * drift(t, 253, 1.5), 0],
      armR: [0.02 * more + S(37, 0.006), 0.04 * more + S(38, 0.007), 0.05 * more + S(39, 0.006)],
      blade: [
        0,
        0.12 * drift(t, 254, 2.1) * held + S(40, 0.02),
        -0.14 * more,
        0.16 * more + S(41, 0.02),
      ],
    }),
    t,
  );
};

/** The whole body's blow: hips, chest, then the arms; the foot behind comes through ahead of him. */
export const heavy = ({ t }: Moment): Body => {
  const wound = plus(WOUND, {
    hips: [0.02, -0.045, 0.05],
    pelvis: [0.05, -0.08, 0],
    spine: [0, -0.07, 0],
    chest: [-0.05, -0.06, 0],
    neck: [0.04, 0.08, 0],
    head: [0.03, 0.1, 0.04],
    clavL: [0, 0.04],
    clavR: [0.06, -0.05],
    armR: [0.02, 0.04, 0.05],
    blade: [0, 0, -0.14, 0.16],
  });
  const b = through(
    [wound, OVERHEAD, STRUCK, CARRIED, FOLLOWED].map((s, i) => [FALLS[i], s]),
    t,
    {
      hips: -0.02,
      pelvis: -0.035,
      spine: -0.01,
      chest: 0.02,
      neck: 0.015,
      head: 0.03,
      blade: 0.012,
      legL: 0.02,
    },
  );
  return alive(
    plus(b, { head: [0.1 * bump(t, 0.08, 0.3), 0, 0], legR: [0, 0.05 * bump(t, 0.02, 0.18)] }),
    t,
  );
};

/** Out of breath, his guard gone; after the heavy blow he staggers back over his feet first. */
export const rest = ({ t, left, stand, blade, after }: Moment): Body => {
  const R = RESTS_AT;
  const go = Number.isFinite(left) ? 1 - Math.max(0, left) / R.up : 0;
  const up = eased(go, [0, 1]);
  const low = {
    ...WINDED,
    // The feet are the gait's: he may walk.
    legL: stand.legL,
    legR: stand.legR,
    hips: [stand.hips[0] + WINDED.hips[0], stand.hips[1] - 0.09, stand.hips[2] + WINDED.hips[2]],
    drag: blade ? WINDED.drag : [0, 0.5],
  };
  const spent = after === ACT.HEAVY;
  const w = (late: number, over = 4) => eased(t, R.settle, late, over);
  let b: Body;
  if (spent) {
    b = mixed(FOLLOWED, low, w(0), {
      pelvis: w(0, 5),
      spine: w(0.14, 7),
      chest: w(0.3, 9),
      neck: w(0.1),
      head: w(0.24, 8),
      armL: w(0.04, 7),
      armR: w(0, 0),
      legR: eased(t, R.steps[0]),
      legL: eased(t, R.steps[1]),
      blade: w(-0.04, 0),
      drag: w(0.14, 0),
    });
    b = lifted(b, 'legL', 0.1 * bump(t, R.steps[1][0], R.steps[1][1]));
    b = lifted(b, 'legR', 0.09 * bump(t, R.steps[0][0], R.steps[0][1]));
  } else {
    // Out of his charge he is still bent into the run.
    const ran = { ...SPEARED, hips: low.hips, legL: stand.legL, legR: stand.legR };
    b = mixed(after === ACT.CHARGE ? ran : stand, low, w(-0.12), {
      head: w(0, 7),
      armL: w(-0.05, 6),
    });
  }
  b = mixed(b, stand, up, { drag: eased(go, [0, 0.7]) });
  const calm = 1 - up;
  const [rate, lift] = R.breath;
  const pant = (late: number) => panting(t - late, rate) * lift * calm * eased(t, [0.1, 0.6]);
  // Nearly over to his left with the blade's weight, caught, and once more the other way.
  const tip = (late: number) =>
    spent ? bump(t - late, R.tip[0], R.tip[1]) - 0.6 * bump(t - late, 0.5, 1.15) : 0;
  const reel = (c: number, rate2 = 0.9) => drift(t, c, rate2) * calm;
  return alive(
    plus(b, {
      hips: [-0.05 * tip(0) + 0.02 * reel(260), 0.12 * pant(0), 0.02 * reel(261)],
      pelvis: [0.03 * tip(0.05), 0.1 * reel(262, 0.7), 0.1 * tip(0) + 0.03 * reel(263)],
      spine: [-0.6 * pant(0), 0.07 * reel(264, 1.1), 0.1 * tip(0.06) + 0.03 * reel(265)],
      chest: [-pant(0.04) + 0.08 * tip(0.1), 0.12 * reel(266, 1.2), 0.07 * tip(0.1)],
      neck: [0.4 * pant(0.1), 0.09 * reel(267), -0.08 * tip(0.14)],
      head: [0.6 * pant(0.14) + 0.12 * knock(t, 0.3, 0.7), 0.16 * reel(268, 0.7), -0.1 * tip(0.2)],
      clavL: [pant(0.07), 0.3 * pant(0)],
      clavR: [0.8 * pant(0.03), 0],
      armL: [
        ...[
          -0.22 * bump(t, 0.12, 0.7) * +spent,
          0.12 * bump(t, 0.16, 0.74) * +spent,
          0.03 * reel(269),
        ],
        ...[0, 0, 0, 0, 0.1 * reel(270), 0.1 * reel(271), 0.12 * reel(272)],
      ],
      armR: [0.02 * reel(273), 0.3 * pant(0.06), 0.03 * reel(274)],
      blade: [0, 0, 0, 0, 0, 0.25 * reel(276, 1.2) + 3 * pant(0.1)],
      drag: [0, 0.55 * reel(275, 1.6) + 0.5 * bump(t, 0.45, 1.3)],
    }),
    t,
    1.3,
  );
};
