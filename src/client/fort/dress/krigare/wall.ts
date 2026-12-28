// The Krigare's curtain wall, its drums and its watchtowers: great round logs in iron bands on field stone, sharpened
// stakes over them. The lamps' heads and pivots stay the first fort's.
import type { Stretch } from '../../../../shared/fort/curtain';
import { DRUMS, TOWERS, WALL } from '../../../../shared/fort/data';
import type { Tower } from '../../../../shared/fort/towers';
import { towerTo } from '../../../../shared/fort/towers';
import { TEX } from '../../../../shared/types';
import type { Vec3 } from '../../../mesh';
import { arc, lid, patch, ring, roundBox, swept } from '../../../shape/rounded';
import type { Rim } from '../../../shape/rounded';
import type { Ink } from '../../../yard/kit';
import { facet, frame, rod } from '../../../yard/kit';
import { BACKS } from '../../curtain';
import { chance } from '../../stuff';
import type { Stuff } from '../../stuff';
import { front, placed } from '../../towers';
import { upright } from '../walls';
import { band, bark, palisade, skull, pole } from './logs';

/** The wall's logs: their radius, how far their middles are in from its face, how far apart they stand. */
export const LOGS = { r: 0.5, inset: 0.37, step: 0.65 } as const;
/** The height the stone goes up to, and the bands'. */
export const STONE = 0.95;
const BANDS = [2, 4.7] as const;
/** The stone's foot: rough blocks, their tops drawn in. */
export const FOOTING = [
  [0.15, 0],
  [0.15, 0.4],
  [0.13, 0.75],
  [0.02, STONE],
] as const;

/** One log on a face: round to the side `e` looks to, from `y0` to `y1`. */
export const log = (
  s: Stuff,
  x: number,
  z: number,
  e: number,
  y0: number,
  y1: number,
  light = 1,
) => {
  const c = (k: number) => chance(x, z, k);
  const { r, inset } = LOGS;
  const k = s.of('wood', (0.78 + 0.34 * c(1)) * light);
  const q = r * (0.95 + 0.06 * c(2));
  const [px, pz] = [x - Math.cos(e) * inset, z - Math.sin(e) * inset];
  bark(k, () =>
    upright(k, () =>
      swept(k, arc(px, pz, q, e - 1.02, e + 1.02, 4), [
        [0, y0],
        [-0.012 * c(3), y1],
      ]),
    ),
  );
};

/** A band's rivet: a low point on four faces. */
const stud = (k: Ink, p: Vec3, n: Vec3) => {
  const t = 0.06;
  // Along the wall, level.
  const side: Vec3 = [n[2], 0, -n[0]];
  const at = (u: number, v: number, o: number): Vec3 => [
    p[0] + side[0] * u + n[0] * o,
    p[1] + v,
    p[2] + side[2] * u + n[2] * o,
  ];
  const [a, b, c, d, e] = [at(-t, -t, 0), at(t, -t, 0), at(t, t, 0), at(-t, t, 0), at(0, 0, 0.045)];
  const back = at(0, 0, -1);
  for (const [q, u] of [
    [a, b],
    [b, c],
    [c, d],
    [d, a],
  ]) {
    facet(k, [q, u, e], back);
  }
};

export const stretch = (s: Stuff, { along, c, a, b, y }: Stretch) => {
  const x = along === 'x';
  const P = (d: number, h: number, off = 0): Vec3 => (x ? [d, h, c + off] : [c + off, h, d]);
  const { top } = WALL;
  // Two rails, then stakes side by side over the wall, uneven, sharpened.
  for (const e of [-1, 1]) {
    const line = [P(a, top - 0.2, 0.52 * e), P(b, top - 0.2, 0.52 * e)];
    pole(s.of('wood', 0.9), line, 0.16, 6);
  }
  const n0: Rim = x ? [a, c, 0, 1] : [c, a, 1, 0];
  const n1: Rim = x ? [b, c, 0, 1] : [c, b, 1, 0];
  palisade(s, [n0, n1], { y0: top - 0.3, y1: top + 0.6, r: 0.35, inset: 0, point: 0.75 });
  const plan = x
    ? roundBox(a - 0.02, b + 0.02, c - 0.5, c + 0.5, 0)
    : roundBox(c - 0.5, c + 0.5, a - 0.02, b + 0.02, 0);
  if (y === 0) {
    swept(s.of('bunker', 0.95), plan, FOOTING);
  }
  const iron = s.of('iron', 1, TEX.METAL);
  const n = Math.max(1, Math.round((b - a) / LOGS.step));
  for (const way of [-1, 1] as const) {
    const e = x ? (way * Math.PI) / 2 : way > 0 ? 0 : Math.PI;
    const hidden = (u: number) =>
      way * c < 0 && BACKS.some(q => q[0] === along && c < 0 && u > q[1] && u < q[2]);
    // The dark between two logs, over the bare box.
    const m: Vec3 = x ? [0, 0, way] : [way, 0, 0];
    patch(s.of('olive', 0.35, TEX.WALL), [
      [P(a, y, way * 0.505), m, a, 0],
      [P(b, y, way * 0.505), m, b, 0],
      [P(b, top, way * 0.505), m, b, 1],
      [P(a, top, way * 0.505), m, a, 1],
    ]);
    for (let i = 0; i < n; i++) {
      const u = a + ((b - a) * (i + 0.5)) / n;
      if (hidden(u)) {
        continue;
      }
      const [px, , pz] = P(u, 0, way * 0.5);
      log(s, px, pz, e, y || STONE - 0.12, top - 0.25);
      for (const h of BANDS) {
        if (h > y + 0.2 && i % 3 === 0) {
          stud(iron, P(u, h, way * 0.665), x ? [0, 0, way] : [way, 0, 0]);
        }
      }
    }
    for (const h of BANDS) {
      if (h < y + 0.2) {
        continue;
      }
      // Broken where a building hides it.
      const cuts = BACKS.filter(q => way * c < 0 && c < 0 && q[0] === along).flatMap(q => [
        q[1],
        q[2],
      ]);
      const ends = [a, ...cuts.filter(q => q > a && q < b), b].sort((p, q) => p - q);
      for (let i = 0; i + 1 < ends.length; i++) {
        const [p, q] = [ends[i], ends[i + 1]];
        if (q - p < 0.1 || hidden((p + q) / 2)) {
          continue;
        }
        const t = 0.1;
        const row = [
          [0.6, h - t],
          [0.66, h - t + 0.02],
          [0.66, h + t - 0.02],
          [0.6, h + t],
        ];
        for (let j = 0; j < 3; j++) {
          const [[o0, y0], [o1, y1]] = [row[j], row[j + 1]];
          const up = j === 1 ? 0 : j ? 1 : -1;
          const m: Vec3 = x ? [0, up, up ? 0.3 * way : way] : [up ? 0.3 * way : way, up, 0];
          patch(iron, [
            [P(p, y0, way * o0), m, p, y0],
            [P(q, y0, way * o0), m, q, y0],
            [P(q, y1, way * o1), m, q, y1],
            [P(p, y1, way * o1), m, p, y1],
          ]);
        }
      }
    }
  }
};

/** A steep round roof of turf over shingles: its eave at `y`, `o` out, `h` high, its poles crossed over it. */
const cone = (
  s: Stuff,
  plan: Rim[],
  [cx, cz]: [number, number],
  y: number,
  o: number,
  h: number,
) => {
  swept(s.of('wood', 0.6), plan, [
    [-1.98, y + 0.3],
    [-0.4, y + 0.2],
    [o, y - 0.06],
    [o + 0.03, y + 0.1],
    [o - 0.5, y + 0.42],
  ]);
  swept(s.own(0.9, TEX.STONE), plan, [
    [o - 0.44, y + 0.36],
    [o - 0.5, y + 0.52],
    [o - 1.2, y + 0.4 + h * 0.34],
    [-1.4, y + 0.4 + h * 0.66],
    [-1.9, y + 0.4 + h],
  ]);
  for (let i = 0; i < 4; i++) {
    const e = (i * Math.PI) / 2 + 0.4;
    const [p, q] = [Math.cos(e), Math.sin(e)];
    rod(
      s.of('wood', 0.7),
      [cx + 0.75 * p, y + 0.45 + h * 0.62, cz + 0.75 * q],
      [cx - 0.4 * p, y + 1.35 + h, cz - 0.4 * q],
      0.075,
      5,
      0.04,
    );
  }
};

export const drum = (s: Stuff, { x, z, half }: { x: number; z: number; half?: boolean }) => {
  const { r, top } = DRUMS;
  const plan = half ? arc(x, z, r, Math.PI / 2, 1.5 * Math.PI, 8) : ring(x, z, r, 16);
  swept(s.of('bunker', 0.85), plan, [
    [0.14, 0],
    [0.05, 1.8],
    [-0.3, 2],
  ]);
  palisade(s, plan, { y0: 1.8, y1: top - 0.6, r: 0.3, inset: 0.24 });
  band(s, plan, 2.6, 0.07);
  band(s, plan, 5, 0.07);
  cone(s, plan, [x, z], top - 0.7, 0.5, 2.1);
};

/** A watchtower: upright logs on stone, a platform behind stakes, a steep roof, a skull on its front. */
export const tower = (s: Stuff, t: Tower) => {
  const { r, top, w, rail, thick, eaves } = TOWERS;
  const to = towerTo(t);
  const timber = s.of('wood', 0.7);
  const round = front(t, -r);
  swept(s.of('bunker', 0.85), round, [
    [0.14, 0],
    [0.12, 0.9],
    [0.04, 1.5],
    [-0.3, 1.6],
  ]);
  palisade(s, round, { y0: 1.4, y1: top - 0.35, r: 0.27, inset: 0.22 });
  band(s, round, 2.2, 0.05);
  band(s, round, 3.9, 0.05);
  // The floor's beams' ends under it.
  for (const [x, z, n, m] of paced(round)) {
    rod(
      timber,
      [x - n * 0.2, top - 0.24, z - m * 0.2],
      [x + n * 0.15, top - 0.24, z + m * 0.15],
      0.11,
      6,
    );
  }
  swept(timber, round, [
    [-0.1, top - 0.13],
    [0.06, top - 0.12],
    [0.06, top],
    [-0.1, top + 0.002],
  ]);
  lid(s.of('wood', 0.75), [...round, ...placed(t, [[-r, -r, 0, 0]])], top + 0.002);
  const wall = front(t, w - r);
  palisade(s, wall, { y0: top, y1: top + rail - 0.06, r: 0.19, inset: thick / 2, point: 0.2 });
  band(s, wall, top + 0.62, -0.01, 0.07);
  const p = r - thick / 2;
  for (const [a, b] of [
    [p * 0.81, p * 0.59],
    [-p * 0.81, p * 0.59],
    [p, -r + 0.2],
    [-p, -r + 0.2],
  ]) {
    pole(
      timber,
      [to([a, top + 0.7, b]), to([a * 1.02, (top + eaves) / 2, b * 1.02]), to([a, eaves + 0.2, b])],
      0.12,
      8,
    );
  }
  const [x, , z] = to([0, 0, 0]);
  cone(s, ring(x, z, r, 16), [x, z], eaves + 0.06, 0.55, 2.6);
  const f = to([0, top + 0.5, r + 0.02]);
  const face = frame(f, Math.atan2(t.b[0], t.b[1]) + Math.PI);
  skull(s, ([a, b, c]) => face([a, b, -c]), 1.6);
};
const paced = (plan: Rim[]) => plan.filter((_, i) => i % 3 === 0);
