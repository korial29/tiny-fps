// Landfall's scenery (docs/BEACH.md): the sand, the sea and the horizon, drawn once. The sand is
// the map's relief, triangle for triangle, carried on past its lattice in every direction; the sea
// is a level sheet over it whose vertices know how deep the bed is under them, and the shader does
// the rest (water.ts SKY, WATER, GRAIN, WET, compiled only into Landfall's program). No DOM.
import { FRAME, HULL, ZED } from '../../shared/beach';
import { ground, raise } from '../../shared/relief';
import { clamp } from '../../shared/maths/clamp';
import { hash } from '../../shared/maths/hash';
import { noise } from '../../shared/maths/noise';
import type { World, WorldDef } from '../../shared/world';
import { basis, dress, place, smooth, unit } from '../mesh';
import {
  DEEP,
  FALL,
  ISLE,
  ISLE_HIGH,
  ISLE_LEAN,
  ISLE_OFF,
  ISLE_STEPS,
  ISLE_WIDE,
  LITTER,
  LUMPS,
  PALE,
  RINGS,
  LIFT,
  SAND,
  TURF_BAND,
  SEA,
  STREWN,
} from './data';

/** An island far out to sea, a ridge the haze turns blue: one sheet from the water up to its crest, facing the beach. */
export const isle = (o: number[]) => {
  const [n, x, z, w] = [ISLE_STEPS, FRAME.sea - ISLE_OFF, ZED / 2, ISLE_WIDE];
  const top = (k: number) => {
    const u = k / n;
    return ISLE_HIGH * (4 * u * (1 - u)) ** 0.7 * (0.45 + 0.75 * noise(u * 5, 3, 9));
  };
  const at = (m: number, up: number) => [
    x - ISLE_LEAN * up,
    up ? top(m) : FRAME.water - 1,
    z + (m / n - 0.5) * w,
    0.6,
    0.8,
    0,
    ISLE[0],
    ISLE[1],
    -1,
    ISLE[2],
  ];
  for (let k = 0; k < n; k++) {
    o.push(
      ...at(k, 0),
      ...at(k + 1, 0),
      ...at(k + 1, 1),
      ...at(k, 0),
      ...at(k + 1, 1),
      ...at(k, 1),
    );
  }
};

/** A charred lump, to be squashed: what the fire left of the ship's skin and of the driftwood, strewn along the track. */
const LUMP = dress(
  smooth(
    [
      [0, -1],
      [1, 0],
      [0, 1],
    ],
    4,
  ),
  [1, 1, 1],
);
/**
 * The lumps on the ground `gy`: from the waterline to the nose's end, most of them near the line,
 * none under a section of the hull.
 */
const lumps = (o: number[], gy: (x: number, z: number) => number) => {
  const [x0, x1] = [FRAME.shore + 4, HULL.sections[2][1]];
  for (let i = 0; i < LUMPS; i++) {
    const h = (k: number) => hash(i, k, 31);
    const [x, d] = [x0 + (x1 - x0) * h(1), 3 + (STREWN - 3) * h(2) * h(2)];
    if (d < HULL.r + 1.5 && HULL.sections.some(([a, b]) => x > a && x < b)) {
      continue;
    }
    const [z, w, t] = [
      ZED / 2 + (h(3) < 0.5 ? d : -d),
      0.12 + 0.3 * h(4) * h(4),
      0.03 + 0.04 * h(5),
    ];
    place(
      o,
      LUMP,
      [x, gy(x, z) + 0.2 * w, z],
      basis(7 * h(5), 0),
      [0, 0, 0],
      [w * (0.6 + h(6)), 0.7 * w, w],
      [t, t, t],
    );
  }
};

/**
 * A level square of the sand over a roof, from x0, z0 to x1, z1, cut round the hatch: the strips of
 * it outside the hatch, each two triangles with the vertex `v`'s height, normal and paint.
 */
const around = (o: number[], v: number[], [x0, z0, x1, z1]: number[], [a, b, c, d]: number[]) => {
  const strips =
    a >= x1 || c <= x0 || b >= z1 || d <= z0
      ? [[x0, z0, x1, z1]]
      : [
          [x0, z0, a, z1],
          [c, z0, x1, z1],
          [Math.max(a, x0), z0, Math.min(c, x1), b],
          [Math.max(a, x0), d, Math.min(c, x1), z1],
        ];
  for (const [u0, w0, u1, w1] of strips) {
    if (u1 > u0 && w1 > w0) {
      const at = (x: number, z: number) => [x, v[1], z, ...v.slice(3)];
      const [p, q, s, t] = [at(u0, w0), at(u1, w0), at(u1, w1), at(u0, w1)];
      o.push(...p, ...s, ...q, ...p, ...t, ...s);
    }
  }
};

/** The bare sand's tone at (x, z): paler and darker in patches of ten metres; litter from the first trees on (a cove's own line: the landing's hill). */
export const sandTone = (def: WorldDef, x: number, z: number): number[] => {
  // A generated beach's palette (WorldDef.cove), else the hand-made map's sand.
  const [pale, litter] = def.cove?.sand ?? [PALE, LITTER];
  const k = 0.92 + 0.16 * noise(x / 11, z / 11, 5);
  const t = clamp((x - (def.cove?.litter ?? FRAME.trees + 2)) / 14, 0, 1);
  return pale.map((v, m) => (v + (litter[m] - v) * t) * k);
};

const made = new WeakMap<WorldDef, [number[], number[]]>();

/**
 * The sand's and the sea's vertices. The lines of the relief's lattice go on past it as RINGS, so
 * one grid carries both with no seam: inside the lattice each square is split as ground() splits
 * it, on the nodes' own heights, so feet neither sink nor float. Past it the edge's heights go on,
 * falling toward the open sea. Without a relief the map's slab is the beach: the sand is a level
 * sheet just under its top, to the same distance, and the bed a guess from FRAME.
 */
const build = (def: WorldDef): [number[], number[]] => {
  const old = made.get(def);
  if (old) {
    return old;
  }
  const r = def.relief && raise(def.relief);
  const [x0, z0, cell, nx, nz] = r
    ? [r.x0, r.z0, r.cell, r.nx, r.nz]
    : [FRAME.sea, 0, 10, (FRAME.east - FRAME.sea) / 10 + 1, ZED / 10 + 1];
  const K = RINGS.length;
  const lines = (o: number, n: number) => [
    ...RINGS.map(d => o - d).reverse(),
    ...Array.from({ length: n }, (_, i) => o + i * cell),
    ...RINGS.map(d => o + (n - 1) * cell + d),
  ];
  const [xs, zs] = [lines(x0, nx), lines(z0, nz)];
  const [NX, NZ] = [xs.length, zs.length];
  /** The bed at each crossing of the lines. */
  const bed = new Float64Array(NX * NZ);
  for (let j = 0; j < NZ; j++) {
    for (let i = 0; i < NX; i++) {
      const [a, b] = [clamp(i - K, 0, nx - 1), clamp(j - K, 0, nz - 1)];
      const edge = r ? r.h[a + b * nx] : FRAME.water + (x0 + a * cell - FRAME.shore) * 0.1;
      bed[i + j * NX] = Math.max(edge - FALL * Math.max(x0 - xs[i], 0), DEEP);
    }
  }
  const at = (i: number, j: number) => bed[clamp(i, 0, NX - 1) + clamp(j, 0, NZ - 1) * NX];
  /** The sand's vertex at each crossing, and the sea's. */
  const sand: number[][] = [];
  const sea: number[][] = [];
  for (let j = 0; j < NZ; j++) {
    for (let i = 0; i < NX; i++) {
      const [x, z, h] = [xs[i], zs[j], at(i, j)];
      const [i0, i1] = [Math.max(i - 1, 0), Math.min(i + 1, NX - 1)];
      const [j0, j1] = [Math.max(j - 1, 0), Math.min(j + 1, NZ - 1)];
      const n = r
        ? unit([
            (at(i0, j) - at(i1, j)) / (xs[i1] - xs[i0]),
            1,
            (at(i, j0) - at(i, j1)) / (zs[j1] - zs[j0]),
          ])
        : [0, 1, 0];
      const c = sandTone(def, x, z);
      // A cove's grass over its sand (WorldDef.cove.turf: the landing's dune's patches at its top),
      // its share on the sand's layer: the shader paints it (turf.ts).
      const turf = def.cove?.turf;
      const g = turf && r ? turf.at(x, z) : 0;
      sand.push([x, r ? h : FRAME.water - 0.02, z, ...n, c[0], c[1], SAND + TURF_BAND * g, c[2]]);
      sea.push([x, FRAME.water + LIFT, z, 0, 1, 0, FRAME.water + LIFT - h, 0, SEA, 0]);
    }
  }
  const out: [number[], number[]] = [[], []];
  const hole = r?.hole ?? [0, 0, 0, 0];
  // A hole with a roof flush with the ground over it, but at its hatch: Landfall's bunker.
  const hatch = def.station?.hatch;
  for (let j = 0; j < NZ - 1; j++) {
    for (let i = 0; i < NX - 1; i++) {
      const [p, q, s, t] = [i + j * NX, i + 1 + j * NX, i + 1 + (j + 1) * NX, i + (j + 1) * NX];
      // Not in the relief's hole: the brushes are the floor there.
      const holed =
        xs[i] >= hole[0] && xs[i + 1] <= hole[2] && zs[j] >= hole[1] && zs[j + 1] <= hole[3];
      if (!holed) {
        out[0].push(...sand[p], ...sand[s], ...sand[q], ...sand[p], ...sand[t], ...sand[s]);
      } else if (hatch) {
        around(out[0], sand[p], [xs[i], zs[j], xs[i + 1], zs[j + 1]], hatch);
      }
      // The sea wherever a corner of the bed is under its sheet.
      if (Math.min(bed[p], bed[q], bed[s], bed[t]) < FRAME.water + LIFT) {
        out[1].push(...sea[p], ...sea[s], ...sea[q], ...sea[p], ...sea[t], ...sea[s]);
      }
    }
  }
  isle(out[0]);
  // The charred lumps along the hull's track: none on a generated beach, which has no wreck.
  if (r && !def.cove) {
    const w = { relief: r } as World;
    lumps(out[0], (x, z) => ground(w, x, z));
  }
  made.set(def, out);
  return out;
};

/** The sand and the far island, in the renderer's format. */
export const shore = (def: WorldDef): number[] => build(def)[0];

/** The sea, in the renderer's format: drawn after everything that stands in it, blended (render.ts). */
export const lagoon = (def: WorldDef): number[] => build(def)[1];
