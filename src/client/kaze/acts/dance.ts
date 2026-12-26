// Kazehime between two attacks: the slow exact figures of a court dance over her altar, a low guard once her shrines
// are gone, broken jerks in the eye. Each is held, then left for the next, by a clock of her own that is never even.
import { drift } from '../../dictator/acts/life';
import { ease } from '../../shape/ease';
import { mixed, over } from '../../boss/channels';
import { DANCE, HOLDS as H, HOVER, LATE } from './data';
import { KEYS, NONE, left, right } from './stance';
import type { Bits, Key, Stance } from './stance';

const is = (...b: Bits[]): Stance => over(NONE, ...b);

/** Over the altar: she looks down on them. */
const SEALED: readonly Stance[] = [
  is(right(H.COILED), left(H.LOW), {
    ...{ pp: 2, pt: 9, pr: 2, cp: -3, ct: 8, cr: -4, np: -7, hp: -12, ht: -13, hr: 6 },
    ...{ or: 0.95, ol: 0.7 },
  }),
  is(right(H.LOW), left(H.VEIL), {
    ...{ pp: -2, pt: -11, pr: -3, cp: 2, ct: -10, cr: 5, np: -8, hp: -9, ht: 16, hr: -8 },
    ...{ or: 0.55, ol: 1 },
  }),
  is(right(H.HIGH), left(H.WARD), {
    ...{ pp: 4, pt: 6, pr: -5, cp: 6, ct: 12, cr: -7, np: -10, hp: -15, ht: -11, hr: -5 },
    ...{ or: 1, ol: 0.4 },
  }),
  is(right(H.GUARD), left(H.TRAIL), {
    ...{ pp: -4, pt: 14, pr: 3, cp: -5, ct: 5, cr: 3, np: -4, hp: -12, ht: -14, hr: 9 },
    ...{ or: 0.85, ol: 0.85 },
  }),
];
/** Low, within reach: her fans between her and them. */
const LOWERED: readonly Stance[] = [
  is(right(H.GUARD), left(H.LOW), {
    ...{ pp: -3, pt: 10, pr: 2, cp: -5, ct: 9, np: 2, hp: 1, ht: -15, hr: 5 },
    ...{ or: 1, ol: 0.8 },
  }),
  is(right(H.DRAWN), left(H.WARD), {
    ...{ pp: 3, pt: -14, pr: -2, cp: 2, ct: -13, np: 0, hp: 2, ht: 21, hr: -4 },
    ...{ or: 0.7, ol: 1 },
  }),
  is(right(H.LOW), left(H.PUSH), {
    ...{ pp: -5, pt: 4, pr: 4, cp: -4, ct: -7, cr: 4, np: 1, hp: -2, ht: 6, hr: -7 },
    ...{ or: 0.9, ol: 0.9 },
  }),
];
/** In the eye: nothing on her is level any more. */
const TORN: readonly Stance[] = [
  is(right(H.HIGH), left(H.HANG), {
    ...{ pp: -7, pt: -8, pr: 7, cp: -9, ct: 13, cr: -10, np: -6, nr: 8, hp: -14, ht: -9, hr: 15 },
    ...{ or: 0.8, ol: 0.25 },
  }),
  is(right(H.COCKED), left(H.TRAIL), {
    ...{ pp: -12, pt: 13, pr: -6, cp: -13, ct: 9, cr: 7, np: 4, hp: -7, ht: -16, hr: -14 },
    ...{ or: 0.5, ol: 0.7 },
  }),
  is(right(H.LOW), left(H.HIGH), {
    ...{
      pp: -5,
      pt: 5,
      pr: -9,
      cp: -14,
      ct: -14,
      cr: 12,
      np: -5,
      nr: -7,
      hp: -13,
      ht: 14,
      hr: -12,
    },
    ...{ or: 0.95, ol: 0.6 },
  }),
  is(right(H.PUSH), left(H.LOW), {
    ...{ pp: -14, pt: -16, pr: 4, cp: -10, ct: -6, cr: -6, np: 6, hp: -5, ht: 18, hr: 17 },
    ...{ or: 1, ol: 0.35 },
  }),
];

/** The figure she is in at her clock `T`, on its way from the one before. */
const figure = (list: readonly Stance[], T: number, every: number, turn: number): Stance => {
  const at = T / every;
  const n = Math.floor(at);
  /** Never the same twice in a row. */
  const which = (i: number) => {
    let k = 0;
    for (let j = 1; j <= ((i % 12) + 12) % 12; j++) {
      k =
        (k + 1 + Math.floor((0.5 + 0.499 * drift(j * 1.9, 301, 1)) * (list.length - 1))) %
        list.length;
    }
    return list[k];
  };
  const go = (0.12 + 0.25 * (0.5 + 0.5 * drift(n * 2.3, 302, 1))) * every;
  return mixed(which(n), which(n + 1), ease((T - n * every - go) / turn));
};

const hand = (k: Key): boolean => k[1] === 'w' || k[1] === 'f' || k === 'or' || k === 'ol';
const FOLLOW: readonly (readonly [number, readonly Key[]])[] = [
  [LATE.head, KEYS.filter(k => k[0] === 'h' || k[0] === 'n')],
  [LATE.hands, KEYS.filter(k => (k[0] === 'r' && hand(k)) || k === 'or')],
  [LATE.left, KEYS.filter(k => k[0] === 'l' && k !== 'laid' && !hand(k))],
  [LATE.left + LATE.hands, KEYS.filter(k => (k[0] === 'l' && hand(k)) || k === 'ol')],
];
/** How she holds herself with nothing else to do. */
export const stands = (T: number, eye: boolean, sealed: boolean): Stance =>
  trailing(late =>
    eye
      ? figure(TORN, T - late * 0.6, DANCE.eye.every, DANCE.eye.turn)
      : figure(sealed ? SEALED : LOWERED, T - late, DANCE.every, DANCE.turn),
  );
/** The stance `at` gives, each part of her that many seconds late on it. */
export const trailing = (at: (late: number) => Stance): Stance => {
  const o = { ...at(0) };
  // Her head after her trunk, her left arm after her right, each hand after its arm.
  for (const [late, keys] of FOLLOW) {
    const b = at(late);
    for (const k of keys) {
      o[k] = b[k];
    }
  }
  return o;
};

/** What never rests in her: she floats, her weight goes from side to side, her hands and her head after it. */
export const floats = (T: number, eye: boolean): Bits => {
  const q = eye ? 1.7 : 1;
  const n = (c: number, by: number, hz: number) =>
    by * (0.8 * drift(T, c, hz * q) + 0.45 * drift(T, c + 0.5, 2.7 * hz * q));
  const o: Bits = {
    ...{ px: n(310, HOVER.aside, 0.26), py: n(311, HOVER.up, 0.34), pz: n(312, 0.05, 0.23) },
    ...{ pp: n(313, 2.4, 0.31), pt: n(314, 4, 0.22), pr: n(315, 2, 0.28) },
    ...{ cp: n(316, 2, 0.37), ct: n(317, 3.2, 0.29), cr: n(318, 2.2, 0.33) },
    ...{ np: n(319, 2, 0.41), nt: n(320, 2.4, 0.35), nr: n(321, 1.6, 0.3) },
    ...{ hp: n(322, 2.2, 0.43), ht: n(323, 4.5, 0.3), hr: n(324, 3, 0.27) },
    ...{ or: -0.05 + n(325, 0.05, 0.6), ol: -0.05 + n(326, 0.06, 0.5) },
    ...{ gr: 2 + n(327, 2, 0.5), gl: 2 + n(328, 2.4, 0.43) },
  };
  // The arms: from the shoulder down, each joint a little later and a little wider.
  SWAY.forEach(([k, by, late, hz], i) => {
    o[k] =
      by * (0.8 * drift(T - late, 330 + i, hz * q) + 0.45 * drift(T - late, 350 + i, 2.7 * hz * q));
  });
  return o;
};
/** An arm's joint: how far it sways, how late, how often. */
const SWAY: readonly (readonly [keyof Bits, number, number, number])[] = (
  ['r', 'l'] as const
).flatMap((s, i) => {
  const t = (k: 'sx' | 'sz' | 'sy' | 'ex' | 'ey' | 'wx' | 'wy' | 'wz' | 'fx' | 'fy' | 'fz') =>
    `${s}${k}` as const;
  const late = 0.1 * i;
  return [
    [t('sx'), 3.4, late, 0.36],
    [t('sy'), 2, late, 0.36],
    [t('sz'), 3, late + 0.05, 0.36],
    [t('ex'), 4, late + 0.14, 0.43],
    [t('ey'), 3, late + 0.16, 0.43],
    [t('wx'), 5, late + 0.26, 0.52],
    [t('wy'), 2.4, late + 0.28, 0.52],
    [t('wz'), 4.6, late + 0.3, 0.52],
    [t('fx'), 6.5, late + 0.4, 0.7],
    [t('fy'), 2, late + 0.44, 0.7],
    [t('fz'), 7.5, late + 0.47, 0.71],
  ];
});
/** The eye's jerks: now and then a joint is thrown and shakes, 0 to 1 and back, by the channel `c`. */
export const fit = (T: number, c: number): number => {
  const every = 1.7 + 0.37 * c;
  const n = Math.floor(T / every);
  const at = T - (n + 0.3 + 0.28 * drift(n * 1.7, 370 + c, 1)) * every;
  return at < 0 || at > 0.6
    ? 0
    : Math.min(1, at / 0.04) *
        Math.exp(-6 * at) *
        Math.cos(27 * at) *
        (0.4 + 0.9 * Math.abs(drift(n, 380 + c, 1)));
};
