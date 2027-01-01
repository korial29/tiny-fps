// A wall of the insurgent city and the boxes that hang on it.
import type { Box } from './data';

/** A wall one hangs things on: the way it faces and its plane. */
export type Wall = readonly ['n' | 's' | 'w' | 'e', number];
/** A box on a wall: along it from `a` to `b`, from `o0` to `o1` out of it. */
export const on = (
  [side, at]: Wall,
  a: number,
  b: number,
  y0: number,
  y1: number,
  o0: number,
  o1: number,
) =>
  ({
    n: [a, b, y0, y1, at - o1, at - o0],
    s: [a, b, y0, y1, at + o0, at + o1],
    w: [at - o1, at - o0, y0, y1, a, b],
    e: [at + o0, at + o1, y0, y1, a, b],
  })[side] as Box;
