// The headlands closing the landing's beach at either end: their rocks, and the face a body meets of
// them. The rocks were drawn only, over a flat bound 2 m past the beach's end that they stood up to
// 4 m out of (the user, 2026-12-22: "you sometimes go through them"): the bound now follows the rock,
// and the drawing is cut to the same face (client/beachhead/heads.ts). No DOM, no Node API.
import type { V3 } from '../beach/constants';
import { blockOf } from '../beach/rocks';
import { rockMid } from '../moon/rocks';
import { PLAYER_H } from '../constants/core';
import { FRAME } from './frame';
import { gy, headRise } from './ground';

/**
 * The headlands' rocks, x, z, radius, height and seed (blockOf()'s form): a mass of granite past
 * each end of the beach, out into the sea and up the hill, a row of boulders at the wall and a row
 * of crags behind it, low by the beach (10 to 12 m over the sand) and rising only behind the
 * hill's foot (headRise(), the main session, 2026-12-19: the green hill dominates the sea view).
 */
export const HEADLANDS: number[][] = [-1, 1].flatMap((side, e) => {
  const z = (d: number) => (side < 0 ? -d : FRAME.wide + d);
  const rise = (x: number) => headRise(x);
  const front = Array.from({ length: 20 }, (_, k) => {
    const x = -60 + k * 12 + (k % 2) * 3;
    const r = 6 + ((k * 5) % 4);
    return [x, z(6 + (k % 3)), r, 4 + (k % 3) + 6 * rise(x), 501 + e * 35 + k];
  });
  const back = Array.from({ length: 15 }, (_, k) => {
    const x = -54 + k * 16;
    return [x, z(16), 10 + ((k * 3) % 4), 5 + (k % 3) + 10 * rise(x), 521 + e * 35 + k];
  });
  return [...front, ...back];
});

/** Metres along x between two of the face's points, how much it turns a metre, and the metres past the beach's end (out of it, negative) and into it that it stands at most. */
const FACE = { step: 0.5, slope: 0.8, out: -14, into: 3.5 };
/** The clifftop's rocks stand over the ledges too, up to here; the walls run from x `from` to `to`. */
const [LEDGES, TALL] = [[83, 104], 32];
const [FROM, TO] = [-110, FRAME.rear + 4];
const N = Math.round((TO - FROM) / FACE.step) + 1;

/** How far into the beach from its end `side` the rocks reach at x, from the ground to a body's height. */
const reachAt = (rocks: number[][], x: number, side: number): number => {
  const end = side < 0 ? 0 : FRAME.wide;
  const g = gy(x, end);
  const top = x > LEDGES[0] && x < LEDGES[1] ? TALL : g + PLAYER_H;
  let best = FACE.out;
  for (const [cx, cz, R, H, s] of rocks) {
    if (Math.abs(x - cx) > 1.5 * R) {
      continue;
    }
    const { reach } = blockOf(s, R, H);
    const mid = gy(cx, cz) + rockMid(H);
    for (let y = g + 0.2; y <= top; y += 0.6) {
      const inside = (d: number) => {
        const v: V3 = [x - cx, y - mid, d];
        const l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1;
        return l <= reach([v[0] / l, v[1] / l, v[2] / l]);
      };
      const from = (end - cz) * -side;
      for (let d = FACE.into; d > best; d -= 0.1) {
        // `d` m into the beach from its end, seen from the rock's middle.
        if (inside(-side * (d + from))) {
          best = d;
          break;
        }
      }
    }
  }
  return best;
};

/** The face at each point: the rocks' reach, a valley between two no narrower than FACE.slope lets it be (the rocks are cut back to it, never the face put before them). */
const FACES: number[][] = [-1, 1].map(side => {
  const rocks = HEADLANDS.filter(([, z]) => (side < 0 ? z < 0 : z > 0));
  const e = Array.from({ length: N }, (_, i) => reachAt(rocks, FROM + i * FACE.step, side));
  const d = FACE.slope * FACE.step;
  for (let i = 1; i < N; i++) {
    e[i] = Math.min(e[i], e[i - 1] + d);
  }
  for (let i = N - 2; i >= 0; i--) {
    e[i] = Math.min(e[i], e[i + 1] + d);
  }
  return e;
});
/** The z of the headland's face at x, on side `side` (-1 at z 0, 1 at FRAME.wide). */
export const headZ = (x: number, side: number): number => {
  const e = FACES[side < 0 ? 0 : 1];
  const t = Math.min(Math.max((x - FROM) / FACE.step, 0), N - 1.001);
  const i = Math.floor(t);
  const into = e[i] + (e[i + 1] - e[i]) * (t - i);
  return side < 0 ? into : FRAME.wide - into;
};

/** The walls behind the faces, x0, z0, x1, z1: runs of points within `like` m of one another. */
export const HEAD_WALLS: [number, number, number, number][] = [-1, 1].flatMap(side => {
  const out: [number, number, number, number][] = [];
  const e = FACES[side < 0 ? 0 : 1];
  const like = 0.2;
  const at = (into: number) => (side < 0 ? into : FRAME.wide - into);
  for (let i = 0; i < N - 1;) {
    let [lo, hi] = [Math.min(e[i], e[i + 1]), Math.max(e[i], e[i + 1])];
    let j = i + 1;
    while (j < N - 1 && Math.max(hi, e[j + 1]) - Math.min(lo, e[j + 1]) <= like) {
      [lo, hi] = [Math.min(lo, e[j + 1]), Math.max(hi, e[j + 1])];
      j++;
    }
    const [x0, x1] = [i ? FROM + i * FACE.step : -180, FROM + j * FACE.step];
    const [z, far] = [at((lo + hi) / 2), at(FACE.out - 3)];
    out.push([x0, Math.min(z, far), x1, Math.max(z, far)]);
    i = j;
  }
  return out;
});
