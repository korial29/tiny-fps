// The scene of each act of Kazehime's (docs/KAZEHIME.md): how she holds herself in it; her throws are laid over it
// (casts.ts), the wind and her cloth follow by themselves (drape.ts).
import { ACT } from '../../../shared/boss/data';
import { DIVE, GUST, SPENT, SUMMON } from '../../../shared/boss/kaze/data';
import { TICK_HZ } from '../../../shared/constants/core';
import { bump, drift, eased } from '../../dictator/acts/life';
import { into } from '../../boss/clock';
import { mixed, over, plus, through } from '../../boss/channels';
import { ease } from '../../shape/ease';
import { dies, executed, falls, kneels, rises, stunned } from './beaten';
import { trailing } from './dance';
import { HOLDS as H } from './data';
import { orders, watches } from './command';
import { DEAD, EXECUTION } from './moment';
import type { Moment, Scene } from './moment';
import { NONE, left, right } from './stance';
import type { Bits, Stance } from './stance';

const S = (ticks: number) => ticks / TICK_HZ;
const is = (...b: Bits[]): Stance => over(NONE, ...b);

/** Shut on herself as the wind gathers: her arms round her, her fans shut, her head on her breast. */
const FURLED = is(right(H.WARD), left(H.COILED), {
  ...{ py: -0.4, pp: -9, cp: -20, cr: 3, ct: 6, np: -14, hp: -27, ht: 5, hr: 6 },
});
/** Unfurled: both arms up and out, her fans wide, her face to the sky. */
const UNFURLED = is(right(H.HIGH), left(H.HIGH), {
  ...{ py: 0.2, pp: 6, cp: 10, np: 7, hp: 9, hr: -4, lsx: H.HIGH[0] + 9, or: 1, ol: 1 },
});
const summons: Scene = m => {
  const long = S(SUMMON);
  const t = into(m, long);
  return {
    b: trailing(late =>
      through(
        [
          [0.35, FURLED],
          [1.15, plus(mixed(FURLED, UNFURLED, 0.4), { or: 0.1, ol: -0.1, hr: 4 })],
          [1.75, UNFURLED],
          [2.1, plus(UNFURLED, { py: 0.04, cp: 3 })],
          [long + 0.6, m.stand],
        ],
        t - 0.7 * late,
        ease,
      ),
    ),
    live: 0.5,
    ring: { turns: 13 + 260 * bump(t, 0.2, 2.3), up: -0.3 * (1 - eased(t, [0.4, 1.8])) },
  };
};

/** Whole again, over her altar: both fans lift her shrines out of the floor. */
const LIFTING = is(right(H.PUSH), left(H.PUSH), {
  ...{ py: -0.12, pp: -7, cp: -8, np: -4, hp: -14, rsx: 8, lsx: 2, or: 0.5, ol: 0.35 },
});
const raises = (m: Moment, t: number): Stance =>
  through(
    [
      [0.1, plus(LIFTING, { py: -0.1, rsx: -22, lsx: -26 })],
      [0.75, LIFTING],
      [1.7, UNFURLED],
      [2.05, plus(UNFURLED, { hp: -10, np: -4 })],
      [3, m.stand],
    ],
    t,
    ease,
  );
const fights: Scene = m => {
  if (m.after === ACT.FALLEN && m.t < 3 && m.sealed) {
    return { b: raises(m, m.t), live: 0.6, ring: { turns: 13 + 150 * bump(m.t, 0.5, 2.6) } };
  }
  return { b: m.stand };
};

/** The gust told: her fans drawn back upwind, open, her whole body leaning away from the way it will blow. */
const DRAWS = is(right(H.DRAWN), left(H.COCKED), {
  ...{ py: 0.1, pz: 0.22, pp: 13, cp: 11, ct: -12, np: -4, hp: -7, hr: 5, or: 1, ol: 0.85 },
});
/** It blows: both pushed out after it, her body in it. */
const BLOWS = is(right(H.PUSH), left(H.PUSH), {
  ...{ py: -0.06, pz: -0.3, pp: -17, cp: -12, ct: 5, np: 8, hp: 12, hr: -4, or: 1, ol: 1 },
  ...{ rsx: H.PUSH[0] + 10, lsx: H.PUSH[0] - 4 },
});
const gusts: Scene = m => {
  const long = S(GUST.wind + GUST.ticks);
  const t = into(m, long);
  const blow = S(GUST.wind);
  // Turned the way it goes, from her hips up.
  const way = Math.max(-80, Math.min(80, m.toward)) * eased(t, [0, 0.5]);
  const turned: Bits = { pt: 0.62 * way, ct: 0.24 * way, ht: 0.14 * way };
  const b = through(
    [
      [0, m.stand],
      [0.62, DRAWS],
      [blow - 0.2, plus(DRAWS, { pp: 3, cp: 4, rsz: 5, py: 0.04 })],
      [blow - 0.02, BLOWS],
      [long - 0.25, plus(BLOWS, { pz: -0.05, pp: 3, cp: 3 })],
      [long, mixed(BLOWS, m.stand, 0.35)],
    ],
    t,
    ease,
  );
  // Held against it, the fans beat, never in time with each other.
  const beat = t > blow ? eased(t, [blow, blow + 0.15]) * (1 - eased(t, [long - 0.3, long])) : 0;
  const by = (c: number, hz: number) => beat * drift(m.T, 400 + c, hz);
  return {
    b: plus(plus(b, turned), {
      ...{ rwx: 9 * by(0, 4.1), lwx: 10 * by(1, 3.6), rfx: 8 * by(2, 4.7), lfx: 8 * by(3, 4.3) },
      ...{ rsx: 5 * by(4, 2.3), lsx: 5 * by(5, 2.7), rez: 5 * by(6, 3.1), lez: 5 * by(7, 2.9) },
      ...{ cp: 2.4 * by(8, 2), hr: 3 * by(9, 1.7) },
    }),
    brisk: t > blow - 0.22 && t < blow + 0.2 ? 2.2 : 1.35,
    ring: { turns: 13 + 90 * eased(t, [0.3, blow]) * (1 - eased(t, [long - 0.6, long])) },
  };
};

/** The dive told: she draws back and up as a hawk, one shut fan at her mark, the other behind her. */
const HAWK = is(right(H.DRAWN), left(H.AHEAD), {
  ...{ py: 0.12, pp: 15, pt: -17, cp: 13, ct: -19, np: -6, hp: -13, ht: 31, or: 0, ol: 0 },
});
/** The dive: thrown flat along her lane, the right fan before her as a spear. */
const STOOP = is(right(H.OVER), left(H.LOW), {
  ...{ py: -0.72, pz: 0.25, pp: -64, pt: 7, cp: -9, ct: 10, np: 19, hp: 28, ht: -9 },
  ...{ or: 0, ol: 0.3 },
});
const hangsBack: Scene = m => {
  const long = S(DIVE.wind);
  const t = into(m, long);
  return {
    b: through(
      [
        [0, m.stand],
        [0.42, HAWK],
        [long - 0.2, plus(HAWK, { pp: 5, cp: 4, rsz: 6, py: 0.05 })],
        [long + 0.02, STOOP],
      ],
      t,
      ease,
    ),
    brisk: t > long - 0.22 ? 2 : 1.5,
    live: 0.4,
    ring: { turns: 60 + 200 * eased(t, [0.2, long]), back: 1.1 * eased(t, [long - 0.2, long]) },
  };
};
const dives: Scene = m => ({
  b: plus(STOOP, {
    pr: 9 * drift(m.T, 411, 1.1),
    cr: 5 * drift(m.T, 412, 1.6),
    hr: 4 * drift(m.T, 413, 1.4),
  }),
  brisk: 2,
  live: 0.5,
  ring: { turns: 260, back: 1.55, up: -0.25 },
});
/** Spent: she hangs low by her shoulders, her arms down, her head on one side. */
const SLUMPED = is(right(H.HANG), left(H.HANG), {
  ...{
    py: -0.12,
    pp: -13,
    pr: -5,
    cp: -20,
    ct: -8,
    cr: -7,
    np: -14,
    nr: 6,
    hp: -22,
    ht: -9,
    hr: 13,
  },
  ...{ lsx: H.HANG[0] - 9, lsz: H.HANG[2] + 7, or: 0.35, ol: 0.12 },
});
const drained: Scene = m => {
  const long = S(SPENT);
  const t = into(m, long);
  // She pulls herself up once, and sinks again.
  const pull = bump(t, 0.75, 1.35);
  return {
    b: through(
      [
        // The way she had, taken back by her whole trunk.
        [0, plus(STOOP, { py: 0.45, pp: 52, cp: 14, hp: -12 })],
        [0.42, plus(SLUMPED, { py: -0.08, pp: -4 })],
        [long - 0.4, plus(SLUMPED, { pp: 5 * pull, cp: 8 * pull, hp: 9 * pull, py: 0.06 * pull })],
        [long + 0.1, m.stand],
      ],
      t,
      ease,
    ),
    live: 0.7,
    ring: { turns: 9, tips: 9 },
  };
};

const SCENES: Record<number, Scene> = {
  [ACT.SUMMON]: summons,
  [ACT.GUST]: gusts,
  [ACT.DIVE_WIND]: hangsBack,
  [ACT.DIVE]: dives,
  [ACT.SPENT]: drained,
  [ACT.FALLEN]: falls,
  [ACT.ORDER]: orders,
  [ACT.WATCH]: watches,
  [ACT.KNEEL]: kneels,
  [ACT.BROKEN]: stunned,
  [ACT.RISE]: rises,
  [EXECUTION]: executed,
  [DEAD]: dies,
};
/** The scene of an act; between two and in her throws, her dance. */
export const sceneOf = (scene: number): Scene => SCENES[scene] ?? fights;
