// What breaks up the fort's bare ground, drawn only, a finger over it at most: the cast road from the gate
// to the officer's door and its branches, the lorries' ruts, aprons before the doors, manholes, drains, puddles,
// gravel and weeds along the walls' feet.
import { TEX } from '../../shared/types';
import type { Vec3 } from '../mesh';
import type { Rim } from '../shape/rounded';
import { lid, patch, ring, roundBox, swept } from '../shape/rounded';
import type { Ink } from '../yard/kit';
import { rod } from '../yard/kit';
import { boulder } from './props/rocks';
import { APRONS, DRAINS, MANHOLES, PUDDLES, ROADS, RUTS } from './data';
import { chance } from './stuff';
import type { Stuff } from './stuff';

type Flat = readonly [x: number, z: number];

/** A line with its corners rounded: each cut at a quarter and three quarters, `n` times. */
const eased = (at: readonly Flat[], n = 3): Flat[] => {
  let p = [...at];
  for (let k = 0; k < n; k++) {
    const mix = (a: Flat, b: Flat, t: number): Flat => [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
    ];
    p = [
      p[0],
      ...p.slice(1).flatMap((b, i) => [mix(p[i], b, 0.25), mix(p[i], b, 0.75)]),
      p.at(-1)!,
    ];
  }
  return p;
};

/** A strip `w` wide along a line, `off` to its left, `y` over the ground, its texture run along it. */
const strip = (k: Ink, line: readonly Flat[], w: number, y: number, off = 0) => {
  const last = line.length - 1;
  const side = line.map((p, i) => {
    const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(last, i + 1)]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [p, [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]] as const;
  });
  const up: Vec3 = [0, 1, 0];
  let u = 0;
  for (let i = 0; i < last; i++) {
    const l = Math.hypot(line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1]);
    const at = (j: number, e: number) => {
      const [[x, z], [nx, nz]] = side[i + j];
      const d = off + (e * w) / 2;
      return [[x + nx * d, y, z + nz * d] as Vec3, up, u + j * l, d] as const;
    };
    patch(k, [at(0, -1), at(1, -1), at(1, 1), at(0, 1)]);
    u += l;
  }
};

/** An uneven round patch, its edge smooth. */
const blot = (x: number, z: number, r: number, n = 22): Rim[] => {
  const p = 6 * chance(x, z);
  return ring(x, z, 1, n).map(([a, b, c, d], i) => {
    const e = (i * 2 * Math.PI) / n;
    const q = r * (0.95 + 0.16 * Math.sin(2 * e + p) + 0.1 * Math.sin(3 * e - 2 * p));
    return [x + (a - x) * q * 1.3, z + (b - z) * q, c, d];
  });
};

const weeds = (s: Stuff, x: number, z: number, i: number) => {
  for (let j = 0; j < 5; j++) {
    const a = (j * 2 * Math.PI) / 5 + 6 * chance(x, z);
    const h = 0.16 + 0.22 * chance(i, j, 5);
    rod(
      s.of('olive', 0.9 + 0.4 * chance(i, j)),
      [x, 0, z],
      [x + 0.22 * Math.cos(a), h, z + 0.22 * Math.sin(a)],
      0.03,
      3,
      0,
    );
  }
};

export const ground = (out: number[], s: Stuff) => {
  const [cast, edge, rut] = [s.of('wall', 0.6), s.of('bunker', 0.55), s.of('earth', 0.62)];
  for (const { at, w } of ROADS) {
    const line = eased(at);
    strip(edge, line, w + 0.3, 0.008);
    strip(cast, line, w, 0.014);
  }
  for (const { at, gauge } of RUTS) {
    const line = eased(at);
    for (const e of [-1, 1]) {
      strip(rut, line, 0.34, 0.02, (e * gauge) / 2);
    }
  }
  for (const [x0, x1, z0, z1] of APRONS) {
    lid(edge, roundBox(x0 - 0.12, x1 + 0.12, z0 - 0.12, z1 + 0.12, 0.62, 4).slice(0, -1), 0.011);
    lid(cast, roundBox(x0, x1, z0, z1, 0.5, 4).slice(0, -1), 0.017);
  }
  for (const [x, z] of MANHOLES) {
    swept(
      s.part('cover', 'iron', 0.8, TEX.METAL),
      ring(x, z, 0.46, 14),
      [
        [0.1, 0],
        [0.06, 0.035],
        [0, 0.035],
        [-0.02, 0.022],
      ],
      true,
    );
  }
  for (const [x, z, l, along] of DRAINS) {
    const [a, b] = along ? [l / 2, 0.17] : [0.17, l / 2];
    lid(
      edge,
      roundBox(x - a - 0.08, x + a + 0.08, z - b - 0.08, z + b + 0.08, 0.1, 2).slice(0, -1),
      0.02,
    );
    lid(
      s.of('soot', 0.8, TEX.PAINT),
      roundBox(x - a, x + a, z - b, z + b, 0.05, 1).slice(0, -1),
      0.024,
    );
    const n = Math.round(l / 0.16);
    for (let i = 1; i < n; i++) {
      const d = -l / 2 + (l * i) / n;
      const line: Flat[] = along
        ? [
            [x + d, z - b],
            [x + d, z + b],
          ]
        : [
            [x - a, z + d],
            [x + a, z + d],
          ];
      strip(s.of('iron', 0.9, TEX.STEEL), line, 0.05, 0.03);
    }
  }
  for (const [x, z, r] of PUDDLES) {
    lid(s.part('shore', 'earth', 0.5), blot(x, z, r * 1.25).slice(0, -1), 0.023);
    lid(s.part('pool', 'soot', 1.7, TEX.PAINT), blot(x, z, r).slice(0, -1), 0.027);
  }
  // Gravel and weeds along the walls' feet, inside: off every way, out of the light.
  for (let i = 0; i < 110; i++) {
    const c = (k: number) => chance(i, k, 23);
    const near = 33.7 - 0.8 * c(2) ** 2;
    const t = -33 + 66 * c(3);
    const side = Math.floor(4 * c(4));
    const [x, z] = [
      [t, near],
      [t, -near],
      [near, t],
      [-near, t],
    ][side];
    // Not in a building, on a tower's stairs, in the gate or behind the cracked wall.
    if (
      (side === 3 && t > -19.5 && t < 20.5) ||
      (side === 1 && ((x > -9.5 && x < 1.5) || x < -23)) ||
      (side === 0 && x > -4 && x < 24) ||
      (side === 2 && z > -1 && z < 17)
    ) {
      continue;
    }
    if (c(5) < 0.45) {
      const r = 0.1 + 0.16 * c(6);
      boulder(out, [x, 0, z], [r * 1.3, r * 0.9, r], 0.8, 2);
    } else {
      weeds(s, x, z, i);
    }
  }
};
