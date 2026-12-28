// The Hyoko's roofs: dark tiles in ribs at the eave, a thick snow over them that stops short of it, corners that
// sweep up, a ridge with its two horns.
import type { Rect } from '../../../../shared/fort/round';
import type { Vec3 } from '../../../mesh';
import { tube } from '../../../shape/rounded';
import type { Stuff } from '../../stuff';
import { hip, hips, ribs } from '../roof';
import type { Row } from '../roof';
import { snowInk } from './data';

/** How far the snow stops from the eave's edge, and how thick it lies. */
const BARE = 0.55;
const DEEP = 0.13;

/** A tiled roof over `q`: `out` its overhang, `y` its eave's height, `rows` the slope from the wall's line up, `lift` its corners' rise. */
export const tiled = (
  s: Stuff,
  q: Rect,
  {
    y,
    out,
    lift,
    rows,
    step = 0.8,
    closed = 0.1,
  }: { y: number; out: number; lift: number; rows: Row[]; step?: number; closed?: number },
) => {
  const [tile, dark] = [s.of('iron', 1), s.of('wood', 0.7)];
  const slope: Row[] = [[-out, -out, y + 0.2, lift], ...rows];
  const under: Row[] = [
    [closed, closed, y + 0.3],
    [0.1, 0.1, y + 0.12],
    [-out + 0.12, -out + 0.12, y, lift],
    [-out, -out, y + 0.03, lift],
    slope[0],
  ];
  hip(q, [...under, ...slope.slice(1)], (_, r) => (r < 4 ? dark : tile), 8);
  // Snow from a little over the eave.
  const [a, b] = slope;
  const k = BARE / Math.max(0.6, out + b[1]);
  const mix = (i: number, t: number) => (a[i] ?? 0) + ((b[i] ?? 0) - (a[i] ?? 0)) * t;
  const edge = (t: number, h: number): Row => [mix(0, t), mix(1, t), mix(2, t) + h, mix(3, t)];
  hip(
    q,
    [
      edge(k, 0.01),
      edge(k + 0.03, DEEP),
      ...slope.slice(1).map((r): Row => [r[0], r[1], r[2] + DEEP, r[3] ?? 0]),
    ],
    () => s.own(...snowInk),
    8,
  );
  // The tiles' ends along the eave, seen under the snow.
  ribs(tile, q, [edge(0, 0.03), edge(k + 0.05, 0.03)], step, 0.07);
  // The hips' ridges, over the snow.
  for (const line of hips(q, slope)) {
    tube(
      tile,
      line.map(([x, h, z]): Vec3 => [x, h + 0.12, z]),
      0.11,
      6,
    );
  }
};

/** A ridge between two points, its ends curled up. */
export const ridge = (s: Stuff, a: Vec3, b: Vec3, r = 0.17) => {
  const l = Math.hypot(b[0] - a[0], b[2] - a[2]);
  const at = (t: number, up: number): Vec3 => [
    a[0] + ((b[0] - a[0]) * t) / l,
    a[1] + up,
    a[2] + ((b[2] - a[2]) * t) / l,
  ];
  tube(
    s.of('iron', 0.9),
    [
      at(-0.62, 0.95),
      at(-0.6, 0.55),
      at(-0.35, 0.2),
      at(0.2, 0.1),
      at(l / 2, 0.06),
      at(l - 0.2, 0.1),
      at(l + 0.35, 0.2),
      at(l + 0.6, 0.55),
      at(l + 0.62, 0.95),
    ],
    r,
    7,
  );
  tube(s.own(...snowInk), [at(0, 0.24), at(l / 2, 0.2), at(l, 0.24)], r * 0.8, 5);
};
