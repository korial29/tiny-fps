// The terraces of a forest seed (the user, 2026-12-18: more platforms at different heights, the
// parkour kept): stepped platforms of the temple's stone in the plaza and the clearings, three
// tiers side by side along a climb, each narrower and higher than the last. A runner vaults onto
// each from the one below (a rise under VAULT_HIGH); on some the last is a ledge, a jump and a
// grab. Each comes with its climb, a run-up on the ground and a leg onto each tier, flown with the
// real physics by the tests and linked by the bots' mesh (WorldDef.jumps). Red's half, x and z as
// the map's. No DOM, no Node API.
import { go, leap, type Leg } from '../../../routes/legs';
import type { Draw } from '../../random';
import type { P2 } from '../types';
import { TERRACE } from './data';
import { span } from './temple';
import type { Block, Quad } from './types';

type Ground = (x: number, z: number) => number;

/** The four ways a climb may face, x and z. */
const WAYS: P2[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

/** A terrace drawn: its blocks, the rectangles it and its run-up take, its climb. */
export interface Terrace {
  blocks: Block[];
  quads: Quad[];
  from: [number, number, number];
  legs: Leg[];
}

/**
 * A terrace drawn in the area on the ground `gy`; none when `fits` refuses one of its rectangles
 * (its tiers', its run-up's), its face is more than a vault (TERRACE.slope) where the ground dips,
 * or a tier stands less than TERRACE.clear over the ground under it.
 */
export const terrace = (
  d: Draw,
  gy: Ground,
  area: Quad,
  fits: (q: Quad) => boolean,
): Terrace | undefined => {
  const [ux, uz] = d.pick(WAYS);
  const ledge = d.chance(TERRACE.ledge.chance);
  // In the climb's frame: `a` along it from the run-up's start, `b` across it.
  const deep = [0, 1, 2].map(() => d.step(TERRACE.deep, 0.1));
  const wide = d.step(TERRACE.wide, 0.25);
  const rises = [
    d.step(TERRACE.first, 0.05),
    d.step(TERRACE.rise, 0.05),
    ledge ? d.step(TERRACE.ledge.rise, 0.05) : d.step(TERRACE.rise, 0.05),
  ];
  const long = TERRACE.run + deep[0] + deep[1] + deep[2];
  // Its middle drawn where the whole of it lies inside the area, a margin of a metre round it.
  const [hx, hz] = ux ? [long / 2 + 1, wide / 2 + 1] : [wide / 2 + 1, long / 2 + 1];
  if (area[2] - area[0] < 2 * hx || area[3] - area[1] < 2 * hz) {
    return undefined;
  }
  const [cx, cz] = [
    d.step([area[0] + hx, area[2] - hx], 0.25),
    d.step([area[1] + hz, area[3] - hz], 0.25),
  ];
  const at = (a: number, b: number): P2 => [
    cx + (a - long / 2) * ux - b * uz,
    cz + (a - long / 2) * uz + b * ux,
  ];
  const quad = (a0: number, a1: number, b0: number, b1: number): Quad => {
    const [[x0, z0], [x1, z1]] = [at(a0, b0), at(a1, b1)];
    return [Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1)];
  };
  const parts = deep.map((dp, k) => {
    const a0 = TERRACE.run + deep.slice(0, k).reduce((t, v) => t + v, 0);
    const half = (wide - k * TERRACE.narrow) / 2;
    return { a0, a1: a0 + dp, q: quad(a0, a0 + dp, -half, half) };
  });
  const run = quad(0, TERRACE.run, -wide / 2, wide / 2);
  if (![run, ...parts.map(p => p.q)].every(fits)) {
    return undefined;
  }
  // The first top over the ground at its face, where the run-up ends (the forest floor climbs
  // inland: the tiers rise from the face, not from the ground under them); the face no higher than
  // a vault anywhere along it, and every tier standing clear of the ground under it.
  const face = [-0.5, -0.25, 0, 0.25, 0.5].map(t => gy(...at(TERRACE.run - 0.3, t * wide)));
  const lo = Math.min(...face);
  const tops: number[] = [];
  rises.forEach((r, k) =>
    tops.push(Math.round(((k ? tops[k - 1] : Math.max(...face)) + r) * 8) / 8),
  );
  const bare = parts.some(({ q }, k) => span(gy, ...q)[0] > tops[k] - TERRACE.clear);
  if (tops[0] - lo > TERRACE.slope || bare) {
    return undefined;
  }
  const feet = parts.map(({ q }) => span(gy, ...q)[1]);
  const blocks: Block[] = parts.map(({ q }, k) => [q[0], feet[k] - 0.5, q[1], q[2], tops[k], q[3]]);
  // The climb: a run at the first tier's face, onto its middle; a run or a leap onto each next.
  const legs = parts.map(({ a0, a1 }, k) => {
    const [x, z] = at((a0 + a1) / 2, 0);
    if (k === 2 && ledge) {
      return leap(at(a0 - TERRACE.off, 0), [x, z], tops[k], { land: true });
    }
    return go(x, z, tops[k]);
  });
  const [fx, fz] = at(0.5, 0);
  return { blocks, quads: [run, ...parts.map(p => p.q)], from: [fx, gy(fx, fz), fz], legs };
};
