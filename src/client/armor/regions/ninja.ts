// The ninja's own pieces cut out of his trunk (the user, 2026-12-25, on the archer of the Dictator's
// scene): the crossed jacket's borders, worn from rank 1, then the leather straps in an X and the
// belly's plates, which come with the chest plate.
import { BAND_CREST, BELLY_BANDS, BORDER, LACQUERED, LAPEL, LEATHER, STRAP } from '../data/ninja';
import type { Strap } from '../data/ninja';
import type { Corner } from '../types';
import { COVER, PART } from './types';
import type { Region } from './types';

const ALL_ROUND: [number, number] = [-181, 181];

/** The height of the strap's middle plane at the corner `c`, climbing toward the side `side`. */
const middle = (s: Strap, side: number, c: Corner) => s.y + side * s.climb * c[0];
/** Half the strap's width as heights: its planes are tilted. */
const half = (s: Strap) => (s.w / 2) * Math.hypot(1, s.climb);

const strap = (s: Strap, side: number, y: [number, number]): Region => ({
  part: PART.TRUNK,
  cx: 0,
  y,
  a: ALL_ROUND,
  low: (_a, c) => middle(s, side, c) - half(s),
  high: (_a, c) => middle(s, side, c) + half(s),
  off: s.off,
  alone: true,
});

const LAPELS: Region[] = [-1, 1].map(side => ({
  ...strap(LAPEL, side, [1.06, 1.535]),
  // The front alone; the one under stops behind the one over it.
  a: side < 0 ? [-88, 88] : [0, 88],
  stuff: { rgb: BORDER },
  bare: true,
}));

const STRAPS: Region[] = [1, -1].map(side => ({
  ...strap(STRAP, side, [1.06, 1.56]),
  // The second over the first where they cross.
  off: STRAP.off + (side < 0 ? 0.0016 : 0),
  // In deathmatch in the player's colour, the one piece of it seen from behind.
  stuff: { rgb: LEATHER, paint: true },
  cover: COVER.CHEST,
}));

const BELLY: Region[] = Array.from({ length: BELLY_BANDS.n }, (_, k) => {
  const { y, pitch, lap, turn, off, step, n, gap } = BELLY_BANDS;
  const low = y + k * pitch;
  return {
    part: PART.TRUNK,
    cx: 0,
    y: [low, low + pitch + (k < n - 1 ? lap : 0)],
    a: [-turn, turn],
    // Under the straps' foot: the plates fill the angle between them.
    high: (_a, c) => STRAP.y - STRAP.climb * Math.abs(c[0]) - half(STRAP) - gap / 2,
    off: off - (n - 1 - k) * step,
    alone: true,
    stuff: { rgb: LACQUERED, crest: BAND_CREST, paint: true },
    rim: [0],
    cover: COVER.CHEST,
  };
});

export const NINJA_TRUNK: Region[] = [...LAPELS, ...STRAPS, ...BELLY];
