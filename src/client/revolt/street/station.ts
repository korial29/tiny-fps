// The station hall north of the leader's tower: two aisles under brick vaults, a nave under one wide curve, round
// iron columns, a skylight broken over the relay. Its roofs are flat on top, where one runs: shared/revolt/data.ts's
// CANOPY and MARKET_POSTS.
import { MARKET, MARKET_POSTS, SLAB } from '../../../shared/revolt/data';
import { TEX } from '../../../shared/types';
import { ARCH } from '../../highline/surface/ids';
import type { Vec3 } from '../../mesh';
import { block, lid, ring, roundBox, swept, tube } from '../../shape/rounded';
import { sheet } from '../../shape/sheet';
import { facet, laid, rod, slab } from '../../yard/kit';
import type { Ink } from '../../yard/kit';
import { LACQUER, LIGHT, dice, mottle, paint, scale } from '../kit';
import type { Site } from '../kit';
import { worn } from '../shops/front';
import { ends, iron, gold, Z0, Z1, IN, OUT, HOLE, EDGE } from './ends';

const { aisle, nave } = MARKET;
/** A roof's rim: a gutter's swell under a pale edge, which a jump is judged on. */
const rim = (s: Site, x0: number, x1: number, top: number) => {
  const plan = roundBox(x0, x1, Z0, Z1, 0.28, 4);
  const under = top - SLAB;
  swept(iron(s, 3), plan, [
    [-0.12, under - 0.02],
    [0.02, under - 0.02],
    [0.03, under + 0.05],
    [0.1, under + 0.08],
    [0.13, top - 0.1],
    [0.1, top - 0.03],
    [0, top + 0.004],
  ]);
  swept(s.of(ARCH.WALL, 'hall', 1.25), plan, [
    [0.02, top + 0.005],
    [-EDGE, top + 0.005],
  ]);
};

/** Zinc laid in long trays over [x0, x1] by [z0, z1], a seam between two. */
const zinc = (s: Site, x0: number, x1: number, z0: number, z1: number, top: number, flip = 0) => {
  const n = Math.max(1, Math.round((x1 - x0) / 0.9));
  const w = (x1 - x0) / n;
  const seam = s.of(ARCH.STEEL, 'hall', 0.9);
  for (let i = 0; i < n; i++) {
    const a = x0 + i * w;
    laid(
      s.of(ARCH.STEEL, 'hall', 0.72 + 0.12 * ((i + flip) % 2)),
      [
        [a, z0],
        [a + w, z0],
        [a + w, z1],
        [a, z1],
      ],
      top + 0.003,
    );
    if (i && !s.coarse) {
      slab(seam, [a - 0.018, top, z0], [a + 0.018, top + 0.022, z1], 0.006);
    }
  }
};

const roofs = (s: Site) => {
  for (const e of [-1, 1]) {
    const [a, b] = e < 0 ? [-OUT, -IN] : [IN, OUT];
    rim(s, a, b, aisle);
    zinc(s, a + EDGE, b - EDGE, Z0 + EDGE, Z1 - EDGE, aisle);
  }
  rim(s, -IN, IN, nave);
  const [a, b] = [-IN + EDGE, IN - EDGE];
  const h = HOLE;
  zinc(s, a, -h.x - 0.2, Z0 + EDGE, Z1 - EDGE, nave);
  zinc(s, h.x + 0.2, b, Z0 + EDGE, Z1 - EDGE, nave);
  zinc(s, -h.x - 0.2, h.x + 0.2, Z0 + EDGE, h.z0 - 0.2, nave);
  zinc(s, -h.x - 0.2, h.x + 0.2, h.z1 + 0.2, Z1 - EDGE, nave);
  // The skylight's kerb, flush with the roof, pale like its other edges; what hangs from it.
  const pale = s.of(ARCH.WALL, 'hall', 1.25);
  const k = iron(s, 5);
  const low = nave - 0.52;
  const sides: readonly (readonly [Vec3, Vec3])[] = [
    [
      [-h.x - 0.2, low, h.z0 - 0.2],
      [-h.x + 0.05, nave - 0.02, h.z1 + 0.2],
    ],
    [
      [h.x - 0.05, low, h.z0 - 0.2],
      [h.x + 0.2, nave - 0.02, h.z1 + 0.2],
    ],
    [
      [-h.x, low, h.z0 - 0.2],
      [h.x, nave - 0.02, h.z0 + 0.05],
    ],
    [
      [-h.x, low, h.z1 - 0.05],
      [h.x, nave - 0.02, h.z1 + 0.2],
    ],
  ];
  for (const [p, q] of sides) {
    slab(k, p, q, 0.03);
    laid(
      pale,
      [
        [p[0], p[2]],
        [q[0], p[2]],
        [q[0], q[2]],
        [p[0], q[2]],
      ],
      nave + 0.005,
    );
  }
  const d = dice(613);
  const pane = paint(s.out, [0.3, 0.42, 0.42], LACQUER);
  const teeth = (at: (t: number, o: number) => Vec3, l: number) => {
    for (let t = 0.1; t < l - 0.1;) {
      const w = d(0.12, 0.4);
      if (d() > 0.35 && t + w < l) {
        facet(pane, [at(t, 0), at(t + w, 0), at(t + w * d(0.1, 0.9), d(0.08, 0.3))], [0, 99, -33]);
      }
      t += w;
    }
  };
  if (!s.coarse) {
    const y = nave - 0.12;
    teeth((t, o) => [-h.x + 0.05 + o, y, h.z0 + t], h.z1 - h.z0);
    teeth((t, o) => [h.x - 0.05 - o, y, h.z0 + t], h.z1 - h.z0);
    teeth((t, o) => [-h.x + t, y, h.z0 + 0.05 + o], h.x * 2);
    teeth((t, o) => [-h.x + t, y, h.z1 - 0.05 - o], h.x * 2);
  }
};

/** The aisles' ceilings: brick vaults between beams, one to each 2.5 m. */
const aisles = (s: Site) => {
  const n = 6;
  const w = (Z1 - Z0 - 0.3) / n;
  const [foot, rise] = [4.02, 0.45];
  // Its bricks in metres of the floor under them, the vault being shallow.
  const bare = s.of(TEX.BRICK, 'north', 1.15);
  const push = (...v: number[]) => {
    v[6] = v[0] * 2.1;
    v[7] = (v[2] + v[1]) * 2.1;
    return bare.out.push(...v);
  };
  const brick: Ink = { ...bare, out: { push } as unknown as number[] };
  const k = iron(s, 7);
  for (const e of [-1, 1]) {
    const [a, b] = e < 0 ? [-OUT + 0.06, -IN - 0.06] : [IN + 0.06, OUT - 0.06];
    for (let i = 0; i < n; i++) {
      const z = Z0 + 0.15 + i * w;
      const m = s.coarse ? 6 : 12;
      const at = (j: number, x: number): Vec3 => [
        x,
        foot + rise * Math.sin((Math.PI * j) / m) ** 0.75,
        z + (w * j) / m,
      ];
      sheet(brick, 5, m, (p, j) => at(j, a + ((b - a) * p) / 5), { flip: true });
      // Its two open ends, closed up to the slab.
      for (const [x, o] of [
        [a, -1],
        [b, 1],
      ]) {
        for (let j = 0; j < m; j++) {
          const [p, q] = [at(j, x), at(j + 1, x)];
          facet(brick, [p, q, [x, aisle - SLAB, q[2]], [x, aisle - SLAB, p[2]]], [x - o, 4.4, z]);
        }
        tube(
          k,
          Array.from({ length: m + 1 }, (_, j) => at(j, x)),
          0.045,
          s.coarse ? 4 : 6,
        );
      }
    }
    for (let i = 0; i <= n; i++) {
      const z = Z0 + 0.15 + i * w;
      slab(k, [a, foot - 0.22, z - 0.03], [b, foot + 0.05, z + 0.03]);
      slab(k, [a, foot - 0.26, z - 0.1], [b, foot - 0.2, z + 0.1], 0.015);
      if (!s.coarse) {
        for (let x = a + 0.5; x < b; x += 0.8) {
          rod(k, [x, foot - 0.3, z - 0.06], [x, foot - 0.25, z - 0.06], 0.022, 5);
          rod(k, [x, foot - 0.3, z + 0.06], [x, foot - 0.25, z + 0.06], 0.022, 5);
        }
      }
    }
  }
};

/** Where the nave's ceiling is over x. */
const high = (x: number) => 4.98 + 0.86 * Math.sqrt(Math.max(0, 1 - (x / 4.78) ** 2));

const ceiling = (s: Site) => {
  const wood = paint(
    s.out,
    p => scale([0.27, 0.3, 0.25], 0.55 + 0.6 * mottle(p, 1.2, 21)),
    LACQUER,
  );
  const k = iron(s, 9);
  const edge = 4.72;
  const n = s.coarse ? 5 : 10;
  const over = paint(s.out, worn([0.07, 0.1, 0.09], 23));
  const part = (x0: number, x1: number, z0: number, z1: number, m: number) => {
    // Its back, seen from the aisles' roofs.
    sheet(
      over,
      n,
      1,
      (i, j) => {
        const x = x0 + ((x1 - x0) * i) / n;
        return [x, high(x) + 0.03, j ? z1 : z0];
      },
      { flip: true },
    );
    sheet(
      wood,
      n,
      m,
      (i, j) => {
        const x = x0 + ((x1 - x0) * i) / n;
        return [x, high(x), z0 + ((z1 - z0) * j) / m];
      },
      { flip: false },
    );
  };
  const h = HOLE;
  part(-edge, -h.x - 0.1, Z0 + 0.1, Z1 - 0.1, 10);
  part(h.x + 0.1, edge, Z0 + 0.1, Z1 - 0.1, 10);
  part(-h.x - 0.1, h.x + 0.1, Z0 + 0.1, h.z0 - 0.1, 2);
  part(-h.x - 0.1, h.x + 0.1, h.z1 + 0.1, Z1 - 0.1, 4);
  const d = dice(67);
  for (let i = 0; i <= 8; i++) {
    const z = Z0 + 0.25 + ((Z1 - Z0 - 0.5) * i) / 8;
    const open = z > h.z0 && z < h.z1;
    const m = s.coarse ? 8 : 20;
    const path = (a: number, b: number) =>
      Array.from({ length: m + 1 }, (_, j): Vec3 => {
        const x = a + ((b - a) * j) / m;
        return [x, high(x) - 0.05, z];
      });
    if (!open) {
      tube(k, path(-edge, edge), 0.075, 7);
      continue;
    }
    for (const e of [-1, 1]) {
      // Broken off over the relay, its end bent down.
      const end = d(0.1, 0.35);
      const from = path(e * edge, e * (h.x - 0.05));
      const [x, y] = from[m];
      tube(
        k,
        [...from, [x - e * end * 0.7, y - 0.03, z + 0.02], [x - e * end, y - 0.16, z + 0.05]],
        0.07,
        7,
      );
    }
  }
  for (const e of [-1, 1]) {
    slab(
      k,
      [Math.min(e * 4.62, e * 4.88), 4.74, Z0 + 0.1],
      [Math.max(e * 4.62, e * 4.88), 5, Z1 - 0.1],
      0.03,
    );
    for (const x of [3.6]) {
      tube(
        k,
        [
          [e * x, high(x) - 0.04, Z0 + 0.1],
          [e * x, high(x) - 0.04, Z1 - 0.1],
        ],
        0.05,
        6,
      );
    }
  }
};

const columns = (s: Site) => {
  const k = iron(s, 11);
  const g = gold(s);
  const n = s.coarse ? 10 : 20;
  for (const [x0, x1, , top, z0, z1] of MARKET_POSTS) {
    const [x, z] = [(x0 + x1) / 2, (z0 + z1) / 2];
    const plan = ring(x, z, 0.2, n);
    const arm = Math.abs(x) > 10 ? 3.72 : 4.66;
    swept(s.of(ARCH.PODIUM, 'hall', 1), roundBox(x0, x1, z0, z1, 0.1, 3), [
      [0, 0],
      [0, 0.34],
      [-0.03, 0.4],
      [-0.1, 0.42],
    ]);
    swept(k, plan, [
      [0.03, 0.4],
      [0.04, 0.5],
      [-0.01, 0.58],
      [-0.01, 1.2],
      [-0.03, 1.26],
      [-0.06, arm - 0.5],
      [-0.01, arm - 0.3],
      [0.1, arm - 0.1],
      [0.12, arm],
      [0, arm + 0.02],
      [0, top],
    ]);
    for (const y of [0.54, 1.23, arm - 0.44]) {
      swept(g, plan, [
        [-0.06, y - 0.03],
        [0.02, y - 0.02],
        [0.02, y + 0.02],
        [-0.06, y + 0.03],
      ]);
    }
    // Brackets on a curve, a ring in each.
    const to = top - 0.45;
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const r = 1.15;
      const [ex, ez] = [x + dx * r, z + dz * r];
      const [ax, lo, hi] = [Math.abs(ex), Math.abs(x) > 10 ? IN : 0, Math.abs(x) > 10 ? OUT : IN];
      if (ax > hi || ax < lo || ez > Z1 || ez < Z0) {
        continue;
      }
      const at = (t: number): Vec3 => {
        const a = (t * Math.PI) / 2;
        const o = r * (1 - Math.cos(a));
        return [x + dx * (0.14 + o), to - r + r * Math.sin(a), z + dz * (0.14 + o)];
      };
      const m = s.coarse ? 4 : 9;
      tube(
        k,
        Array.from({ length: m + 1 }, (_, i) => at(i / m)),
        0.045,
        6,
      );
      if (!s.coarse) {
        const c: Vec3 = [x + dx * 0.4, to - 0.27, z + dz * 0.4];
        tube(
          g,
          Array.from({ length: 15 }, (_, i): Vec3 => {
            const a = (i * Math.PI) / 7;
            return [
              c[0] + dx * 0.2 * Math.cos(a),
              c[1] + 0.2 * Math.sin(a),
              c[2] + dz * 0.2 * Math.cos(a),
            ];
          }),
          0.022,
          5,
        );
      }
    }
  }
};

/** The floor: pale tiles and dark in bands, a yellow strip where one waits. */
const floor = (s: Site) => {
  const inks = [0.95, 1.1, 1.25].map(l => s.of(ARCH.PODIUM, 'hall', l));
  const dark = s.of(ARCH.PODIUM, 'far', 0.9);
  const d = dice(29);
  const c = s.coarse ? 1.5 : 0.75;
  const g = 0.006;
  for (let x = -OUT + 0.25; x < OUT - 0.3; x += c) {
    for (let z = Z0; z < Z1 - 0.1; z += c) {
      const band = Math.abs(Math.abs(x + c / 2) - 5.1) < 0.4 || Math.abs(x + c / 2) < 0.4;
      laid(
        band ? dark : inks[Math.floor(d(0, 3))],
        [
          [x + g, z + g],
          [x + c - g, z + g],
          [x + c - g, z + c - g],
          [x + g, z + c - g],
        ],
        0.005,
      );
    }
  }
  const yellow = paint(s.out, worn([0.55, 0.38, 0.05], 4));
  for (const x of [-3.9, 3.9]) {
    laid(
      yellow,
      [
        [x - 0.16, Z0],
        [x + 0.16, Z0],
        [x + 0.16, Z1 - 0.4],
        [x - 0.16, Z1 - 0.4],
      ],
      0.0065,
    );
  }
};

/** Enamel shades on the bulbs hung in the aisles. */
const shades = (s: Site) => {
  for (const [x, z] of [
    [-9.5, -36],
    [9.5, -36],
    [-9.5, -28],
    [9.5, -28],
  ]) {
    const plan = ring(x, z, 0.1, s.coarse ? 10 : 20);
    swept(paint(s.out, [0.05, 0.16, 0.13], LACQUER), plan, [
      [0.26, 3.44],
      [0.24, 3.47],
      [0.08, 3.6],
      [0, 3.66],
      [-0.02, 3.76],
      [-0.1, 3.78],
    ]);
    swept(paint(s.out, [0.9, 0.72, 0.45], LIGHT), plan, [
      [0.25, 3.443],
      [0.06, 3.585],
      [-0.1, 3.6],
    ]);
  }
};

export const station = (s: Site) => {
  floor(s);
  roofs(s);
  aisles(s);
  ceiling(s);
  columns(s);
  ends(s);
  shades(s);
  // A beam's end and the bricks it brought down lie out of the way, in the corners.
  if (!s.coarse) {
    block(iron(s, 17), [-13.3, 0, -40.6], [-12.9, 0.2, -38.2], 0.05);
    lid(
      paint(s.out, [0.05, 0.045, 0.04]),
      ring(-13.2, -39.4, 0.9, 14)
        .slice(0, -1)
        .map(p => [p[0], p[1]]),
      0.007,
    );
  }
};
