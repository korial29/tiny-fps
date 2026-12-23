// Tranquility's cover on an open map: each kind's footprint for the plan and the boxes the bodies and
// the shots meet; the client draws the base's gear and the rocks over them
// (client/moonscape/open/clumps.ts), within a hand's breadth. Every box is `sheer` and `slick`, as
// Highline's (../highline/clumps.ts): nobody climbs on it, so the bots' mesh makes no hop of it,
// whatever half gravity lets a jump reach. Heights over the floor, metres. No DOM, no Node API.
import { TEX } from '../../../types';
import type { Brush } from '../../../world';
import { STACK } from '../types';
import type { Clump, ClumpKind, Vec3 } from '../types';
import { FOOTING, GROUND } from './data';

export const CLUMPS: readonly ClumpKind[] = [
  { k: 'hab', size: [11, 5], tall: true, weight: 2 },
  { k: 'crag', size: [7, 5], tall: true, weight: 3 },
  { k: 'cargo', size: [8, 3], tall: true, weight: 2 },
  { k: 'tank', size: [8, 4], tall: true, weight: 2 },
  { k: 'drill', size: [6, 5], tall: true, weight: 1 },
  { k: 'dish', size: [5, 5], tall: true, weight: 1 },
  { k: 'solar', size: [9, 3], tall: false, weight: 3 },
  { k: 'bank', size: [8, 2], tall: false, weight: 3 },
  { k: 'stones', size: [5, 3], tall: false, weight: 3 },
  { k: 'crates', size: [4, 3], tall: false, weight: 2 },
];

type Part = [lo: Vec3, hi: Vec3];

/** The module's half-width and its height, and the shoulder its vault springs from. */
export const HAB = { in: 0.4, high: 3.3, spring: 1.5 };
/** The lying tank's radius and its axis' height. */
export const TANK = { r: 1.35, y: 1.95 };
/** The drill's deck, its derrick's half-side, its place along and its height. */
export const DRILL = { deck: 1.1, half: 1.05, at: 0.42, high: 7.5 };
/** The panels' low and high edges. */
export const SOLAR = [0.55, 1.3] as const;

/** A kind's boxes, its long side L along x, D across. */
const PARTS: Record<string, (L: number, D: number) => Part[]> = {
  [STACK]: (L, D) => [
    [
      [0.8, FOOTING - GROUND, 0.8],
      [L - 0.8, 2, D - 0.8],
    ],
    [
      [2, 2, 2],
      [L - 2, 4, D - 2],
    ],
  ],
  hab: (L, D) => [
    [
      [0.2, 0, HAB.in],
      [L - 0.2, 2.3, D - HAB.in],
    ],
    [
      [0.5, 2.3, 1.1],
      [L - 0.5, HAB.high, D - 1.1],
    ],
  ],
  crag: (L, D) => [
    [
      [0.5, 0, 0.5],
      [L - 2.7, 2.2, D - 0.5],
    ],
    [
      [1, 2.2, 1],
      [L - 3.3, 3.3, D - 1],
    ],
    [
      [L - 2.7, 0, 1.2],
      [L - 0.4, 1.6, D - 0.6],
    ],
  ],
  cargo: (L, D) => [
    [
      [0, 0, 0.1],
      [L, 2.9, D - 0.1],
    ],
  ],
  tank: (L, D) => [
    [
      [0.3, 0, D / 2 - TANK.r],
      [L - 0.3, TANK.y + TANK.r - 0.25, D / 2 + TANK.r],
    ],
  ],
  drill: (L, D) => [
    [
      [0, 0, 0.2],
      [L, DRILL.deck, D - 0.2],
    ],
    [
      [L * DRILL.at - DRILL.half, DRILL.deck, D / 2 - DRILL.half],
      [L * DRILL.at + DRILL.half, DRILL.high, D / 2 + DRILL.half],
    ],
    [
      [L - 1.7, DRILL.deck, 0.7],
      [L - 0.3, 2.3, D - 0.7],
    ],
  ],
  dish: (L, D) => [
    [
      [0.9, 0, 0.9],
      [L - 0.9, 2, D - 0.9],
    ],
    [
      [0.7, 2, 0.7],
      [L - 0.7, 4.4, D - 0.7],
    ],
  ],
  solar: (L, D) => [
    [
      [0.1, 0, 0.3],
      [L - 0.1, 1.2, D - 0.3],
    ],
  ],
  bank: (L, D) => [
    [
      [0.1, 0, 0.35],
      [L - 0.1, 1.2, D - 0.35],
    ],
  ],
  stones: (L, D) => [
    [
      [0.2, 0, 0.3],
      [2.8, 1.25, D - 0.3],
    ],
    [
      [2.8, 0, 0.6],
      [L - 0.2, 0.85, D - 0.2],
    ],
  ],
  crates: (L, D) => [
    [
      [0.1, 0, 0.1],
      [2, 1.3, 2],
    ],
    [
      [2.15, 0, 0.6],
      [L - 0.1, 1, D - 0.1],
    ],
  ],
};

/** What a shot at a kind throws: rock's dust, else steel's sparks. */
const ROCKY = new Set([STACK, 'crag', 'stones', 'bank']);

/** A clump's boxes on the floor at `y`. */
export const clumpBrushes = ({ k, q }: Clump, y: number): Brush[] => {
  const [w, d] = [q[2] - q[0], q[3] - q[1]];
  const at = ([a, h, b]: Vec3): Vec3 =>
    w >= d ? [q[0] + a, y + h, q[1] + b] : [q[0] + b, y + h, q[1] + a];
  const tex = ROCKY.has(k) ? TEX.ROCK : TEX.METAL;
  return PARTS[k](Math.max(w, d), Math.min(w, d)).map(([lo, hi]): Brush => ({
    min: at(lo),
    max: at(hi),
    top: tex,
    side: tex,
    ghost: true,
    sheer: true,
    slick: true,
  }));
};
