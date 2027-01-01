// The streets underfoot: asphalt whose tone wanders, patched and scorched, its worn paint, kerbs of granite,
// slabs on the pavements, manholes, drains, puddles. Laid on the ground's brushes, millimetres apart.
import { GROUND, ROADS, ROAD_LOW } from '../../../shared/revolt/data';
import { chance } from '../../fort/stuff';
import { ARCH } from '../../highline/surface/ids';
import type { Vec3 } from '../../mesh';
import { lid, ring, swept } from '../../shape/rounded';
import { sheet } from '../../shape/sheet';
import { laid, run, slab } from '../../yard/kit';
import type { Ink } from '../../yard/kit';
import { CHROME, LIGHT, blend, clamp01, mottle, paint } from '../kit';
import type { Rgb, Site } from '../kit';
import { CROSSINGS, IRON, LINES, PUDDLES, SCORCHED, WHITE, YELLOW } from './data';

/** How black a fire left the ground at (x, z): 0 to 1, its edge torn. */
export const scorch = (x: number, z: number) =>
  Math.max(
    0,
    ...SCORCHED.map(([a, b, r]) => {
      const d = Math.hypot(x - a, z - b) / r;
      return clamp01((1.15 - d + 0.5 * (mottle([x, 0, z], 0.55, 5) - 0.5)) * 1.8);
    }),
  );

/** The asphalt's own colour at a place: grey, older and newer patches, oil down the lanes' middles, soot. */
const tar = ([x, , z]: Vec3): Rgb => {
  const big = mottle([x, 0, z], 2.6, 2);
  const fine = mottle([x, 0, z], 0.22, 7);
  const k = 0.088 + 0.055 * big + 0.036 * fine;
  // Squares cut open and filled again, blacker.
  const cut = chance(Math.floor(x / 2.7), Math.floor(z / 4.1), 31) > 0.86 ? 0.66 : 1;
  const wet = 1 - 0.35 * clamp01(big * 3 - 1.7);
  const c: Rgb = [k * cut * wet, k * cut * wet * 1.02, k * cut * wet * 1.08];
  return blend(c, [0.006, 0.0055, 0.005], scorch(x, z) * 0.9);
};

/** A floor of small cells, each corner in its own colour. */
const floor = (k: Ink, x0: number, x1: number, z0: number, z1: number, y: number, cell: number) => {
  const [n, m] = [Math.ceil((x1 - x0) / cell), Math.ceil((z1 - z0) / cell)];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) {
      const [a, b] = [x0 + ((x1 - x0) * i) / n, x0 + ((x1 - x0) * (i + 1)) / n];
      const [c, d] = [z0 + ((z1 - z0) * j) / m, z0 + ((z1 - z0) * (j + 1)) / m];
      laid(
        k,
        [
          [a, c],
          [b, c],
          [b, d],
          [a, d],
        ],
        y,
      );
    }
  }
};

/** A stroke of road paint broken by wear: short pieces, some gone, their ends uneven. */
const stroke = (k: Ink, x0: number, x1: number, z0: number, z1: number, y: number, worn = 0.16) => {
  const long = x1 - x0 > z1 - z0;
  const l = long ? x1 - x0 : z1 - z0;
  const n = Math.max(1, Math.round(l / 0.28));
  for (let i = 0; i < n; i++) {
    const [a, b] = [(l * i) / n, (l * (i + 1)) / n];
    const mx = long ? x0 + a : x0;
    const mz = long ? z0 : z0 + a;
    if (mottle([mx, 0, mz], 0.7, 21) < 0.34 + worn * 0.4 || scorch(mx, mz) > 0.35) {
      continue;
    }
    const e = (q: number) => 0.022 * (chance(mx, mz, q) - 0.5);
    laid(
      k,
      long
        ? [
            [x0 + a, z0 + e(1)],
            [x0 + b, z0 + e(2)],
            [x0 + b, z1 + e(3)],
            [x0 + a, z1 + e(4)],
          ]
        : [
            [x0 + e(1), z0 + a],
            [x1 + e(2), z0 + a],
            [x1 + e(3), z0 + b],
            [x0 + e(4), z0 + b],
          ],
      y,
    );
  }
};

/** An uneven round patch: a puddle. */
const blob = (x: number, z: number, a: number, b: number, seed: number, grow = 1) =>
  Array.from({ length: 40 }, (_, i) => {
    const t = (2 * Math.PI * i) / 40;
    const r =
      grow *
      (0.82 +
        0.16 * Math.sin(t * 2 + seed) +
        0.07 * Math.sin(t * 5 + seed * 3) +
        0.03 * Math.sin(t * 9 + seed));
    return [x + a * r * Math.cos(t), z + b * r * Math.sin(t)] as const;
  });

const onRoad = (x: number, z: number) =>
  ROADS.some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1);

/** A cast iron cover in its frame, ribbed; a drain's a grating by the kerb. */
const iron = (s: Site, x: number, z: number, drain: boolean) => {
  const y = (onRoad(x, z) ? ROAD_LOW : 0) + 0.004;
  const cast = paint(s.out, [0.075, 0.074, 0.072], CHROME);
  const rim = paint(s.out, [0.03, 0.03, 0.03]);
  if (drain) {
    laid(
      paint(s.out, [0.004, 0.004, 0.004]),
      [
        [x - 0.2, z - 0.42],
        [x + 0.2, z - 0.42],
        [x + 0.2, z + 0.42],
        [x - 0.2, z + 0.42],
      ],
      y,
    );
    for (let i = 0; i <= 8; i++) {
      slab(
        cast,
        [x - 0.2, y, z - 0.4 + i * 0.1 - 0.018],
        [x + 0.2, y + 0.012, z - 0.4 + i * 0.1 + 0.018],
        0.006,
      );
    }
    return;
  }
  lid(
    rim,
    ring(x, z, 0.46, 20)
      .slice(0, -1)
      .map(p => [p[0], p[1]]),
    y,
  );
  lid(
    cast,
    ring(x, z, 0.4, 20)
      .slice(0, -1)
      .map(p => [p[0], p[1]]),
    y + 0.004,
  );
  for (const r of [0.33, 0.22, 0.1]) {
    swept(cast, ring(x, z, r, 18), [
      [0.02, y + 0.004],
      [0.012, y + 0.012],
      [-0.012, y + 0.012],
      [-0.02, y + 0.004],
    ]);
  }
};

/** Kerb stones along a line, each its own block with a round nose toward the road. */
const kerb = (k: Ink, axis: 0 | 2, at: number, side: 1 | -1, s0: number, s1: number) => {
  for (let a = s0; a < s1 - 0.05; a += 1) {
    const b = Math.min(s1, a + 1);
    // Here and there one was torn up and thrown.
    if (chance(at, a, 3) > 0.94) {
      continue;
    }
    run(
      k,
      [
        [at + side * 0.2, ROAD_LOW],
        [at - side * 0.012, ROAD_LOW],
        [at - side * 0.008, -0.03],
        [at + side * 0.03, 0.004],
        [at + side * 0.2, 0.006],
      ],
      axis,
      a + 0.006,
      b - 0.006,
      0.01,
    );
  }
};

export const ground = (s: Site) => {
  const road = paint(s.out, tar);
  const [avenue, south] = ROADS;
  floor(road, avenue[0], avenue[1], avenue[2], avenue[3], ROAD_LOW + 0.001, 0.62);
  floor(road, south[0], south[1], south[2], south[3], ROAD_LOW + 0.001, 0.62);
  // The pavements' slabs, the square's darker; what a fire blackened on them.
  const slabs = s.of(ARCH.ROOF, 'terrace', 0.72);
  const plaza = s.of(ARCH.PODIUM, 'east', 0.8);
  GROUND.slice(1).forEach(([x0, x1, , , z0, z1]) =>
    laid(
      slabs,
      [
        [x0, z0],
        [x1, z0],
        [x1, z1],
        [x0, z1],
      ],
      0.002,
    ),
  );
  laid(
    plaza,
    [
      [-12, -6],
      [12, -6],
      [12, 13.5],
      [-12, 13.5],
    ],
    0.004,
  );
  // The garrison's forecourt, in granite.
  laid(
    s.of(ARCH.PODIUM, 'hall', 0.85),
    [
      [-14, 25.3],
      [14, 25.3],
      [14, 44],
      [-14, 44],
    ],
    0.004,
  );
  // Soot on the slabs, blacker by degrees toward the middle of what burnt.
  SCORCHED.forEach(([x, z, r], i) => {
    if (!onRoad(x, z)) {
      const edge = blob(x, z, r, r * 0.88, i * 2.1);
      const soot = paint(s.out, ([p, , q]) => {
        const k = 0.022 + 0.17 * clamp01((Math.hypot(p - x, q - z) / r - 0.15) * 1.25) ** 1.5;
        return [k, k * 0.95, k * 0.87];
      });
      sheet(soot, 40, 9, (n, j) => {
        const [p, q] = edge[n % 40];
        return [x + ((p - x) * j) / 9, 0.008, z + ((q - z) * j) / 9];
      });
    }
  });
  const stone = s.of(ARCH.PODIUM, 'hall', 1);
  kerb(stone, 2, avenue[0], -1, avenue[2], avenue[3]);
  kerb(stone, 2, avenue[1], 1, avenue[2], south[2]);
  kerb(stone, 0, south[2], -1, avenue[1], south[1]);
  kerb(stone, 0, south[3], 1, avenue[0], south[1]);
  const [white, yellow] = [paint(s.out, WHITE), paint(s.out, YELLOW)];
  const y = ROAD_LOW + 0.005;
  for (const [x0, x1, z0, z1, dash, gap, gold] of LINES) {
    const long = x1 - x0 > z1 - z0;
    const [a, b] = long ? [x0, x1] : [z0, z1];
    for (let q = a; q < b; q += dash + gap) {
      const e = Math.min(b, q + dash);
      const k = gold ? yellow : white;
      if (long) {
        stroke(k, q, e, z0, z1, y);
      } else {
        stroke(k, x0, x1, q, e, y);
      }
    }
  }
  for (const [x0, x1, z0, z1, axis] of CROSSINGS) {
    const [a, b] = axis === 2 ? [x0, x1] : [z0, z1];
    for (let q = a + 0.15; q + 0.4 < b; q += 0.85) {
      if (axis === 2) {
        stroke(white, q, q + 0.42, z0, z1, y + 0.001, 0.5);
      } else {
        stroke(white, x0, x1, q, q + 0.42, y + 0.001, 0.5);
      }
    }
  }
  for (const [x, z, drain] of IRON) {
    iron(s, x, z, !!drain);
  }
  // Water: the slab darkened round it, then a skin in which the sky and the towers' windows blur.
  const damp = (low: boolean) => paint(s.out, low ? [0.06, 0.06, 0.064] : [0.17, 0.162, 0.15]);
  const [wetRoad, wetWalk] = [damp(true), damp(false)];
  const water = paint(
    s.out,
    ([x, , z]) => {
      const warm = clamp01((mottle([x, 0, z * 0.35], 0.5, 61) - 0.52) * 3.2);
      const cold = clamp01((mottle([x * 0.4, 0, z], 0.6, 83) - 0.56) * 3);
      return [
        0.022 + 0.3 * warm + 0.02 * cold,
        0.026 + 0.17 * warm + 0.045 * cold,
        0.038 + 0.05 * warm + 0.06 * cold,
      ];
    },
    LIGHT,
  );
  PUDDLES.forEach(([x, z, a, b], i) => {
    const wet = onRoad(x, z);
    const low = wet ? ROAD_LOW : 0;
    laid(wet ? wetRoad : wetWalk, blob(x, z, a, b, i, 1.14), low + 0.008);
    const edge = blob(x, z, a, b, i);
    sheet(water, 40, 8, (n, j) => {
      const [p, q] = edge[n % 40];
      return [x + ((p - x) * j) / 8, low + 0.011, z + ((q - z) * j) / 8];
    });
  });
};
