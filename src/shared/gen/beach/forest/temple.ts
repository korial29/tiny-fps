// The pyramid on a forest seed's plaza (the user, 2026-12-17): a generic stepped temple in ruins,
// tiers of stone each set in from the last, a stair up its west face that a runner walks (no step
// over PYRAMID.stair.rise, under STEP_H), a shrine on its top with a door to the west, and a part
// broken by the seed: its back's upper tiers fallen, or its corners. Across the centre line, the same
// both sides of it. No DOM, no Node API.
import { MID } from '../../../beach/constants';
import type { Draw } from '../../random';
import { BREAKS, FALLEN, PYRAMID } from './data';
import type { Block, Temple } from './types';

type Ground = (x: number, z: number) => number;

/** The pyramid's measures drawn: its middle's x, its half side, its tiers, how it is broken. */
export const templeDraw = (d: Draw) => ({
  x: d.step(PYRAMID.x),
  half: d.step(PYRAMID.half),
  tiers: d.int(PYRAMID.tiers),
  broken: d.pick(BREAKS),
});

/** The highest and the lowest ground under a rectangle, on a 5 by 5 grid of it. */
export const span = (gy: Ground, x0: number, z0: number, x1: number, z1: number) => {
  const l = [0, 0.25, 0.5, 0.75, 1].flatMap(u =>
    [0, 0.25, 0.5, 0.75, 1].map(v => gy(x0 + (x1 - x0) * u, z0 + (z1 - z0) * v)),
  );
  return [Math.max(...l), Math.min(...l)];
};

/** The pyramid built on the ground `gy`. */
export const temple = (gy: Ground, t: ReturnType<typeof templeDraw>): Temple => {
  const { tier, inset, stair, shrine } = PYRAMID;
  const [hi, lo] = span(gy, t.x - t.half, MID - t.half, t.x + t.half, MID + t.half);
  const foot = lo - 0.5;
  const blocks: Block[] = [];
  const n = t.tiers;
  for (let i = 0; i < n; i++) {
    const h = t.half - i * inset;
    const top = hi + (i + 1) * tier;
    const [x0, x1] = [t.x - h, t.x + h];
    if (t.broken === 'back' && i >= n - 2) {
      // Its east half fallen: only the west half stands to this height.
      blocks.push([x0, foot, MID - h, t.x + 0.5, top, MID + h]);
      blocks.push([t.x + 0.5, foot, MID - h, x1, top - FALLEN * (i - n + 3) * 0.5, MID + h]);
    } else if (t.broken === 'corners' && i >= 1) {
      // Its four corners fallen: a cross of two blocks.
      const c = Math.min(inset, h / 3);
      blocks.push([x0, foot, MID - h + c, x1, top, MID + h - c]);
      blocks.push([x0 + c, foot, MID - h, x1 - c, top, MID + h]);
    } else {
      blocks.push([x0, foot, MID - h, x1, top, MID + h]);
    }
  }
  const top = hi + n * tier;
  const last = t.half - (n - 1) * inset;
  // The stair: straight up from the sand to the top tier's west edge, each step's top over the
  // tier it crosses (it climbs less steeply than the tiers' faces), its last step the top's height.
  // Its foot where the steps' count puts it, the ground there read again: lower, more steps.
  const xt = t.x - last;
  let [gs, steps, xs] = [gy(t.x - t.half, MID), 0, xt];
  for (let k = 0; k < 4; k++) {
    steps = Math.ceil((top - gs) / stair.rise);
    xs = xt - steps * stair.run;
    gs = Math.min(gs, gy(xs, MID), gy(xs, MID - stair.half), gy(xs, MID + stair.half));
  }
  steps = Math.ceil((top - gs) / stair.rise);
  xs = xt - steps * stair.run;
  for (let k = 0; k < steps; k++) {
    const y = gs + ((k + 1) * (top - gs)) / steps;
    blocks.push([xs + k * stair.run, foot, MID - stair.half, xt + 0.25, y, MID + stair.half]);
  }
  // Where a camper stands on the top: its middle and its four corners.
  // The plinth, either side of the stair's way: the pyramid's mass on the ground.
  const { out, h: ph } = PYRAMID.plinth;
  const [q0, q1] = [t.x - t.half - out, t.x + t.half + out];
  const [qz0, qz1] = [MID - t.half - out, MID + t.half + out];
  const [phi, plo] = span(gy, q0, qz0, q1, qz1);
  const [pt, pf] = [Math.max(phi, hi) + ph, Math.min(plo, lo) - 0.5];
  blocks.push([q0, pf, qz0, q1, pt, MID - stair.half], [q0, pf, MID + stair.half, q1, pt, qz1]);
  blocks.push([t.x + t.half - 0.5, pf, MID - stair.half, q1, pt, MID + stair.half]);
  const eyes: [number, number, number][] = [
    [t.x, top, MID],
    ...[-1, 1].flatMap(u =>
      [-1, 1].map((v): [number, number, number] => [
        t.x + u * (last - 0.4),
        top,
        MID + v * (last - 0.4),
      ]),
    ),
  ];
  // The shrine on the top, its door to the stair: on the west half when the back fell.
  const room = t.broken === 'back' ? t.x + 0.5 - xt : 2 * last;
  if (room >= 2 * shrine.half + 1) {
    const [s0, s1] = [xt + 0.5, xt + 0.5 + 2 * shrine.half];
    const [z0, z1] = [MID - shrine.half, MID + shrine.half];
    const up = top + shrine.h;
    blocks.push(
      [s1 - shrine.wall, top, z0, s1, up, z1],
      [s0, top, z0, s1 - shrine.wall, up, z0 + shrine.wall],
      [s0, top, z1 - shrine.wall, s1 - shrine.wall, up, z1],
      [s0, top, z0 + shrine.wall, s0 + shrine.wall, up, MID - shrine.door],
      [s0, top, MID + shrine.door, s0 + shrine.wall, up, z1 - shrine.wall],
      [s0 - 0.2, up, z0 - 0.2, s1 + 0.2, up + shrine.roof, z1 + 0.2],
    );
    eyes.push([(s0 + s1) / 2, up + shrine.roof, MID]);
  }
  return { blocks, quad: [Math.min(xs, q0), qz0, q1, qz1], eyes };
};
