// The runners each of the sun's windows draws while it has the near one: each is some 12 000 to 100 000
// vertices, and most of a match's stand out of its 24 m. The rest of the scene is culled by its runs
// (cells.ts), as in every pass.
import type { PlayerState } from '../../../shared/types';
import type { Vec3 } from '../../mesh';
import { SUN_DEPTH } from '../constants';
import { inView } from '../camera';
import { SPAN } from '../prey/spans';
import type { Pieces } from '../store';
import { NEAR_AREA, NEAR_CORE, NEAR_FADE } from './data';

/**
 * How far a man's pieces reach past their places, metres (a katana from its hand, the skin of a
 * forearm); a body past TALL between its furthest places (a machine, a goddess), or with no posed
 * skin (a shrine), has pieces of any size: BIG and half as much again.
 */
const [REACH, TALL, BIG] = [1.2, 2.6, 1.5];
const [lo, hi, at]: Vec3[] = [
  [0, 0, 0],
  [0, 0, 0],
  [0, 0, 0],
];

/** Puts into `at` the middle of the feet of `p` and the places of his rigid pieces, `from` one `to` before another (a posed skin has none of its own), and gives the radius round it of all he draws. */
const round = (p: PlayerState, pieces: Pieces, from: number, to: number) => {
  let skinned = false;
  for (let i = 0; i < 3; i++) {
    lo[i] = hi[i] = i ? (i == 1 ? p.y : p.z) : p.x;
  }
  for (let j = from; j < to; j++) {
    const { t, f, b } = pieces[j];
    if (f || b) {
      skinned = true;
      continue;
    }
    for (let i = 0; i < 3; i++) {
      lo[i] = Math.min(lo[i], t[i]);
      hi[i] = Math.max(hi[i], t[i]);
    }
  }
  const half = Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2;
  for (let i = 0; i < 3; i++) {
    at[i] = (lo[i] + hi[i]) / 2;
  }
  // Bent or fallen, the skin goes no further than a man is tall: never less than his own half height.
  return skinned && half * 2 < TALL ? Math.max(half, 0.9) + REACH : 2 * BIG + 1.5 * half * 2;
};

/** Whether all that is within `r` of `at` casts only where the shader reads the near window `m` alone (glsl.ts, nk 1). */
const held = (m: Float32Array, r: number) => {
  for (let i = 0; i < 3; i++) {
    const c = Math.abs(m[i] * at[0] + m[4 + i] * at[1] + m[8 + i] * at[2] + m[12 + i]);
    if (
      i < 2
        ? c * (NEAR_AREA / 2) + r > (NEAR_AREA / 2) * NEAR_FADE[0] - NEAR_CORE
        : c * SUN_DEPTH + r > SUN_DEPTH * NEAR_FADE[0]
    ) {
      return false;
    }
  }
  return true;
};

/**
 * Hands `draw` the stretches of the frame's `pieces` that may cast in the window of `m`: all of them
 * but those of the runners (`crowd`, in the order of their `spans`, Fill.spans) out of it, and, for
 * the wide window, of those the near one `near` has whole.
 */
export const castPieces = (
  m: Float32Array,
  near: Float32Array | undefined,
  crowd: readonly PlayerState[],
  spans: readonly number[],
  pieces: Pieces,
  draw: (from: number, to: number) => void,
) => {
  let start = 0;
  for (let i = 0; i < crowd.length; i++) {
    const [from, to] = [spans[i * SPAN + 3], spans[i * SPAN + 4]];
    if (from >= to) {
      continue;
    }
    const r = round(crowd[i], pieces, from, to);
    if (!inView(m, at, r) || (near && held(near, r))) {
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
