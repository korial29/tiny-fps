// Kazehime before she fights (docs/KAZEHIME.md): one sweep of her right arm, its fan opening as it goes, sends her guards;
// then her dance goes on, her face on the fight.
import { ACT } from '../../../shared/boss/data';
import { ORDER } from '../../../shared/boss/wave';
import { TICK_HZ } from '../../../shared/constants/core';
import { mixed, over, plus, through } from '../../boss/channels';
import { into } from '../../boss/clock';
import { bump, eased } from '../../dictator/acts/life';
import { ease } from '../../shape/ease';
import { trailing } from './dance';
import { HOLDS as H } from './data';
import type { Moment, Scene } from './moment';
import { NONE, left, right } from './stance';
import type { Bits, Stance } from './stance';

const LONG = ORDER / TICK_HZ;
const DEG = 180 / Math.PI;
const is = (...b: Bits[]): Stance => over(NONE, ...b);

/** Her fan shut at her other shoulder, her whole trunk turned after it. */
const GATHERS = is(right(H.COCKED), left(H.LOW), {
  ...{ py: 0.05, pp: 4, pt: 15, pr: 3, cp: 3, ct: 15, cr: -4, np: -3, hp: -8, ht: -24, hr: 7 },
  ...{ or: 0.05, ol: 0.3 },
});
/** Halfway, at them. */
const AT_THEM = is(right(H.AHEAD), left(H.TRAIL), {
  ...{ py: -0.02, pz: -0.1, pp: -9, pt: -2, cp: -7, ct: -3, np: 3, hp: -5, ht: 3, hr: 0 },
  ...{ or: 0.6, ol: 0.6 },
});
/** Out to the side and up: the way is theirs. */
const SWEPT = is(right(H.WIDE), left(H.TRAIL), {
  ...{
    py: 0.06,
    pz: -0.06,
    pp: -4,
    pt: -13,
    pr: -4,
    cp: 3,
    ct: -15,
    cr: 5,
    np: -4,
    hp: -9,
    ht: 21,
    hr: -7,
  },
  ...{ or: 1, ol: 0.85, rsz: H.WIDE[2] + 8 },
});
const sweep = (m: Moment, t: number): Stance =>
  trailing(late =>
    through(
      [
        [0, m.stand],
        [0.3, GATHERS],
        [0.48, AT_THEM],
        [0.68, SWEPT],
        [1.3, plus(SWEPT, { ct: -3, rsz: -6, hp: 2 })],
        [2.5, m.stand],
      ],
      t - 0.45 * late,
      ease,
    ),
  );
export const orders: Scene = m => {
  const t = into(m, LONG);
  return {
    b: sweep(m, t),
    brisk: 1 + 0.9 * bump(t, 0.2, 0.95),
    live: 0.6,
    ring: { turns: 13 + 120 * bump(t, 0.3, 1.5) },
  };
};
export const watches: Scene = m => {
  const t = m.after === ACT.ORDER ? m.t + LONG : 9;
  const k = eased(t, [1.5, 2.7]);
  const b = t < 2.9 ? sweep(m, t) : m.stand;
  const [[hl, hu], [nl, nu], [tl]] = m.look;
  // Her own looks give way to the fight.
  const seen = mixed(b, { ...b, ht: 0.35 * b.ht, hp: 0.5 * b.hp, nt: 0 }, k);
  return {
    b: plus(seen, {
      ...{ ht: 0.42 * hl * DEG * k, hp: 0.5 * hu * DEG * k, hr: -3 * hl * k },
      ...{
        nt: 0.2 * nl * DEG * k,
        np: 0.3 * nu * DEG * k,
        ct: 0.12 * tl * DEG * k,
        pt: 0.1 * tl * DEG * k,
      },
    }),
  };
};
