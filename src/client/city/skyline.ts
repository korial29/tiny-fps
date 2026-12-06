// The city round the roofs: towers standing in the blocks of the street grid, from a fixed seed. They
// are only drawn (the renderer adds them to its own copy of the world), never built into the physics
// grid. Glass or concrete facades, some with a coloured cap; the near blocks are low, the far ones tall
// enough to rise out of the haze. Lawns in the lots with no tower, and round some towers.
import { TEX } from '../../shared/types';
import type { Brush, WorldDef } from '../../shared/world';
import { dress, place, segment, smooth } from '../mesh';
import type { Vec3 } from '../mesh';
import { FAR, MARKS, ROAD, SCALE, STREET, grid, scale } from './street';
import { hash } from '../../shared/maths/hash';

const SEED = 8;
/** The side of a tower's lot, metres: a block is cut into lots about this big. */
const LOT = 40;
/** Blocks nearer than NEAR to the play area, metres, are the low ones; nearer than CLOSE, lower than its lowest roof. */
const NEAR = 130;
const CLOSE = 60;
/** Caps colours: warm orange, sky blue, signal red, green. They colour the daylight on a near white paint. */
const CAPS = [
  [1, 0.45, 0.12],
  [0.2, 0.6, 1],
  [0.9, 0.15, 0.2],
  [0.25, 0.85, 0.55],
];
/** A lawn's green on the paint, and its height over the street: the lots with no tower, and some round one. */
const GRASS = [0.22, 0.5, 0.14];
const TURF = 0.3;
/** A park's lawn: the same green, its own tint so that trees() finds it. Whole blocks, and the near lots with no tower. */
const PARK = [...GRASS];

/** A lawn over a lot or a block, a paved walk of 2 m round it to the road's crossings: a park's unless `tint` says. */
const lawn = (x0: number, x1: number, z0: number, z1: number, tint = PARK): Brush => ({
  min: [x0 + 2, STREET, z0 + 2],
  max: [x1 - 2, STREET + TURF, z1 - 2],
  top: TEX.PAINT,
  side: TEX.PAINT,
  tint: tint as Brush['tint'],
});

/** The model's length along -z goes up. */
const UP: Vec3[] = [
  [1, 0, 0],
  [0, 0, 1],
  [0, 1, 0],
];

/**
 * A near tree, its foot at the origin, y up: the wood (a trunk, its leader, four limbs round it and
 * two twigs at the end of each) and the leaves, a clump at each twig's end and one on top, each its
 * own shade. Past SCALE a crown alone, coarse.
 */
const [WOOD, LEAF] = (() => {
  const [wood, leaf]: number[][] = [[], []];
  const tube = dress(
    smooth(
      [
        [1, 0],
        [0.6, 1],
      ],
      4,
    ),
    [0.3, 0.2, 0.12],
  );
  const blob = dress(
    smooth(
      [
        [0, -1],
        [1, 0],
        [0, 1],
      ],
      5,
    ),
    [1, 1, 1],
  );
  const twig = (a: Vec3, b: Vec3, r: number) => segment(wood, tube, a, b, [1, 0, 0], 1, r);
  const clump = (at: Vec3, r: number, i: number) =>
    place(leaf, blob, at, UP, [0, 0, 0], [r, r, r * 0.8], [1, 1 - (i % 3) * 0.1, 1]);
  /** The point `l` from `a` toward azimuth `t`, `e` from the vertical. */
  const to = (a: Vec3, t: number, e: number, l: number): Vec3 => [
    a[0] + Math.cos(t) * Math.sin(e) * l,
    a[1] + Math.cos(e) * l,
    a[2] + Math.sin(t) * Math.sin(e) * l,
  ];
  twig([0, 0, 0], [0, 7, 0], 0.5);
  twig([0, 7, 0], [0, 12.5, 0], 0.3);
  clump([0, 13.2, 0], 3.6, 0);
  for (let i = 0; i < 4; i++) {
    const [base, t] = [[0, 4.5 + i * 0.8, 0] as Vec3, i * 1.9 + 0.4];
    const end = to(base, t, 0.85, 4.6);
    twig(base, end, 0.26);
    for (const s of [-0.6, 0.6]) {
      const tip = to(end, t + s, 0.6, 2.6);
      twig(end, tip, 0.12);
      clump(tip, 2.9, i + s);
    }
  }
  return [wood, leaf];
})();
const CROWN = dress(
  smooth(
    [
      [0, 5],
      [3.6, 7],
      [5, 11],
      [3.3, 16],
      [0, 19],
    ],
    4,
  ),
  [1, 1, 1],
);
const LEAVES = [
  [0.17, 0.38, 0.11],
  [0.13, 0.3, 0.1],
  [0.24, 0.45, 0.13],
  [0.32, 0.43, 0.12],
];
/** The trees of the parks out to MARKS, every 11 m or so, of many sizes and greens: vertices, drawn once. */
export const trees = (def: WorldDef): number[] => {
  const out: number[] = [];
  const k = scale(def);
  for (const { min, max, tint } of skyline(def)) {
    for (let x = min[0] + 8; tint == PARK && x < max[0] - 6; x += 11) {
      for (let z = min[2] + 8; z < max[2] - 6; z += 11) {
        const r = (n: number) => hash(Math.round(x), Math.round(z), SEED + 40 + n);
        const at: [number, number, number] = [x + r(0) * 4 - 2, STREET + TURF, z + r(1) * 4 - 2];
        const [m, size] = [k(at[0], at[2]), 0.7 + r(2) * 0.6];
        const [c, n, green] = [
          Math.cos(r(5) * 7),
          Math.sin(r(5) * 7),
          LEAVES[Math.floor(r(4) * 4)],
        ];
        if (r(3) > 0.15 && m * SCALE < MARKS) {
          if (m > 1) {
            place(out, CROWN, at, UP, [0, 0, 0], size, green);
          } else {
            // Turned about the vertical, each its own way.
            const turn: Vec3[] = [
              [c, 0, n],
              [0, 1, 0],
              [n, 0, -c],
            ];
            place(out, WOOD, at, turn, [0, 0, 0], size);
            place(out, LEAF, at, turn, [0, 0, 0], size, green);
          }
        }
      }
    }
  }
  return out;
};

/** The towers of a world's skyline, in the blocks round its play area and out to the horizon; the same ones every time. */
export const skyline = (def: WorldDef): Brush[] => [...near(def), ...far(def)];

/**
 * The far towers, out to FAR: one to a block of the grid carried on past the marked roads, taller
 * further out, so that their tops rise out of the haze in fainter and fainter rows down to the
 * horizon and the city does not stop at the last road.
 */
const far = (def: WorldDef): Brush[] => {
  const { reach } = grid(def);
  const { box, xs, zs } = grid(def, FAR);
  const [cx, cz] = [(box[0] + box[1]) / 2, (box[2] + box[3]) / 2];
  const h = ROAD / 2;
  return xs.slice(1).flatMap((xb, i) =>
    zs.slice(1).flatMap((zb, j): Brush[] => {
      const r = (k: number) => hash(i, j, SEED + 20 + k);
      const [x0, x1, z0, z1] = [xs[i] + h, xb - h, zs[j] + h, zb - h];
      const d = Math.hypot((x0 + x1) / 2 - cx, (z0 + z1) / 2 - cz);
      if (d <= reach || d > FAR) {
        return [];
      }
      if (r(0) < 0.2) {
        return [lawn(x0, x1, z0, z1)];
      }
      const [w, e] = [(x1 - x0) * (0.05 + r(1) * 0.2), (z1 - z0) * (0.05 + r(2) * 0.2)];
      return [
        {
          min: [x0 + w, STREET, z0 + e],
          max: [x1 - w, -30 + r(3) ** 1.3 * (90 + 0.2 * (d - reach)), z1 - e],
          top: TEX.CONCRETE,
          side: [TEX.GLASS, TEX.STEEL, TEX.CONCRETE][+(r(4) > 0.6) + +(r(4) > 0.8)],
        },
      ];
    }),
  );
};

/** The near towers and lawns, in the blocks between the roads. */
const near = (def: WorldDef): Brush[] => {
  const { box, reach, xs, zs } = grid(def);
  const [cx, cz] = [(box[0] + box[1]) / 2, (box[2] + box[3]) / 2];
  const roof = Math.min(...def.brushes.map(b => b.max[1]));
  const h = ROAD / 2;
  return xs.slice(1).flatMap((xb, i) =>
    zs.slice(1).flatMap((zb, j) => {
      const [x0, x1, z0, z1] = [xs[i] + h, xb - h, zs[j] + h, zb - h];
      if (
        Math.hypot((x0 + x1) / 2 - cx, (z0 + z1) / 2 - cz) > reach ||
        (x0 < cx && cx < x1 && z0 < cz && cz < z1)
      ) {
        return [];
      }
      if (hash(i, j, SEED + 30) < 0.2) {
        return [lawn(x0, x1, z0, z1)];
      }
      const [nx, nz] = [x1 - x0, z1 - z0].map(n => Math.max(1, Math.round(n / LOT)));
      return Array.from({ length: nx * nz }, (_, lot): Brush[] => {
        const [u, v] = [lot % nx, Math.floor(lot / nx)];
        const r = (k: number) => hash(i * 16 + u, j * 16 + v, SEED + k);
        const [a0, b0] = [x0 + ((x1 - x0) * u) / nx, z0 + ((z1 - z0) * v) / nz];
        const [a1, b1] = [a0 + (x1 - x0) / nx, b0 + (z1 - z0) / nz];
        const [w, e] = [7 + r(3) * 7, 7 + r(4) * 7];
        const [x, z] = [(a0 + a1) / 2, (b0 + b1) / 2];
        const away = Math.hypot(
          Math.max(box[0] - x, x - box[1], 0),
          Math.max(box[2] - z, z - box[3], 0),
        );
        const top = away < NEAR ? -20 + r(5) * 30 : -5 + r(5) ** 1.5 * 100;
        const side = [TEX.GLASS, TEX.STEEL, TEX.CONCRETE][+(r(6) > 0.7) + +(r(6) > 0.85)];
        const tower: Brush = {
          min: [a0 + w, STREET, b0 + e],
          max: [a1 - w, away < CLOSE ? Math.min(top, roof - 6) : top, b1 - e],
          top: TEX.CONCRETE,
          side,
        };
        const cap = tower.max[1];
        const green = r(10) < 0.3 ? [lawn(a0, a1, b0, b1, GRASS)] : [];
        return r(0) > 0.75
          ? [lawn(a0, a1, b0, b1)]
          : r(7) < 0.35
            ? [
                ...green,
                tower,
                {
                  min: [x - (a1 - a0) / 6, cap, z - (b1 - b0) / 6],
                  max: [x + (a1 - a0) / 6, cap + 3 + r(8) * 3, z + (b1 - b0) / 6],
                  top: TEX.PAINT,
                  side: TEX.PAINT,
                  tint: CAPS[Math.floor(r(9) * CAPS.length)] as Brush['tint'],
                },
              ]
            : [...green, tower];
      }).flat();
    }),
  );
};
