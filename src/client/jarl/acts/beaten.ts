// The Jarl beaten down and up again (docs/JARL.md, docs/BOSS.md): his posture broken, on one knee;
// his bar empty, on both, stunned; executed; up in his rage, his axe broken over his thigh, his mask
// torn off; dead.
import { KNEEL, RISE } from '../../../shared/boss/acts';
import { EXEC } from '../../../shared/constants/health';
import { TICK_HZ } from '../../../shared/constants/core';
import { mixed, plus } from '../../dictator/acts/body';
import { reeling } from '../../dictator/acts/broken';
import { bump, drift, eased, falling, knock } from '../../dictator/acts/life';
import { ARMS } from '../state';
import type { Stance } from './body';
import { RAGING } from './data';
import {
  CLUTCHING,
  FELLED,
  GATHERED,
  HEAVED,
  KNELT,
  PROPPED,
  PROPPED_CLAWS,
  RIPPED,
  SNAPPED,
  SUNK,
  SUNK_BARE,
  SUNK_CLAWS,
  TORN,
} from './beaten-stances';
import { RISING, ROUND } from './data';
import { HOWLING } from './rage-stances';
import { underJaws } from './bitten';
import { BLOWS } from '../../boss/beats';
import { loaded } from '../../boss/bite/bite';
import { into } from '../../boss/clock';
import { ahead, course, strained, unknelt, winded } from './moment';
import type { Scene } from './moment';

const byArms = (arms: number, axe: Stance, bare: Stance, claws: Stance): Stance =>
  arms === ARMS.AXE ? axe : arms === ARMS.CLAWS ? claws : bare;

/** On one knee: the axe's butt struck on the floor and his weight on it; up again at the end. */
export const kneel: Scene = m => {
  const { t, T, stand, arms } = m;
  const low = byArms(arms, KNELT, PROPPED, PROPPED_CLAWS);
  const [a, z] = [0.06, 0.44];
  const down = falling(t, [a, z], 1.7);
  const b = mixed(stand, low, down, {
    // His right foot drawn back under him, then the knee goes down.
    legR: eased(t, [0, 0.3]),
    pelvis: eased(t, [0.24, 0.8], 0, 4),
    spine: eased(t, [0.06, 0.5], 0, 5),
    chest: eased(t, [0.1, 0.62], 0, 6),
    neck: eased(t, [0.2, 0.72], 0, 7),
    head: eased(t, [0.26, 0.84], 0, 8),
    armR: eased(t, [0, 0.36], 0, 3),
    axe: eased(t, [0.02, 0.4]),
    grip: eased(t, [0, 0.16]),
    armL: eased(t, [0.24, 0.86], 0, 6),
    legL: eased(t, [0.05, 0.36]),
  });
  b.legR = b.legR.slice();
  b.legR[7] = down ** 3;
  b.legL = b.legL.slice();
  b.legL[1] += 0.09 * bump(t, 0.05, 0.36);
  const hit = knock(t, z, 0.6);
  // Up over the last of it: the hips first, his hand off the floor late.
  const got = into(m, KNEEL / TICK_HZ) - KNEEL / TICK_HZ;
  const try1 = bump(t, 1.25, 1.95);
  let o = plus(winded(b, T, 1 * eased(t, [0.3, 0.7])), {
    hips: [0.02 * drift(T, 140, 0.6), 0.05 * try1, 0],
    pelvis: [0.1 * hit - 0.12 * try1, 0.1 * drift(T, 147, 0.7), 0.1 * drift(T, 141, 0.5)],
    spine: [0.14 * hit - 0.05 * try1, 0.05 * drift(T, 142, 0.5), 0],
    chest: [
      0.16 * knock(t, z + 0.03, 0.6) - 0.08 * bump(t, 0, 0.36),
      0.13 * drift(T, 149, 0.9),
      0.08 * drift(T, 150, 1.1),
    ],
    neck: [0.18 * knock(t, z + 0.07, 0.6), 0, 0],
    head: [
      0.24 * knock(t, z + 0.1, 0.7) - 0.3 * bump(t, 0, 0.4) - 0.28 * try1,
      0.12 * drift(T, 143, 0.6),
      0.07 * drift(T, 144, 0.5),
    ],
    armL: [0.04 * drift(T, 148, 0.8), 0.04 * hit, 0.05 * drift(T, 145, 0.7)],
  });
  const up = eased(got, [-0.5, -0.04]);
  if (up > 0) {
    o = mixed(o, stand, up, {
      hips: eased(got, [-0.52, -0.1]),
      pelvis: eased(got, [-0.3, 0]),
      spine: eased(got, [-0.5, -0.06]),
      chest: eased(got, [-0.44, 0]),
      armR: eased(got, [-0.52, -0.12]),
      legR: eased(got, [-0.42, -0.04]),
      head: eased(got, [-0.4, 0]),
      neck: eased(got, [-0.42, 0]),
      armL: eased(got, [-0.36, 0]),
      axe: eased(got, [-0.4, 0]),
      grip: eased(got, [-0.2, 0]),
    });
    o.legR = o.legR.slice();
    o.legR[7] = b.legR[7] * (1 - eased(got, [-0.5, -0.4]));
    o.legR[1] += 0.1 * bump(got, -0.42, -0.04);
    if (arms === ARMS.AXE) {
      o = ahead(o, ROUND.kneel, bump(got, -0.44, 0));
    }
  }
  return strained(o, T, 0.5 * try1 + 0.6 * bump(got, -0.6, -0.1));
};

const sunk = (arms: number) => byArms(arms, SUNK, SUNK_BARE, SUNK_CLAWS);

/** His tries to get up while he is stunned: seconds he starts, has his foot down, lets go at, and how far he gets. */
const TRIES = [
  [1.9, 2.5, 2.86, 0.92],
  [4.7, 5.4, 5.62, 0.7],
];
/** Where that right foot goes, and its knee. */
const STEPPED = [0.4, 0.082, -0.3, 0.7, 0.7, -1.2, 0, 0, -0.4, 0];

/** On both knees, stunned, his arms dead; now and then he tries to get up, and a xeno may bite him there. */
export const broken: Scene = m => {
  const { t, T, stand, arms, bite } = m;
  const [a, z] = [0.1, 0.5];
  const down = falling(t, [a, z], 1.8);
  // One knee, then the other: his weight goes down in two falls.
  const sinks = 0.6 * down + 0.4 * falling(t, [z - 0.02, z + 0.34], 1.7);
  const w = (late: number, over = 6) => eased(t, [0.08, 0.62], late, over);
  const b = mixed(stand, sunk(arms), sinks, {
    pelvis: w(-0.12, 0),
    spine: w(-0.08),
    chest: w(-0.02, 7),
    neck: w(0.05, 8),
    head: w(0.1, 9),
    clavL: w(0),
    clavR: w(0.05),
    legL: eased(t, [a - 0.06, z - 0.12]),
    legR: eased(t, [z - 0.04, z + 0.34]),
    armL: eased(t, [0.14, 0.74], 0, 6),
    armR: eased(t, [0.1, 0.62], 0, 4),
    axe: eased(t, [0.05, 0.55]),
    grip: eased(t, [0, 0.14]),
  });
  b.legL = b.legL.slice();
  b.legL[7] = falling(t, [a - 0.02, z - 0.02], 6);
  b.legR = b.legR.slice();
  b.legR[7] = falling(t, [z + 0.02, z + 0.32], 6);
  b.legR[6] = stand.legR[6] + (sunk(arms).legR[6] - stand.legR[6]) * eased(t, [z - 0.12, z + 0.2]);
  // Twice he gets a foot under him, and falls back on that knee.
  let foot = 0;
  for (const [from, up, falls, k] of TRIES) {
    foot += k * eased(t, [from, up]) * (1 - falling(t, [falls, falls + 0.3], 1.7));
  }
  // Not with it on him.
  foot *= 1 - loaded(bite);
  if (foot > 0) {
    b.legR = unknelt(b.legR, STEPPED, foot);
    b.hips = b.hips.map((v, i) => v + ([0.02, 0.7, 0.13][i] - v) * 0.8 * foot);
  }
  const hit = knock(t, z, 0.4, 2) + 0.8 * knock(t, z + 0.34, 0.7, 2);
  const falls = TRIES.reduce((n, [, , at]) => n + knock(t, at + 0.28, 0.6, 2.2), 0);
  const o = reeling(
    plus(b, {
      pelvis: [0.06 * falls, 0.05 * foot, 0],
      spine: [0.12 * hit - 0.14 * bump(t, 0, 0.36) + 0.12 * falls - 0.08 * foot, 0.06 * foot, 0],
      chest: [
        0.14 * knock(t, z + 0.38, 0.7, 2) - 0.16 * bump(t, 0.02, 0.4) + 0.1 * falls - 0.1 * foot,
        0,
        0,
      ],
      neck: [0.1 * knock(t, z + 0.06, 0.4, 2) + 0.16 * knock(t, z + 0.43, 0.7, 2), 0, 0],
      head: [
        0.12 * knock(t, z + 0.1, 0.4, 2) +
          0.22 * knock(t, z + 0.47, 0.8, 2) -
          0.32 * bump(t, 0.02, 0.38) +
          0.16 * falls -
          0.3 * foot,
        0,
        0,
      ],
      clavL: [0.1 * hit, 0],
      clavR: [0.08 * hit, 0],
    }),
    T,
    0.8 * eased(t, [0.3, 1.2]) * (1 - 0.5 * loaded(bite)),
    0.8,
  );
  return underJaws(o, m);
};

/** The execution: struck where he kneels, folded over it, his head brought up for the last blow. */
export const executed: Scene = ({ e, T, arms, fist }) => {
  const t = e / TICK_HZ;
  // His killer's blows (glory/boss/), on the same beats.
  const [home, held] = [BLOWS.HOME, BLOWS.OUT[0]].map(k => k / TICK_HZ);
  const end = EXEC.TICKS / TICK_HZ;
  const see = eased(t, [0.04, home - 0.05], 0, 3);
  // Over a fist less than over a blade: his masked head stays clear of his killer's.
  const fold = fist ? 0.62 : 1;
  const F = (late: number) => {
    const u = t - home - late;
    return u <= 0 ? 0 : fold * Math.min(1, u / 0.07) * (1 - eased(t, [held, held + 0.36], late));
  };
  const after = eased(t, [held, held + 0.22]);
  const lift = eased(
    t,
    fist ? [BLOWS.GRAB[0] / TICK_HZ, BLOWS.GRAB[1] / TICK_HZ + 0.05] : [end - 0.52, end - 0.12],
    0,
    3,
  );
  // The blade is run into him: it throws him back more than round.
  const way = fist ? 0 : 0.35;
  // The fists' hand hauls him down to it; under the blade he looks up by himself.
  const [hauled, looks] = fist ? [lift, 0] : [0, lift];
  const whip = (late: number) => way * bump(t, home + late - 0.02, home + late + 0.32);
  const b = plus(sunk(arms), {
    hips: [0.02 * F(0), 0, 0.05 * F(0)],
    pelvis: [-0.04 * see + 0.16 * F(0) + 0.06 * hauled, -0.06 * way * F(0), -0.04 * way * F(0)],
    spine: [
      -0.1 * see + 0.22 * F(0.02) - 0.1 * whip(0) - 0.12 * looks + 0.05 * hauled,
      -0.14 * way * F(0.02),
      0,
    ],
    chest: [
      -0.12 * see + 0.26 * F(0.04) - 0.14 * whip(0.02) - 0.16 * looks + 0.06 * hauled,
      -0.24 * way * F(0.03),
      -0.1 * whip(0.03),
    ],
    neck: [-0.34 * see + 0.24 * after - 0.4 * lift, -0.24 * whip(0.05), 0],
    head: [
      -0.42 * see - 0.2 * bump(t, home, home + 0.18) + 0.36 * after - 0.56 * lift,
      -0.36 * whip(0.07),
      -0.1 * whip(0.07),
    ],
    clavL: [0.2 * F(0.02), 0.2 * F(0.03)],
    clavR: [0.24 * F(0), 0.12 * F(0)],
  });
  // His left hand to the wound, his right one flung and let fall.
  const ll = eased(t, [home + 0.06, home + 0.26], 0, 5);
  const wound = { ...b, armL: [-0.02, 0.98, -0.34, 0, -1, -0.1, 0.5, 0.5, 0, 0, 0, 1, 0] };
  const o = mixed(b, wound, 0, { armL: 0.92 * ll });
  const jerk = bump(t, home, home + 0.4);
  return strained(
    reeling(
      plus(o, { armR: [0.06 * jerk, 0.05 * jerk, 0.04 * jerk] }),
      T,
      0.42 * (1 - 0.7 * F(0)) * (1 - 0.6 * lift),
      1 - ll,
    ),
    T,
    0.7 * F(0.05) + 0.5 * lift,
  );
};

/** Up in his rage: gathered over his axe, up with it, broken over his thigh, the halves torn apart, the mask off, and his arms thrown wide as the wave leaves him. */
export const rise: Scene = m => {
  const own = into(m, RISE / TICK_HZ);
  const R = RISING;
  // Thrown down by the last blow first: the rest is quicker.
  const u = m.felled ? Math.max(0, (own - R.floored) / (R.wide - R.floored)) * R.wide : own;
  const at = own > R.wide ? own : u;
  const legs = (s: Stance, l: Partial<Stance>): Stance => ({ ...s, ...l });
  const on = { legL: KNELT.legL, legR: KNELT.legR };
  const low = legs(GATHERED, on);
  // Back of his killer's face, who has his own eyes again by then (glory/boss/).
  low.hips = m.felled ? [0.02, 0.7, 0.3] : [0.02, 0.72, 0.12];
  if (m.felled) {
    low.pelvis = [0.02, 0, 0];
    low.spine = [0.06, 0, 0];
    low.chest = [0.1, 0, 0];
    // The axe stays low at his right, a fist on his thigh, till both go up: its head over his killer, not through him.
    low.armR = [0.56, 0.52, -0.1, 0, 0.979, -0.017, 1.634, 0, 0, 0, 0.639, -0.04, -0.793];
    low.armL = [-0.36, 0.72, -0.22, 0, -1, 0.1, 0.5, 0, 0.3, -0.5, 0.691, 0.219, -0.512];
    low.axe = [1, 1, -0.22, -0.1, 0.1, 0.3, -0.5, 0.5];
  }
  const up = m.felled ? { ...HEAVED, hips: [-0.06, 1.267, 0.3] } : HEAVED;
  let b = course(
    [
      [0, m.felled ? FELLED : SUNK],
      [R.gathered, low],
      [R.heaved, up],
      [R.heaved + 0.06, up],
      [R.snapped, SNAPPED],
      [R.torn, TORN],
      [R.clutched, CLUTCHING],
      [R.ripped, RIPPED],
      [R.wide + 0.08, HOWLING],
      [1.76, HOWLING],
      [2, RAGING],
    ],
    at,
    0.03,
  );
  // One knee off the floor, then the other.
  if (at < R.gathered) {
    b.legL = unknelt(SUNK.legL, low.legL, at / R.gathered);
  }
  b.legR = b.legR.slice();
  b.legR[7] = 1 - eased(at, [R.gathered, R.gathered + 0.12]);
  if (own < R.wide) {
    // His fists still where the haft was as it breaks, not on it: its two halves are in them.
    const both = 1 - eased(at, [R.snapped, R.torn]);
    b.grip = [both * eased(at, m.felled ? [0.46, 0.7] : [0.08, R.gathered - 0.04]), 0.66, 0];
  } else {
    b.grip = [0, 0.66, 0];
  }
  b.axe = b.axe.slice();
  b.axe[0] = 1 - eased(at, [R.torn, R.torn + 0.16]);
  // Its head comes round ahead of him, off the floor and across.
  const round = m.felled ? 0 : bump(at, 0, R.gathered);
  b.axe[3] += 0.1 * round;
  b.axe[2] += 1.5 * round;
  b.hips = b.hips.slice();
  b.hips[1] += 0.12 * bump(at, 0, R.gathered);
  b.pelvis = [b.pelvis[0] - 0.28 * bump(at, 0, R.gathered), ...b.pelvis.slice(1)];
  b.armR = b.armR.slice();
  b.armR[1] += 0.18 * round;
  b.axe[7] = 1 - eased(at, [0.05, R.gathered]);
  // Up past his face, then down past his dreadlocks.
  const past =
    ROUND.heaved[0] * bump(at, R.gathered + 0.02, R.heaved + 0.04) +
    ROUND.heaved[1] * bump(at, R.heaved, R.snapped);
  b.armR[2] -= past;
  b.armL = b.armL.slice();
  b.armL[2] -= past;
  if (m.felled && own < R.floored) {
    const v = own / R.floored;
    const thrown = falling(own, [0, 0.17], 1.4);
    const f = mixed(SUNK, FELLED, thrown, { head: eased(own, [0.03, 0.17], 0, 6) });
    b = mixed(f, b, eased(v, [0.8, 1]));
    b = plus(b, {
      chest: [0.12 * knock(own, 0.13, 0.3), 0, 0],
      hips: [0, 0.02 * knock(own, 0.14, 0.3), 0],
      // He heaves at the haft too soon, and it drops back.
      armR: [0.05, 0.55, 0.05, 0, 0, -1.6, 0, 0, 0, 0, 0, 0, 0].map(v => v * bump(own, 0.12, 0.4)),
      // His left foot, flung up behind him by the blow, scrapes back under him.
      legL: [
        0,
        0,
        0,
        0,
        0,
        0,
        0.4 * bump(own, 0.02, 0.22) - 0.55 * bump(own, 0.16, 0.44),
        0,
        0.3 * bump(own, 0.1, 0.42),
        0,
      ],
    });
  }
  const crack = knock(at, R.snapped, 0.3, 3.4);
  const wide = eased(at, [R.wide - 0.05, R.wide + 0.1]) * (1 - eased(at, [1.7, 1.95]));
  const fury = 0.5 * eased(at, [0.1, 0.5]) + 1.1 * wide;
  return plus(strained(b, m.T, fury), {
    hips: [0, -0.03 * crack, 0],
    spine: [0.06 * crack, 0, 0],
    chest: [0.08 * crack - 0.1 * bump(at, R.wide - 0.05, R.wide + 0.3), 0, 0],
    neck: [-0.08 * bump(at, R.wide, R.wide + 0.32), 0, 0],
    head: [
      0.1 * crack - 0.12 * bump(at, R.wide, R.wide + 0.36),
      0.1 * wide * drift(m.T, 146, 2.2),
      0,
    ],
  });
};

/** Dead on his knees: what he tips over from (deed.ts). */
export const dead: Scene = ({ t, arms }) => {
  // The leg he falls on gives under him: he lies on his side, not up on that knee.
  const gives = 0.07 * eased(t, [0.04, 0.5]);
  return plus(sunk(arms), {
    legR: [-gives, 0, 0, -gives],
    hips: [0, 0, 0.02],
    chest: [0.12 * eased(t, [0, 0.3]), 0, 0],
    head: [0.25 * eased(t, [0.02, 0.32], 0, 6), 0, 0.1 * eased(t, [0, 0.3])],
  });
};
