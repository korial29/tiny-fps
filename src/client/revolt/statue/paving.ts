// The paving under what fell on it: cracks that run out from it, the slabs it threw up round it, and the splinters
// of bronze that flew off.
import type { Vec3 } from '../../mesh';
import { laid, slab } from '../../yard/kit';
import type { Box } from '../../../shared/revolt/data';
import { ARCH } from '../../highline/surface/ids';
import { sheet } from '../../shape/sheet';
import { PATINA } from './data';
import { dice, mottle, paint, pose } from '../kit';
import type { Dye, Site } from '../kit';

/** The earth and the soot the broken slabs leave bare under the box `b`, its edge as they broke. */
export const bed = (s: Site, [x0, x1, , , z0, z1]: Box, seed: number) => {
  const d = dice(seed + 800);
  const earth = paint(s.out, p => {
    const k = 0.25 + 1.5 * mottle(p, 0.16, 71) * mottle(p, 0.7, 73);
    return [0.125 * k, 0.1 * k, 0.076 * k];
  });
  const [w, l] = [(x1 - x0) / 2 + 0.05, (z1 - z0) / 2 + 0.05];
  const n = s.coarse ? 24 : 56;
  const edge = Array.from({ length: n }, (_, i): [number, number] => {
    const a = (i * 2 * Math.PI) / n;
    const out = d(-0.16, 0.2);
    return [
      (x0 + x1) / 2 + (w + out) * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.6,
      (z0 + z1) / 2 + (l + out) * Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.6,
    ];
  });
  // In rings, for the earth's colour to change over it.
  const rings = s.coarse ? 2 : 7;
  const at = (i: number, j: number): [number, number] => {
    const [x, z] = edge[i % n];
    const t = j / rings;
    return [(x0 + x1) / 2 + (x - (x0 + x1) / 2) * t, (z0 + z1) / 2 + (z - (z0 + z1) / 2) * t];
  };
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < rings; j++) {
      laid(
        earth,
        j
          ? [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)]
          : [at(i, 0), at(i, 1), at(i + 1, 1)],
        0.0095,
      );
    }
  }
};

/** Round the box `b`: cracks as thin dark shapes on the floor, slabs tilted along its sides. */
export const heaved = (s: Site, [x0, x1, , , z0, z1]: Box, seed: number) => {
  const d = dice(seed + 900);
  const dark = paint(s.out, [0.03, 0.027, 0.024]);
  const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2];
  const [w, l] = [(x1 - x0) / 2, (z1 - z0) / 2];
  const round = Math.round((w + l) * (s.coarse ? 4 : 8));
  /** The box's edge in the direction `a`, as an oval that holds to it. */
  const edge = (a: number, out = 0): [number, number] => [
    cx + (w + out) * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.5,
    cz + (l + out) * Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.5,
  ];
  for (let i = 0; i < round; i++) {
    let a = ((i + d(-0.3, 0.3)) / round) * 2 * Math.PI;
    let p = edge(a, -0.2);
    const [dx, dz] = [Math.cos(a), Math.sin(a)];
    let wide = d(0.018, 0.045);
    const n = s.coarse ? 2 : 4;
    for (let j = 0; j < n; j++) {
      const step = d(0.18, 0.42);
      const t = Math.atan2(dz, dx) + d(-0.8, 0.8);
      const q: [number, number] = [p[0] + step * Math.cos(t), p[1] + step * Math.sin(t)];
      const e = [-Math.sin(t) * wide, Math.cos(t) * wide];
      const thin = j === n - 1 ? 0.1 : 0.7;
      laid(
        dark,
        [
          [p[0] - e[0], p[1] - e[1]],
          [q[0] - e[0] * thin, q[1] - e[1] * thin],
          [q[0] + e[0] * thin, q[1] + e[1] * thin],
          [p[0] + e[0], p[1] + e[1]],
        ],
        0.0085,
      );
      wide *= 0.7;
      p = q;
    }
    if (i % 2) {
      continue;
    }
    // A slab broken and lifted by its far edge, its near one under the weight.
    a += 0.2;
    const [x, z] = edge(a, d(0.02, 0.16));
    const r: Vec3 = [d(0.14, 0.3), d(0.05, 0.08), d(0.12, 0.22)];
    const at = pose([x, -0.03, z], -a + Math.PI / 2 + d(-0.3, 0.3), d(-0.12, 0.12), d(0.12, 0.4));
    slab(
      s.of(ARCH.PODIUM, 'hall', d(0.34, 0.56), at),
      [-r[0], -0.02, -r[2]],
      [r[0], r[1], r[2]],
      0.014,
    );
  }
};

/** Torn plates of his skin, bent, `face` outside and `raw` within: `n` of them round the box `b`. */
export const splinters = (
  s: Site,
  [x0, x1, , , z0, z1]: Box,
  n: number,
  seed: number,
  face: Dye,
  raw: Dye,
) => {
  const d = dice(seed + 950);
  const m = s.coarse ? 3 : 7;
  for (let i = 0; i < n; i++) {
    const a = d(0, 6.28);
    const [x, z] = [
      (x0 + x1) / 2 + ((x1 - x0) / 2 + d(0.1, 0.9)) * Math.cos(a),
      (z0 + z1) / 2 + ((z1 - z0) / 2 + d(0.1, 0.9)) * Math.sin(a),
    ];
    const at = pose([x, 0.01, z], d(0, 6.28), d(-0.25, 0.25), d(-0.2, 0.2));
    const [w, l, h] = [d(0.07, 0.2), d(0.1, 0.26), d(0.03, 0.09)];
    const jag = Array.from({ length: m + 1 }, () => [d(0.55, 1.1), d(0.55, 1.1)]);
    for (const [dye, down] of [
      [face, 0],
      [raw, 0.012],
    ] as const) {
      sheet(
        paint(s.out, dye, PATINA, at),
        m,
        m,
        (j, k) => {
          const u = (2 * j) / m - 1;
          const v = (2 * k) / m - 1;
          // Torn all round: each row as long as its own tear.
          return [
            u * w * jag[k][u < 0 ? 0 : 1],
            0.02 + h * (1 - u * u) + 0.03 * v - down,
            v * l * jag[j][v < 0 ? 0 : 1],
          ];
        },
        { flip: !down },
      );
    }
  }
};
