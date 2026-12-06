// Seraphfall's stairs (docs/SERAPH.md): flights of low steps a runner sprints up and down, each a
// box of its own. Under STEP_H, so no step is jumped or climbed.
import type { Brush } from '../world';
import { piece } from './boxes';
import type { Kind, Piece } from './constants';

const THICK = 0.49;

/**
 * A flight noted in `l`: `n` steps down from the height `top`, each `rise` under the last, the first
 * starting at `from` and going on `tread` metres along `axis` the way `way`; across, `side` (its low
 * and high ends). Each is as
 * thick as a step may be high (STEP_H): from the side, a flight is a slope and nothing under it.
 * With `foot`, each step is a block down to that height instead: a stair hewn in the rock it stands on.
 */
export const flight = (
  l: Piece[],
  kind: Kind,
  axis: 'x' | 'z',
  way: 1 | -1,
  from: number,
  side: number[],
  top: number,
  [n, rise, tread]: number[],
  foot?: number,
): Brush[] =>
  Array.from({ length: n }, (_, k): Brush => {
    const [a, b] = [from + way * k * tread, from + way * (k + 1) * tread];
    const [lo, hi] = way > 0 ? [a, b] : [b, a];
    const y = top - (k + 1) * rise;
    const y0 = foot ?? y - THICK;
    const b1 =
      axis === 'x'
        ? piece(l, kind, lo, y0, side[0], hi, y, side[1], axis)
        : piece(l, kind, side[0], y0, lo, side[1], y, hi, axis);
    l[l.length - 1].down = way;
    return b1;
  });
