// The runners the near sun window draws: each is some 12 000 to 100 000 vertices, and most of a match's
// stand out of its 24 m. The rest of the scene is culled by its runs (cells.ts), as in every pass.
import type { PlayerState } from '../../../shared/types';
import type { Vec3 } from '../../mesh';
import { inView } from '../camera';
import { SPAN } from '../prey/spans';
import type { Pieces } from '../store';

/** How far round a runner's feet his pieces reach, metres: half as far again as the furthest one's place, and this. */
const ROUND = 1.5;
const at: Vec3 = [0, 0, 0];

/** The radius round `p` of the pieces `from` to `to`, by the places of the rigid ones (a posed skin has none of its own): a man's, or a machine's of 5 m. */
const reachOf = (p: PlayerState, pieces: Pieces, from: number, to: number) => {
  let far = 0;
  for (let i = from; i < to; i++) {
    const { t, f, b } = pieces[i];
    if (!f && !b) {
      far = Math.max(far, Math.hypot(t[0] - p.x, t[1] - p.y, t[2] - p.z));
    }
  }
  return ROUND + ROUND * far;
};

/**
 * Hands `draw` the stretches of the frame's `pieces` that may cast in the window of `m`: all of them
 * but those of the runners (`crowd`, in the order of their `spans`, Fill.spans) out of it.
 */
export const nearPieces = (
  m: Float32Array,
  crowd: readonly PlayerState[],
  spans: readonly number[],
  pieces: Pieces,
  draw: (from: number, to: number) => void,
) => {
  let start = 0;
  for (let i = 0; i < crowd.length; i++) {
    const [from, to] = [spans[i * SPAN + 3], spans[i * SPAN + 4]];
    const p = crowd[i];
    [at[0], at[1], at[2]] = [p.x, p.y, p.z];
    if (from < to && !inView(m, at, reachOf(p, pieces, from, to))) {
      if (from > start) {
        draw(start, from);
      }
      start = to;
    }
  }
  if (pieces.length > start) {
    draw(start, pieces.length);
  }
};
