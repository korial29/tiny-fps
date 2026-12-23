// Landfall's cover on an open map: each kind's footprint for the plan and the boxes the bodies and
// the shots meet; the client draws the ruins, the rocks and the camp's gear over them
// (client/landfall/open/clumps.ts), within a hand's breadth. Every box is `sheer` and `slick`, as
// Highline's (../highline/clumps.ts): nobody climbs on it, so the bots' mesh makes no hop of it.
// Heights over the floor, metres. No DOM, no Node API.
import { TEX } from '../../../types';
import type { Brush } from '../../../world';
import type { Draw } from '../../random';
import { room } from '../clumps';
import { each, turned } from '../raster';
import { SOLID, STACK, SURF } from '../types';
import type { Clump, ClumpKind, Laid, Rect, Vec3 } from '../types';
import { FOOTING, GAP, GROVES } from './data';

export const CLUMPS: readonly ClumpKind[] = [
  { k: 'ruin', size: [9, 3], tall: true, weight: 3 },
  { k: 'crag', size: [7, 5], tall: true, weight: 3 },
  { k: 'hut', size: [8, 5], tall: true, weight: 2 },
  { k: 'altar', size: [8, 8], tall: true, weight: 1 },
  { k: 'stela', size: [5, 3], tall: true, weight: 2 },
  { k: 'wall', size: [8, 2], tall: false, weight: 3 },
  { k: 'log', size: [8, 2], tall: false, weight: 2 },
  { k: 'canoe', size: [7, 2], tall: false, weight: 1 },
  { k: 'stones', size: [5, 3], tall: false, weight: 3 },
  { k: 'crates', size: [4, 3], tall: false, weight: 2 },
];
/** A palm grove's kind: at the clearing's edge only (sow()), never drawn with the others. */
export const GROVE = 'grove';
/** Its side, its bank's height, and its trunks: across, along and half a trunk's width; what of a trunk stops a shot. */
export const GROVE_SIDE = 4;
export const GROVE_BANK = 1.1;
export const TRUNKS = [
  [1.15, 1.2, 0.27],
  [2.9, 1.55, 0.25],
  [1.85, 2.95, 0.26],
];
const TRUNK_HIGH = 7;

type Part = [lo: Vec3, hi: Vec3];

/** The altar's tiers: how far in and how high each goes; its stair is drawn within them. */
export const TIERS: [inset: number, top: number][] = [
  [0.2, 1.3],
  [1.3, 2.6],
  [2.4, 3.9],
];
/** The hut's posts in from its footprint, its eaves and its ridge. */
export const HUT = { in: 0.6, eaves: 2.3, ridge: 4.6 };
/** The stela's plinth, its slab's half-width and its height. */
export const STELA = { plinth: 0.55, half: 0.95, thick: 0.4, high: 3.7 };
/** The log's radius: it lies on the sand, a little sunk. */
export const LOG = { r: 0.68, y: 0.6 };

/** A kind's boxes, its long side L along x, D across. */
const PARTS: Record<string, (L: number, D: number) => Part[]> = {
  [STACK]: (L, D) => [
    [
      [0.8, -FOOTING, 0.8],
      [L - 0.8, 1.4, D - 0.8],
    ],
    [
      [1.8, 1.4, 1.8],
      [L - 1.8, 2.6, D - 1.8],
    ],
  ],
  ruin: (L, D) => [
    [
      [0.1, 0, 0.5],
      [L * 0.62, 3.1, D - 0.5],
    ],
    [
      [L * 0.62, 0, 0.5],
      [L - 0.1, 1.5, D - 0.5],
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
  hut: (L, D) => [
    [
      [HUT.in, 0, HUT.in],
      [L - HUT.in, HUT.eaves, D - HUT.in],
    ],
    [
      [1.3, HUT.eaves, 1.4],
      [L - 1.3, 3.6, D - 1.4],
    ],
  ],
  altar: (L, D) =>
    TIERS.map(([d, top], i): Part => [
      [d, i ? TIERS[i - 1][1] : 0, d],
      [L - d, top, D - d],
    ]),
  stela: (L, D) => [
    [
      [0.2, 0, 0.3],
      [L - 0.2, STELA.plinth, D - 0.3],
    ],
    [
      [L / 2 - STELA.half, STELA.plinth, D / 2 - STELA.thick],
      [L / 2 + STELA.half, STELA.high, D / 2 + STELA.thick],
    ],
    [
      [0.5, STELA.plinth, D / 2 - 0.5],
      [1.5, 1.7, D / 2 + 0.5],
    ],
    [
      [L - 1.5, STELA.plinth, D / 2 - 0.5],
      [L - 0.5, 1.7, D / 2 + 0.5],
    ],
  ],
  wall: (L, D) => [
    [
      [0.1, 0, 0.35],
      [L - 0.1, 1.2, D - 0.35],
    ],
  ],
  log: (L, D) => [
    [
      [0.2, 0, D / 2 - LOG.r],
      [L - 0.2, LOG.y + LOG.r - 0.08, D / 2 + LOG.r],
    ],
  ],
  canoe: (L, D) => [
    [
      [0.3, 0, 0.35],
      [L - 0.3, 1.15, D - 0.35],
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
  [GROVE]: (L, D) => [
    [
      [0.3, 0, 0.3],
      [L - 0.3, GROVE_BANK, D - 0.3],
    ],
    ...TRUNKS.map(([x, z, r]): Part => [
      [x - r, GROVE_BANK, z - r],
      [x + r, TRUNK_HIGH, z + r],
    ]),
  ],
};

/** What a shot at a kind throws: wood's splinters, else stone's dust. */
const WOODEN = new Set(['hut', 'log', 'canoe', 'crates']);

/** Whether a clump lies along x, as it is built; else it is turned a quarter: its x across. */
export const along = ({ q }: Clump): boolean => q[2] - q[0] >= q[3] - q[1];

/** A clump's boxes on the floor at `y`. */
export const clumpBrushes = (c: Clump, y: number): Brush[] => {
  const { k, q } = c;
  const [w, d] = [q[2] - q[0], q[3] - q[1]];
  const at = ([a, h, b]: Vec3): Vec3 =>
    along(c) ? [q[0] + a, y + h, q[1] + b] : [q[0] + b, y + h, q[1] + a];
  const tex = WOODEN.has(k) ? TEX.WOOD : TEX.ROCK;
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

/** The groves (Setting.sow), before the other clumps: pairs of them along the clearing's edge, GAP clear of it. */
export const sow = (d: Draw, plan: Laid): void => {
  const { w, l, raster } = plan;
  // Nothing stands on a bridge: stone and trunks on planks, and half on the sand.
  raster.surf.forEach((v, i) => {
    if (v === SURF.BRIDGE) {
      raster.kept[i] = 1;
    }
  });
  const aim = 2 * d.int(GROVES.pairs);
  const own = plan.clumps.length;
  const s = GROVE_SIDE;
  for (let t = 0; t < GROVES.tries && plan.clumps.length - own < aim; t++) {
    const x = d.int([GAP, GROVES.in]);
    const x0 = d.chance(0.5) ? x : w - x - s;
    const z0 = d.int([GAP, Math.floor(l / 2) - s]);
    const q: Rect = [x0, z0, x0 + s, z0 + s];
    const twin = turned(w, l, q);
    if (!room(plan, q, GAP) || !room(plan, twin, GAP) || Math.abs(twin[1] - q[1]) < s + GAP) {
      continue;
    }
    for (const p of [q, twin]) {
      plan.clumps.push({
        k: GROVE,
        q: p,
        h: raster.h[p[0] + p[1] * w],
        tall: false,
      } satisfies Clump);
      each(raster, p, i => (raster.solid[i] = SOLID.LOW));
    }
  }
};
