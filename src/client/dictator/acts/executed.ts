// The execution as its victim, before his last bar: struck twice on his knees, he survives it.
import { EXEC } from '../../../shared/constants/health';
import { EXECUTE, PUMMEL } from '../../xeno/feast/constants';
import { mixed, plus } from './body';
import type { Body } from './body';
import { reeling, spent } from './broken';
import { bump, eased, knock, shake } from './life';
import { alive } from './moment';
import type { Moment } from './moment';

/** The execution's victim, on his knees already: he looks up at his killer, takes the first blow, folds on it, is left reeling for the last. */
export const executed = ({ e, blade, fist }: Moment): Body => {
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
  // The katana's first cut goes across him, to his right: his front thrown round with it, his head
  // whipped after, then he hunches over his wound.
  const cut = fist ? 0 : 1;
  const whip = (late: number) => cut * bump(t, home + late - 0.02, home + late + 0.3);
  const round = (late: number) => cut * F(late);
  // Held by the fists' hand he is drawn up to it, not thrown back out of it.
  const drawn = fist ? lift : 0;
  const shock = (late: number) => bump(t, home + late, home + late + 0.3);
  let b = plus(spent(blade), {
    hips: [0.03 * round(0), 0, 0.05 * F(0) - 0.03 * jerk],
    pelvis: [-0.05 * see + 0.3 * fold * F(0) + 0.1 * drawn, -0.08 * round(0), -0.05 * round(0)],
    spine: [
      -0.1 * see + 0.55 * fold * F(0.02) + 0.12 * jerk - 0.08 * lift - 0.2 * whip(0) + 0.24 * drawn,
      -0.2 * round(0.01),
      0.03 * after - 0.14 * whip(0.01),
    ],
    chest: [
      -0.12 * see +
        0.6 * fold * F(0.03) +
        0.14 * jerk -
        0.12 * lift -
        0.24 * whip(0.02) +
        0.2 * drawn,
      0.08 * F(0) - 0.34 * round(0.02) - 0.16 * whip(0.02),
      0.05 * after - 0.16 * whip(0.03),
    ],
    neck: [
      -0.4 * see - 0.12 * F(0.02) + 0.3 * after - 0.48 * lift,
      -0.35 * whip(0.04) + 0.2 * round(0.12),
      -0.05 * see - 0.12 * whip(0.04),
    ],
    head: [
      -0.46 * see - 0.3 * bump(t, home, home + 0.16) + 0.42 * after + 0.15 * F(0.08) - 0.66 * lift,
      0.12 * after * (1 - lift) - 0.45 * whip(0.06) + 0.25 * round(0.16),
      -0.08 * see - 0.15 * whip(0.06),
    ],
    clavL: [0.25 * F(0.02), 0.25 * F(0.02)],
    clavR: [0.3 * F(0), 0.3 * F(0) - 0.3 * round(0)],
    // His feet jerk up behind him at the blow.
    legL: [0, 0.07 * shock(0.03), 0, 0, 0, 0, 0.35 * shock(0.05), 0, 0, 0.4 * shock(0.1)],
    legR: [
      0,
      0.07 * shock(0),
      0,
      0.02 * shock(0),
      0,
      0,
      0.5 * shock(0.03),
      0,
      0,
      0.4 * shock(0.07),
    ],
  });
  // His hands shut on what hit him: both on the fist in his belly; on the cut the left alone, the
  // right flung out by it. After it the right falls, the left stays on the wound.
  const grab = (late: number) => eased(t, [home + 0.05 + late, home + 0.2 + late], 0, 5);
  const clutch = (sd: number, x: number, y: number, z: number) => [
    ...[x, y, z, 0],
    ...[sd, -0.35, 0.5],
    ...[-sd * 0.8, 0.12, -0.45],
    ...[sd * 0.4, 0.1, -0.9],
  ];
  const lr = fist ? grab(0) * (1 - eased(t, [held + 0.02, held + 0.36], 0, 4)) : 0;
  const ll = grab(0.035);
  const [hy, hz] = fist ? [0.71, -0.28] : [0.8, -0.24];
  const wound = { ...b, armL: clutch(-1, fist ? -0.07 : 0, fist ? 0.7 : 0.76, -0.2) };
  const hold = {
    ...b,
    armL: mixed(
      { ...b, armL: clutch(-1, fist ? -0.085 : 0.02, hy, hz) },
      wound,
      eased(t, [held, held + 0.22]),
    ).armL,
    armR: clutch(1, 0.09, hy + 0.03, hz - 0.02),
  };
  b = mixed(b, hold, 0, { armL: ll, armR: lr });
  const flung = bump(t, home - 0.02, home + 0.42);
  const early = bump(t, home - 0.01, home + 0.13);
  b = plus(b, {
    armL: [0.1 * cut * early, 0.06 * cut * early, -0.12 * early],
    armR: [
      0.2 * cut * flung,
      0.03 * early + 0.14 * cut * flung,
      (cut ? 0.08 : -0.2) * (cut ? flung : early),
    ],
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
