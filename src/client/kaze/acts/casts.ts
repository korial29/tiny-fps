// Kazehime's throws (docs/KAZEHIME.md), each on the clock of what she throws, so that her fans strike as it leaves.
// Told by her outline alone: flat blades from arms spread wide, low (jump), upright ones from both fans joined over
// her head, tall (side-step), feathers from a fan cocked at the other shoulder, the wheel from a coil she unwinds.
import { CRESCENTS, FEATHERS, GALE, WHEEL } from '../../../shared/boss/kaze/data';
import { TICK_HZ } from '../../../shared/constants/core';
import { drift, eased } from '../../dictator/acts/life';
import { mixed, over, plus, through } from '../../boss/channels';
import { ease } from '../../shape/ease';
import { HOLDS as H } from './data';
import type { Cast, Ring } from './moment';
import { NONE, left, right } from './stance';
import type { Bits, Stance } from './stance';

const S = (ticks: number) => ticks / TICK_HZ;
const is = (...b: Bits[]): Stance => over(NONE, ...b);

/** Flat: both arms straight out, the fans open and level, her weight low and ahead. */
const SPREAD = is(right(H.WIDE), left(H.WIDE), {
  ...{ py: -0.28, pp: -7, cp: -8, np: 5, hp: 6, pr: 3, cr: -4, ht: 3, or: 1, ol: 1 },
});
/** Its blow: they cross before her, the right over the left. */
const CROSSED = is(right(H.ACROSS), left(H.COILED), {
  ...{ py: -0.2, pz: -0.16, pp: -13, pt: 12, cp: -14, ct: 17, np: 7, hp: 8, ht: -21, or: 1, ol: 1 },
});
/** Her left hand passes clear of the right. */
const CLEAR: Bits = { lsx: 10 };
/** Upright: both fans over her head, she is as tall and as narrow as she can be. */
const TALL = is(right(H.OVER), left(H.OVER), {
  ...{ py: 0.36, pz: 0.08, pp: 7, cp: 11, np: -6, hp: -9, cr: 2, ht: -3, or: 0.34, ol: 0.3 },
});
/** Its blow, straight down. */
const CLOVEN = is(right(H.CHOP), left(H.CHOP), {
  ...{
    py: -0.12,
    pz: -0.18,
    pp: -17,
    cp: -19,
    np: 2,
    hp: 12,
    nt: -6,
    ct: 5,
    ht: -6,
    or: 0.6,
    ol: 0.35,
  },
});
/** Feathers: a fan shut at the other shoulder, her back half turned; then flicked open across. */
const cocked = (r: boolean): Stance =>
  is(...(r ? [right(H.COCKED), left(H.LOW)] : [left(H.COCKED), right(H.TRAIL)]), {
    ...{ py: 0.04, pp: 3, np: 2, hp: 1, cr: r ? -5 : 6 },
    ...{ pt: r ? 20 : -22, ct: r ? 24 : -21, ht: r ? -36 : 38 },
    ...{ or: r ? 0.04 : 0.8, ol: r ? 0.7 : 0.04 },
  });
const flicked = (r: boolean): Stance =>
  is(...(r ? [right(H.FLICK), left(H.TRAIL)] : [left(H.FLICK), right(H.LOW)]), {
    ...{ py: -0.06, pz: -0.12, pp: -8, cp: -7, np: 3, hp: 4, cr: r ? 6 : -5 },
    ...{ pt: r ? -13 : 15, ct: r ? -22 : 20, ht: r ? 26 : -28, or: 1, ol: 1 },
  });
/** The wheel: coiled on herself, low; unwound, her arms flung out as she goes round. */
const WOUND = is(right(H.COILED), left(H.WARD), {
  ...{ py: -0.3, pp: -7, pt: -52, cp: -15, ct: -26, np: -5, hp: -16, ht: 12, hr: -6 },
  ...{ or: 0.05, ol: 0.12, rex: 8 },
});
const UNWOUND = is(right(H.WIDE), left(H.HIGH), {
  ...{ py: 0.26, pp: 3, pr: -5, cp: 5, ct: 12, cr: 5, np: -2, hp: -3, ht: -14, or: 1, ol: 1 },
});
/** Seconds she takes to go round, and when she is back at rest. */
export const ROUND = { long: 0.62, done: 0.95 } as const;

/** Her arms part as they rise, out of a blow that crossed them. */
const APART: Bits = { rsz: -45, lsz: -35 };
export interface Throw {
  b: Stance;
  /** How much of her it has, 0 to 1. */
  w: number;
  brisk: number;
  ring?: Ring;
}
/** Her circle says it too, from as far as she is seen: level over her head for the flat blades, edge on behind her for the upright ones. */
const RINGS: Record<number, Ring> = {
  [GALE.FLAT]: { lies: 84, edge: 0, up: 1.28, back: -0.36, turns: 210, brisk: 2.6 },
  [GALE.EDGE]: { lies: 0, edge: 87, up: 0.1, back: 1.2, turns: 210, brisk: 2.6 },
};
const TOLD: Record<number, number> = {
  [GALE.FLAT]: S(CRESCENTS.wind),
  [GALE.EDGE]: S(CRESCENTS.wind),
  [GALE.FAN]: S(FEATHERS.wind),
  [GALE.WHEEL]: S(WHEEL.wind),
};
const elbows = ({ rex, lex }: Stance): Bits => ({ rex, lex });
/** The springs are that late: the blow is sent so much sooner. */
const LEAD = 0.06;
const sharp = (u: number) => u * u * (2.2 - 1.2 * u);

/** Her throw `c`, over how she stands; undefined once it is over. */
export const throws = ({ kind, t, n }: Cast): Throw | undefined => {
  const at = TOLD[kind];
  const last = at + (kind === GALE.WHEEL ? 1.7 : 0.95);
  if (t > last) {
    return undefined;
  }
  const w = eased(t, [-0.04, 0.2]) * (1 - eased(t, [at + (kind === GALE.WHEEL ? 1 : 0.26), last]));
  const strikes = t > at - 0.14 - LEAD && t < at + 0.16;
  // No two alike: a tilt of its own for each, a readiness that comes sooner or later, a blow that goes further or less.
  const own = (c: number, by: number) => by * drift(n * 1.7, 390 + c, 1);
  const hard = Math.min(1, 0.92 + own(5, 0.24));
  const go = (ready: Stance, end: Stance, more: Bits = {}, first: Bits = {}): Stance => {
    const blow = mixed(ready, end, hard);
    // The elbows open after the shoulders.
    const half = { ...blow, ...elbows(mixed(ready, blow, 0.5)) };
    return through(
      [
        [0.02, plus(plus(ready, more, -0.35), first)],
        [at - 0.32 + own(6, 0.09), ready],
        // Held, drawn a little further: the breath before the blow.
        [at - 0.13 - LEAD, plus(ready, more)],
        [at - LEAD + 0.02, half],
        [at - LEAD + 0.13, blow],
      ],
      t,
      t > at - 0.14 - LEAD ? sharp : ease,
    );
  };
  const odd: Bits = {
    pr: own(0, 6),
    cr: own(1, 7),
    ct: own(2, 4),
    hr: own(3, 9),
    rey: own(8, 16),
    rez: own(9, 12),
    pt: own(7, 8),
    py: own(4, 0.09),
  };
  let b: Stance;
  if (kind === GALE.FLAT) {
    b = go(SPREAD, plus(CROSSED, CLEAR), { py: -0.05, cp: 7, rsx: -7, lsx: -9, rex: 16, lex: 7 });
  } else if (kind === GALE.EDGE) {
    b = go(TALL, CLOVEN, { py: 0.06, cp: 5, pp: 3, rex: 8, lex: 6 }, APART);
  } else if (kind === GALE.FAN) {
    const r = n % 2 === 0;
    b = go(cocked(r), flicked(r), { ct: r ? 6 : -6, py: 0.03 });
  } else {
    const round = t - at + LEAD;
    const from = WOUND.pt - 12;
    b = go(WOUND, UNWOUND, { pt: -12, py: -0.05 });
    if (round > 0) {
      b = {
        ...b,
        pt: round > ROUND.done ? 0 : from + (360 - from) * eased(round, [0, ROUND.long]),
      };
    }
  }
  const ring = t < at + 0.3 ? RINGS[kind] : undefined;
  return { b: plus(b, odd), w, ring, brisk: strikes ? 2.5 : t < at ? 1.5 : 1.15 };
};
/** Whether the wheel's turn is over: she then faces as before she went round. */
export const cameRound = ({ kind, t }: Cast): boolean =>
  kind === GALE.WHEEL && t - TOLD[kind] + LEAD > ROUND.done;
