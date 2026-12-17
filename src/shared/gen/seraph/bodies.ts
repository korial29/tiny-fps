// What is left of the angel on a generated Seraphfall (data.ts BODIES): two bodies a seed in the
// void beside the lanes, drawn only (client/seraph/remains.ts), red's, mirrored by the client.
// Each keeps clear of every floor red's half has and of the lanes' way over the void, so no route
// leg passes through one. No DOM, no Node API.
import type { Body, Piece } from '../../seraph/constants';
import { FRAME } from '../../seraph/frame';
import type { Draw } from '../random';
import { BODIES } from './data';
import type { Lane } from './types';

type Box = { min: number[]; max: number[] };

/** The box a body fills (data.ts BODIES), x flipped on the high edge. */
export const bodyBox = ({ kind, at, side }: Body): Box => {
  const [lo, hi] = BODIES.kinds[kind].box;
  const x = side < 0 ? [lo[0], hi[0]] : [-hi[0], -lo[0]];
  return {
    min: [at[0] + x[0], at[1] + lo[1], at[2] + lo[2]],
    max: [at[0] + x[1], at[1] + hi[1], at[2] + hi[2]],
  };
};

/** Whether two boxes' footprints come within `gap` of each other. */
const near = (a: Box, b: Box, gap: number) =>
  a.min[0] < b.max[0] + gap &&
  b.min[0] < a.max[0] + gap &&
  a.min[2] < b.max[2] + gap &&
  b.min[2] < a.max[2] + gap;

/** A lane's way over the void: from its widest stone either side, the whole of red's half along z. */
const way = (l: Lane): Box => ({
  min: [Math.min(...l.stones.map(s => s.x - s.half)) - 2, 0, 100],
  max: [Math.max(...l.stones.map(s => s.x + s.half)) + 2, 0, 200],
});

/** Red's bodies for the lanes `lanes` and its floors `floors` (Hell's crust left out): two kinds, each where it fits. */
export const bodiesOf = (d: Draw, lanes: Lane[], floors: Piece[]): Body[] => {
  const keep: Box[] = [...floors, ...lanes.map(way)];
  const out: Body[] = [];
  for (const kind of d.shuffle(Object.keys(BODIES.kinds) as Body['kind'][])) {
    if (out.length >= BODIES.count) {
      break;
    }
    const k = BODIES.kinds[kind];
    for (let t = 0; t < BODIES.tries; t++) {
      const side = d.pick(k.sides);
      const x = d.step(k.x);
      const b: Body = { kind, at: [side < 0 ? x : FRAME.wide - x, k.y, d.step(BODIES.z)], side };
      const box = bodyBox(b);
      if (![...keep, ...out.map(bodyBox)].some(q => near(box, q, BODIES.clear))) {
        out.push(b);
        break;
      }
    }
  }
  return out;
};
