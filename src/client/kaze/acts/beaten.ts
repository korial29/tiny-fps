// Kazehime brought down (docs/KAZEHIME.md): her fall and what she does on the floor, her knee, her daze, her
// execution, the change into the eye of the cyclone, her death.
import { grips, loaded, taking } from '../../boss/bite/bite';
import type { Bite } from '../../boss/bite/bite';
import { TAKES } from '../data/bite';
import { FALLEN } from '../../../shared/boss/kaze/data';
import { KNEEL_KAZE } from '../../../shared/boss/kaze/data';
import { RISE } from '../../../shared/boss/acts';
import { TICK_HZ } from '../../../shared/constants/core';
import { BLOWS as BEATS } from '../../boss/beats';
import { bump, drift, eased, shake, swaying } from '../../dictator/acts/life';
import { into } from '../../boss/clock';
import { mixed, over, plus, through } from '../../boss/channels';
import { ease } from '../../shape/ease';
import { HOLDS as H } from './data';
import type { Moment, Posture, Scene } from './moment';
import { NONE, left, right } from './stance';
import type { Bits, Stance } from './stance';

const S = (ticks: number) => ticks / TICK_HZ;
const is = (...b: Bits[]): Stance => over(NONE, ...b);

/** Out of the air: she goes down backwards, her arms left behind over her, her throat to the sky. */
const DROPPING = is(right(H.HIGH), left(H.WIDE), {
  ...{
    py: 0.05,
    pp: 17,
    pr: -7,
    cp: 15,
    ct: 9,
    cr: 8,
    np: 8,
    hp: 14,
    ht: -12,
    hr: 9,
    rex: 58,
    or: 0.7,
    ol: 0.9,
  },
});
/** On the floor: folded on her legs, bowed over her hands, her robes round her (pose.ts fallen()). */
const LYING = is(right(H.BOWED), left(H.BOWED), {
  ...{ py: -1.25, pz: 0.1, pp: -13, pr: 5, cp: -19, ct: 8, np: -7, hp: -9, hr: -7 },
  ...{ rsx: 44, lsx: 38, lsz: 24, rwx: 16, rwz: -9, lwz: 14, lwx: -8, or: 0.75, ol: 0.2, laid: 1 },
});
/** Up on one hand, her face to them. */
const PROPPED = is(right(H.BOWED), left(H.BOWED), {
  ...{ py: -1.12, pz: 0.06, pp: -9, pr: 3, cp: -8, ct: -7, cr: 5, np: 3, hp: 8, ht: 11, hr: 6 },
  ...{
    rsx: 52,
    rex: -36,
    rwx: 30,
    lwx: 4,
    lsx: 24,
    lsz: 12,
    lex: -14,
    or: 0.6,
    ol: 0.25,
    laid: 0.9,
  },
});
/** Struck to the floor, and the wave of it through her. */
const met = (t: number, b: Stance): Stance =>
  plus(b, { py: -0.05, cp: -5, hp: -8, np: -4, pp: -4 }, bump(t, 0, 0.42));

/** Falling, till she meets the floor `m.down` seconds ago; then `on`. */
const down = (m: Moment, on: (t: number) => Posture): Posture =>
  m.down
    ? on(m.down)
    : {
        b: plus(DROPPING, { pr: 5 * drift(m.T, 421, 1.3), hr: 6 * drift(m.T, 422, 1.1) }),
        brisk: 1.7,
        live: 0.3,
        ring: { turns: 70, tips: 14, up: 0.2 },
      };
export const falls: Scene = m =>
  down(m, t => {
    // The seconds left are the rules': she gathers herself as they run out.
    const long = S(FALLEN);
    const at = into(m, long);
    const up = eased(at, [long - 1.1, long - 0.1]);
    // Twice she pushes herself up on her hands, the second time higher, and her arms give way.
    const tries = 0.62 * lift(at, 2.7, 0.9, 1) + 0.95 * lift(at, 5.2, 1.3, 2);
    const b = plus(mixed(met(t, LYING), PROPPED, tries), {
      ...{ rsx: 1.6 * tries * shake(m.T, 1), lsx: 1.8 * tries * shake(m.T, 2) },
      ...{
        cp: 1.3 * tries * shake(m.T, 3),
        hr: 5 * drift(m.T, 423, 0.4),
        ht: 6 * drift(m.T, 424, 0.33),
      },
      cr: 3 * drift(m.T, 425, 0.5),
    });
    const rises = plus(over(m.stand, right(H.HEEL), left(H.HEEL)), {
      ...{ py: -0.5, pp: -8, cp: -13, hp: -14, laid: 0.35 },
    });
    return {
      b: mixed(b, rises, up),
      brisk: t < 0.2 ? 2.6 : 1,
      live: 0.5,
      ring: { turns: 2 + 40 * up, tips: 12 * (1 - up), up: -0.2 * (1 - up) },
    };
  });
/** Up from `a` in `over` seconds, held, then down in a third of it. */
const lift = (t: number, a: number, long: number, held: number): number =>
  eased(t, [a, a + long]) * (1 - eased(t, [a + long + held * 0.4, a + long + held * 0.4 + 0.34]));

/** On her knees, upright, leaning on her shut fan. */
const KNEELING = is(right(H.PLANT), left(H.HEEL), {
  ...{ py: -0.86, pz: 0.05, pp: -7, pr: 4, cp: -14, ct: -9, cr: 5, np: -8, hp: -17, ht: 8, hr: -8 },
  ...{ or: 0.03, ol: 0.4, laid: 0.55 },
});
export const kneels: Scene = m =>
  down(m, t => {
    const long = S(KNEEL_KAZE);
    const at = into(m, long);
    const up = eased(at, [long - 0.75, long]);
    const b = plus(met(t, KNEELING), {
      ...{ rsx: 1.4 * shake(m.T, 4), cp: 1.1 * shake(m.T, 5), hp: 7 * lift(at, 1.5, 0.4, 0.5) },
      hr: 5 * drift(m.T, 426, 0.6),
    });
    return {
      b: mixed(b, plus(m.stand, { py: -0.35, laid: 0.2 }), up),
      brisk: t < 0.2 ? 2.6 : 1.1,
      live: 0.4,
      ring: { turns: 5 + 30 * up, tips: 9 * (1 - up) },
    };
  });

/** Sat on her heels, her arms at her sides, her head gone from one shoulder to the other. */
const DAZED = is(right(H.HEEL), left(H.HEEL), {
  ...{
    py: -1.02,
    pz: 0.08,
    pp: -5,
    cp: -17,
    np: -13,
    hp: -17,
    lsx: H.HEEL[0] + 6,
    rsz: H.HEEL[2] + 5,
  },
  ...{ or: 0.3, ol: 0.55, laid: 0.75 },
});
const dazed = (m: Moment, t: number): Stance => {
  const [side, on] = swaying(m.T);
  // Her head after her trunk, late.
  const [later, back] = swaying(Math.max(0, m.T - 0.34));
  return plus(met(t, DAZED), {
    ...{
      pr: 2.6 * side,
      pp: -2 * on,
      px: -0.03 * side,
      cr: 4 * side,
      cp: -3.4 * on,
      ct: 4 * drift(m.T, 427, 0.5),
    },
    ...{ nr: 4 * later, hr: 9 * later, hp: -5 * back, ht: 8 * drift(m.T, 428, 0.37) },
    ...{
      rsz: 5 * later,
      lsz: -5 * later,
      rsx: -4 * back,
      rex: 11 * drift(m.T, 429, 0.7),
      lsx: -5 * back,
    },
  });
};
const give = taking(TAKES);
const [WARDS, PUSHES] = [right(H.GUARD), left(H.PUSH)];
/** A xeno's teeth in her (boss/bite/), over her stunned stance `b`: her fans up at it. */
const underJaws = (b: Stance, bite: Bite): Stance => {
  if (!bite.w) {
    return b;
  }
  const g = grips(bite);
  const on = mixed(b, over(b, WARDS), g.right);
  return plus(mixed(on, over(on, PUSHES), g.left), give(bite));
};
export const stunned: Scene = m =>
  down(m, t => ({
    b: underJaws(dazed(m, t), m.bite),
    brisk: t < 0.2 ? 2.6 : 1 + loaded(m.bite),
    live: 0.3,
    ring: { turns: 3, tips: 13, up: -0.15 },
  }));

/** The first cut turns her; the last bends her back, her arms flung out. */
const CUT = plus(DAZED, {
  ct: 27,
  pr: -8,
  cr: -13,
  nt: 16,
  ht: 26,
  hr: -12,
  hp: 14,
  cp: 9,
  lsz: 34,
  lex: 20,
});
const RENT = over(
  plus(DAZED, { pp: 19, cp: 33, np: 18, hp: 24, py: 0.12, pr: 5, cr: 7 }),
  right(H.WIDE),
  left(H.LOW),
  {
    ...{ or: 1, ol: 0.8 },
  },
);
export const executed: Scene = m => {
  const [one, two] = [BEATS.HOME, BEATS.LAST].map(S);
  const t = m.e / TICK_HZ;
  return {
    b: through(
      [
        [one - 0.06, dazed(m, 9)],
        [one + 0.07, CUT],
        [one + 0.45, plus(CUT, { ct: -9, cp: -14, hp: -20, hr: 9 })],
        // Her face is hauled up to it, and held there.
        [two - 0.28, plus(DAZED, { hp: 20, np: 10, cp: 4, hr: 5 })],
        [two + 0.02, plus(DAZED, { hp: 24, np: 11, cp: 5, hr: 5 })],
        [two + 0.11, RENT],
      ],
      t,
      ease,
    ),
    brisk: Math.abs(t - one) < 0.15 || t > two + 0.02 ? 2.6 : 1.1,
    live: 0,
    ring: { turns: 3 + 60 * eased(t, [two - 0.05, two]), tips: 13, up: -0.15 },
  };
};

/** Drawn together off the floor in the wind that comes in to her. */
const GATHERED = is(right(H.WARD), left(H.COILED), {
  ...{ py: -0.55, pp: -13, cp: -24, cr: -4, ct: -9, np: -16, hp: -27, ht: -7, hr: -9, laid: 0.1 },
});
/** The burst: her mask cracks, her robes tear, her circle breaks. */
const BURST = is(right(H.HIGH), left(H.WIDE), {
  ...{
    py: 0.34,
    pp: 14,
    pr: -6,
    cp: 25,
    ct: 8,
    cr: -7,
    np: 14,
    hp: 24,
    ht: -10,
    hr: 11,
    or: 1,
    ol: 1,
  },
});
export const rises: Scene = m => {
  const long = S(RISE);
  const t = into(m, long);
  const shock = long - 0.5;
  const strain = eased(t, [0.6, shock - 0.05]) * (1 - eased(t, [shock, shock + 0.1]));
  return {
    b: plus(
      through(
        [
          [0, plus(RENT, { cp: -30, hp: -40 })],
          // Away from her killer as she folds, and not into his eyes (glory/boss/).
          [0.3, plus(GATHERED, { py: -0.1, pz: 0.5, cp: 8, laid: -0.1 })],
          [0.55, plus(GATHERED, { py: -0.32, pz: 0.75, laid: 0.4 })],
          [shock - 0.12, plus(GATHERED, { py: 0.25, pz: 0.45, cp: -1, hp: -2 })],
          [shock + 0.03, BURST],
          [long - 0.12, plus(BURST, { cp: -8, hp: -13, hr: -20 })],
          [long + 0.45, m.stand],
        ],
        t,
        ease,
      ),
      {
        rsz: 2.4 * strain * shake(m.T, 6),
        lsz: 2.6 * strain * shake(m.T, 7),
        cr: 1.6 * strain * shake(m.T, 8),
      },
    ),
    brisk: t > shock - 0.14 && t < shock + 0.2 ? 2.6 : 1.3,
    live: 0.2,
    ring: {
      turns: 30 + 520 * eased(t, [0.3, shock]) * (1 - eased(t, [shock, long + 0.3])),
      up: 0.1,
    },
  };
};

/** Gone: she sinks from her knees, turns, and lies on her side over her fan. */
const DEAD_POSE = is(right(H.BOWED), left(H.BOWED), {
  ...{
    py: -1.27,
    pz: 0.02,
    px: 0.05,
    pp: -21,
    pt: 11,
    pr: 11,
    cp: -22,
    ct: 14,
    cr: 9,
    np: -17,
    nr: 7,
  },
  ...{
    hp: -25,
    ht: 15,
    hr: 14,
    rsx: 38,
    rsz: 12,
    lsx: 60,
    lsz: 38,
    lex: -16,
    or: 0.9,
    ol: 0.05,
    laid: 1,
  },
});
/** When her lights go out, and when her circle starts to go over; seconds. */
export const [DARK, TOPPLES] = [1.15, 1.5];
export const dies: Scene = m =>
  down(m, () => {
    const t = m.t;
    return {
      b: through(
        [
          [0.35, RENT],
          [0.95, plus(DAZED, { cp: 9, hp: 7, np: 4, hr: 12 })],
          [1.75, plus(DEAD_POSE, { py: 0.12, cp: 6, pr: -6 })],
          [2.15, DEAD_POSE],
        ],
        t,
        ease,
      ),
      brisk: t > 1.4 ? 1.7 : 1,
      live: 0,
      ring: {
        turns: 40 * (1 - eased(t, [0.2, 1.6])),
        up: -0.1,
        // Over backwards, faster and faster, a rebound, flat.
        flat:
          Math.min(1, Math.max(0, (t - TOPPLES) / 0.85) ** 2.3) -
          0.07 * bump(t, TOPPLES + 0.85, TOPPLES + 1.2) -
          0.02 * bump(t, TOPPLES + 1.2, TOPPLES + 1.42),
      },
    };
  });
