// Beaten down in the air (docs/BOSS.md "STORM"): he falls to the floor first, then lands on his knee.
import { mixed, plus } from './body';
import type { Body } from './body';
import { bump, drift, eased } from './life';
import { alive } from './moment';
import type { Moment } from './moment';
import { blown } from './shell';
import { DROP } from './timings';
import { DROPPED, SLUMPED } from './stances';

/** Falling for `t` seconds: his strength gone, then folded over the foot that looks for the floor, the arms flung up behind. */
const limp = (t: number): Body => {
  const w = (late: number, over = 4) => eased(t, DROP.fold, late, over);
  const b = mixed(SLUMPED, DROPPED, w(0), {
    legL: w(0.05, 5),
    legR: w(0.02),
    armL: w(0.07, 6),
    armR: w(0.1, 6),
    neck: w(0.06),
    head: w(0.1, 6),
  });
  const swim = 0.12 * drift(t, 201, 2.6);
  return alive(
    plus(b, {
      pelvis: [0, 0.1 * drift(t, 202, 1.7), 0.12 * drift(t, 203, 1.9)],
      legL: [0, 0.03 * drift(t, 204, 2.2), 0.4 * swim],
      legR: [0, 0.03 * drift(t, 205, 2.7), -0.4 * swim],
      armL: [0, 0.09 * bump(t, 0.1, 0.7), 0.6 * swim],
      armR: [0, 0.07 * bump(t, 0.16, 0.8), -0.5 * swim],
    }),
    t,
    1.5,
  );
};

/** The scene `down` once he is on the floor; until then he falls. */
export const dropped =
  (down: (m: Moment) => Body) =>
  (m: Moment): Body => {
    if (!m.fell) {
      return down(m);
    }
    const { t, fell } = m;
    // Out of his shell the last burst throws him open first (shell.ts).
    const falling = m.shelled ? blown : limp;
    if (t <= fell) {
      return falling(t);
    }
    // Landed at a fall's speed: the legs give at once, from the pose he fell in.
    const on = t - fell + DROP.lands;
    const b = down({ ...m, t: on, stand: on < DROP.done ? falling(fell) : m.stand });
    // From his shell he falls too short a way to meet the floor as hard: no part of him snaps to it.
    return m.shelled ? mixed(blown(t), b, eased(t - fell, DROP.meets)) : b;
  };
