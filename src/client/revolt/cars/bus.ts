// The city bus across the avenue: the roofs' way over it. Its shell is one rounded loop swept up, its windows
// cells of it, most of them broken; its doors, its destination sign, its seats in rows behind.
import type { Car } from '../../../shared/revolt/cars';
import { SHAPES, groundOf } from '../../../shared/revolt/cars';
import type { Vec3 } from '../../mesh';
import { block, roundBox, tube } from '../../shape/rounded';
import { sheet } from '../../shape/sheet';
import type { Ink } from '../../yard/kit';
import { facet, rod } from '../../yard/kit';
import { CHROME, DULL, LACQUER, LIGHT, dice, mottle, paint, pose } from '../kit';
import type { Rgb } from '../kit';
import { dirty } from './dirt';
import { ALLOY, GLASS, RUBBER, SEAT, TRIM } from './data';
import { wheel } from './wheel';

/** Its two colours, the height between them, its windows' foot and head, its roof's edge. */
const LOW: Rgb = [0.34, 0.035, 0.028];
const HIGH: Rgb = [0.6, 0.57, 0.5];
const [WAIST, FOOT, HEAD, EDGE] = [1.02, 1.12, 2.35, 2.95];
/** Its axles along it, its wheels, the width of a bay between two window posts. */
const AXLES = [-2.75, 2.95];
const [WHEEL, BAY, POST] = [0.46, 1.25, 0.07];
/** Its two doors, along its right side. */
const DOORS = [
  [-4.55, -3.45],
  [0.2, 1.5],
] as const;

export const bus = (out: number[], it: Car, seed: number, level: 0 | 1 | 2) => {
  const { l, w, roof } = SHAPES.bus;
  const d = dice(seed);
  const to = pose([it.x, groundOf(it), it.z], (it.turn * Math.PI) / 2);
  const of = (dye: Parameters<typeof paint>[1], layer: number = DULL) => paint(out, dye, layer, to);
  const low = of(dirty(LOW, seed), LACQUER);
  const high = of(dirty(HIGH, seed + 2), LACQUER);
  const trim = of(TRIM);
  const dark = of([0.008, 0.008, 0.009]);
  const chrome = of(ALLOY, CHROME);
  const glass = of(GLASS, LACQUER);
  const [a, h] = [w / 2, l / 2];
  // The plan, its long sides cut at the bays' posts.
  const plan = roundBox(-a, a, -h, h, 0.38, 5);
  const loop: { x: number; z: number; nx: number; nz: number }[] = [];
  for (let i = 0; i + 1 < plan.length; i++) {
    const [p, q] = [plan[i], plan[i + 1]];
    const length = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const cuts = [0];
    if (length > 3) {
      for (let s = BAY / 2; s < length; s += BAY) {
        cuts.push((s - POST) / length, (s + POST) / length);
      }
      for (let s = 0; s < length; s += [0.18, 0.5, 2][level]) {
        cuts.push(s / length);
      }
    } else if (length > 1) {
      cuts.push(0.04, 0.48, 0.52, 0.96);
    }
    for (const t of cuts.filter(t => t < 0.999).sort((m, n) => m - n)) {
      loop.push({ x: p[0] + (q[0] - p[0]) * t, z: p[1] + (q[1] - p[1]) * t, nx: p[2], nz: p[3] });
    }
  }
  loop.push({ ...loop[0] });
  const arch = (z: number, side: boolean) => {
    const r = WHEEL + 0.1;
    return side
      ? Math.max(
          0.3,
          ...AXLES.map(b => (Math.abs(z - b) < r ? WHEEL + Math.sqrt(r * r - (z - b) ** 2) : 0.3)),
        )
      : 0.3;
  };
  const side = (i: number) => Math.abs(Math.abs(loop[i].x) - a) < 1e-3;
  const at = (i: number, j: number): Vec3 => {
    const { x, z, nx, nz } = loop[i];
    const y0 = arch(z, side(i));
    const y = [
      y0,
      Math.max(y0, 0.55),
      Math.max(y0, WAIST),
      FOOT,
      (FOOT + HEAD) / 2,
      HEAD,
      EDGE,
      3.1,
      3.17,
      roof,
    ][j];
    const o = [0, 0.015, 0.015, 0, -0.02, -0.04, -0.06, -0.1, -0.2, -0.42][j];
    return [x + nx * o, y, z + nz * o];
  };
  const near = (z: number, half = 0.01) => {
    const t = ((z + h - 0.38) / BAY - 0.5) % 1;
    return Math.min(Math.abs(t), Math.abs(1 - t)) * BAY < POST + half;
  };
  const isDoor = (i: number) =>
    side(i) &&
    loop[i].x > 0 &&
    DOORS.some(
      ([p, q]) => (loop[i].z + loop[i + 1].z) / 2 > p && (loop[i].z + loop[i + 1].z) / 2 < q,
    );
  const nothing: Ink = { out: { push: () => 0 } as unknown as number[], tex: 0, w: 0 };
  const bay = (i: number) =>
    Math.round(((loop[i].z + loop[i + 1].z) / 2 + h) / BAY) + (loop[i].x > 0 ? 40 : 0);
  const post = (i: number) => {
    const z = (loop[i].z + loop[i + 1].z) / 2;
    return side(i)
      ? near(z) || Math.abs(z) > h - 0.42
      : Math.abs(loop[i].nx) > 0.35 && Math.abs(loop[i].nx) < 0.99;
  };
  const broken = (i: number) => mottle([bay(i) * 3.7, 1, 2], 1, seed) > 0.42;
  sheet(
    (i, j) => {
      if (isDoor(i) && j < 6) {
        return nothing;
      }
      if (j === 3 || j === 4) {
        return post(i) ? trim : broken(i) ? nothing : glass;
      }
      return j < 2 ? low : j === 2 ? trim : high;
    },
    loop.length - 1,
    9,
    at,
    { flip: true },
  );
  const rim = loop.map((_, i) => at(i, 9));
  sheet(
    high,
    loop.length - 1,
    3,
    (i, j) => {
      const k = [1, 0.85, 0.5, 0][j];
      return [rim[i][0] * k, roof + [0, 0.02, 0.03, 0.035][j], rim[i][2] * k];
    },
    { flip: true },
  );
  for (const z of AXLES) {
    for (const s of [-1, 1]) {
      wheel(of(RUBBER), chrome, dark, [s * (a - 0.16), WHEEL, z], s, WHEEL, level);
      const n = 12;
      sheet(
        dark,
        n,
        1,
        (i, j) => {
          const t = -0.3 + ((Math.PI + 0.6) * i) / n;
          const r = WHEEL + 0.1;
          return [
            s * (a - (j ? 0.5 : 0)),
            Math.max(0.3, WHEEL + r * Math.sin(t)),
            z - r * Math.cos(t),
          ];
        },
        { flip: s < 0 },
      );
      facet(
        dark,
        Array.from({ length: n + 1 }, (_, i): Vec3 => {
          const t = -0.3 + ((Math.PI + 0.6) * i) / n;
          return [
            s * (a - 0.5),
            Math.max(0.3, WHEEL + (WHEEL + 0.1) * Math.sin(t)),
            z - (WHEEL + 0.1) * Math.cos(t),
          ];
        }),
        [0, 0.5, z],
      );
    }
  }
  if (level) {
    return;
  }
  // On its roof: seams between the sheets, two hatches, a fleet number's stripe and soot, all flat underfoot.
  const seam = of([0.1, 0.095, 0.085]);
  for (let z = -4; z <= 4; z += 1.33) {
    facet(
      seam,
      [
        [-a + 0.4, roof + 0.028, z - 0.012],
        [a - 0.4, roof + 0.028, z - 0.012],
        [a - 0.4, roof + 0.028, z + 0.012],
        [-a + 0.4, roof + 0.028, z + 0.012],
      ],
      [0, 0, z],
    );
  }
  for (const z of [-2.6, 2.4]) {
    block(trim, [-0.42, roof - 0.02, z - 0.42], [0.42, roof + 0.045, z + 0.42], 0.1);
    block(low, [-0.36, roof, z - 0.36], [0.36, roof + 0.055, z + 0.36], 0.08);
  }
  for (const s of [-1, 1]) {
    facet(
      low,
      [
        [s * 0.66, roof + 0.03, -h + 0.5],
        [s * 0.74, roof + 0.03, -h + 0.5],
        [s * 0.74, roof + 0.03, h - 0.5],
        [s * 0.66, roof + 0.03, h - 0.5],
      ],
      [0, 0, 0],
    );
  }
  // Its floor, its ceiling, and the dark behind its panels.
  const [iw, il] = [a - 0.06, h - 0.1];
  facet(
    dark,
    [
      [-iw, 0.42, -il],
      [iw, 0.42, -il],
      [iw, 0.42, il],
      [-iw, 0.42, il],
    ],
    [0, 0, 0],
  );
  facet(
    of([0.16, 0.16, 0.15]),
    [
      [-iw, 2.9, -il],
      [iw, 2.9, -il],
      [iw, 2.9, il],
      [-iw, 2.9, il],
    ],
    [0, 9, 0],
  );
  for (const s of [-1, 1]) {
    for (const [z0, z1] of s > 0
      ? [
          [-il, DOORS[0][0]],
          [DOORS[0][1], DOORS[1][0]],
          [DOORS[1][1], il],
        ]
      : [[-il, il]]) {
      facet(
        dark,
        [
          [s * iw, 0.42, z0],
          [s * iw, FOOT, z0],
          [s * iw, FOOT, z1],
          [s * iw, 0.42, z1],
        ],
        [s * 9, 0.6, 0],
      );
    }
  }
  // The seats, in twos on both sides of the way, and the poles.
  for (let z = -2.6; z < 4.4; z += 0.86) {
    for (const x of [-0.72, 0.72]) {
      if (x > 0 && z > 0 && z < 1.7) {
        continue;
      }
      const seat = of(mottle([z * 5, x, 1], 1, 3) > 0.5 ? [0.05, 0.1, 0.24] : SEAT);
      block(seat, [x - 0.44, 0.82, z - 0.2], [x + 0.44, 0.93, z + 0.24], 0.05);
      block(seat, [x - 0.44, 0.9, z + 0.2], [x + 0.44, 1.55, z + 0.3], 0.05);
      const q = x - Math.sign(x) * 0.48;
      rod(of([0.75, 0.55, 0.08], LACQUER), [q, 0.42, z + 0.25], [q, 2.9, z + 0.25], 0.018, 6);
    }
  }
  // Two strips of light still burning in it.
  for (const [z0, z1] of [
    [-3.6, -2.2],
    [1.8, 3.2],
  ]) {
    block(of([1.3, 1.2, 0.85], LIGHT), [-0.1, 2.82, z0], [0.1, 2.87, z1], 0.03);
  }
  // The folding doors' leaves, half open.
  for (const [z0, z1] of DOORS) {
    for (const [z, e] of [
      [z0, 1],
      [z1, -1],
    ]) {
      const p = (o: number, y: number): Vec3 => [a + o * 0.34, y, z + e * o * 0.16];
      tube(trim, [p(0, 0.42), p(0, 2.5), p(1, 2.5), p(1, 0.42), p(0, 0.42)], 0.025, 5);
      for (const o of [-9, 9]) {
        facet(
          glass,
          [p(0.05, 1.3), p(0.05, 2.45), p(0.95, 2.45), p(0.95, 1.3)],
          [a + 0.2, 1, z + o],
        );
        facet(low, [p(0.05, 0.45), p(0.05, 1.3), p(0.95, 1.3), p(0.95, 0.45)], [a + 0.2, 1, z + o]);
      }
    }
  }
  // Its face: the sign over the windscreen, the lamps, the bumpers, the wipers, the mirrors.
  for (const e of [-1, 1]) {
    block(
      trim,
      [-0.85, 2.48, e > 0 ? h - 0.1 : -h - 0.03],
      [0.85, 2.84, e > 0 ? h + 0.03 : -h + 0.1],
      0.05,
    );
    for (let i = 0; i < 16; i++) {
      if (d() < 0.72) {
        const x = -0.7 + i * 0.093;
        facet(
          of([1.5, 0.62, 0.08], LIGHT),
          [
            [x - 0.032, 2.56, e * (h + 0.034)],
            [x + 0.032, 2.56, e * (h + 0.034)],
            [x + 0.032, 2.76 - d(0, 0.1), e * (h + 0.034)],
            [x - 0.032, 2.76, e * (h + 0.034)],
          ],
          [x, 2.6, 0],
        );
      }
    }
    tube(
      trim,
      [-1, -0.9, -0.5, 0, 0.5, 0.9, 1].map((t): Vec3 => [
        t * (a - 0.02),
        0.42,
        e * (h + 0.03 - 0.3 * Math.max(0, Math.abs(t) - 0.72) ** 1.2),
      ]),
      0.07,
      7,
    );
    for (const s of [-1, 1]) {
      const lit = e < 0 ? ([0.34, 0.35, 0.36] as Rgb) : ([0.4, 0.02, 0.015] as Rgb);
      for (const [x, r] of [
        [0.86, 0.11],
        [0.62, 0.08],
      ]) {
        rod(chrome, [s * x, 0.76, e * (h - 0.04)], [s * x, 0.76, e * (h + 0.03)], r + 0.02, 12);
        rod(
          of(lit, e < 0 ? CHROME : LACQUER),
          [s * x, 0.76, e * (h + 0.02)],
          [s * x, 0.76, e * (h + 0.045)],
          r,
          12,
        );
      }
    }
  }
  for (const s of [-1, 1]) {
    tube(
      trim,
      [
        [s * (a - 0.1), 2.6, -h + 0.1],
        [s * (a + 0.02), 2.62, -h - 0.16],
        [s * (a + 0.06), 2.3, -h - 0.2],
      ],
      0.018,
      5,
    );
    block(
      trim,
      [s * (a + 0.06) - 0.1, 1.95, -h - 0.25],
      [s * (a + 0.06) + 0.1, 2.32, -h - 0.16],
      0.03,
    );
    rod(trim, [s * 0.5, 1.14, -h - 0.02], [s * 0.1, 1.9, -h - 0.01], 0.012, 4);
  }
};
