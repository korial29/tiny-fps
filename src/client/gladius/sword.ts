// The marine's gladius: a hilt of dark metal for one hand and, out of its guard, a blade of blue light. Model space as the
// katana's (katana/blade.ts): the middle of the fist at the origin, x across the blade's faces, y toward an edge, the point
// toward -z. Pure functions of how far it is deployed. No DOM.
import { axes } from '../katana/sword';
import { grip } from '../gun/reload';
import { SHINE, place, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import type { Quat } from '../rig';
import { once } from '../shape/cache';
import type { Lod } from '../shape/cache';
import { grid } from '../shape/grid';
import type { Out } from '../verts';
import { BLADE, HILT, LENS, METAL, PLATE, RUBBER, WORN } from './data';
import { bevelled, turned } from './parts';
import type { Row } from './parts';

const SIDES = [8, 16, 24];

/** The hilt at a level of detail: it carries no light. */
export const hilt = (lod: Lod): number[] =>
  once(`gladius hilt ${lod}`, () => {
    const out: number[] = [];
    const n = SIDES[lod];
    const G = HILT.grip;
    const steps = lod ? G.ribs * (lod > 1 ? 6 : 4) : 4;
    turned(
      out,
      Array.from({ length: steps + 1 }, (_, i): Row => {
        const t = i / steps;
        // Ribs with flat crowns: the groove is narrow.
        const groove = lod ? G.groove * Math.cos(Math.PI * G.ribs * t) ** 6 : 0;
        const k = 1 + G.full * Math.sin(Math.PI * t);
        return [G.from + (G.to - G.from) * t, G.a * k - groove, G.b * k - groove];
      }),
      n,
      RUBBER,
      -1,
    );
    const shut = ([f]: Row): Row => [f, 0, 0];
    const closed = (rows: readonly Row[]): Row[] => [shut(rows[0]), ...rows, shut(rows.at(-1)!)];
    const e = HILT.square;
    // The bevels catch the light: paler than the faces.
    const steel = (i: number) => (i === 1 || i === 3 ? WORN : PLATE);
    bevelled(out, closed(HILT.guard), n, steel, SHINE, e);
    if (lod) {
      const [f0, f1, up] = HILT.band;
      const [, , [, a, b]] = HILT.guard;
      const band: Row[] = [
        [f0, a, b],
        [f0, a + up, b + up],
        [f1, a + up, b + up],
        [f1, a, b],
      ];
      bevelled(out, band, n, () => METAL, SHINE, e);
    }
    bevelled(out, closed(HILT.collar), n, i => (i === 2 ? WORN : METAL), SHINE, e);
    const [f, a, b] = HILT.mouth;
    turned(out, [[f, a, b], shut(HILT.mouth)], n, LENS, -1, e);
    bevelled(out, closed(HILT.pommel), n, steel, SHINE);
    const B = HILT.ball;
    const half = lod ? 4 + 2 * lod : 3;
    turned(
      out,
      Array.from({ length: half + 1 }, (_, i): Row => {
        const t = (Math.PI * i) / half;
        const r = i % half ? Math.sin(t) : 0;
        return [B.at - B.l * Math.cos(t), B.a * r, B.b * r];
      }),
      n,
      METAL,
      SHINE,
    );
    if (lod) {
      bevelled(out, closed([...HILT.button].reverse()), n, steel, SHINE);
    }
    return out;
  });

/** Half the blade's width the share `t` along it, whole. */
export const halfAt = (t: number): number => {
  const { line, wide } = BLADE;
  const i = Math.max(
    1,
    line.findIndex(([at]) => at >= t),
  );
  const [[t0, a], [t1, b]] = [line[i - 1], line[i]];
  return wide * (a + ((b - a) * (t - t0)) / (t1 - t0));
};

/**
 * The blade `open` of the way out of the guard, 0 to 1: it slides out whole, so its point is formed as soon as it shows.
 * Nothing at 0. A flat diamond: each of its four faces goes from the ridge, white, to an edge.
 */
export const blade = (lod: Lod, open: number): number[] => {
  const out: number[] = [];
  if (open <= 0) {
    return out;
  }
  const { base, long, wide, thick, line } = BLADE;
  const across = lod ? BLADE.across : BLADE.across.filter((_, i) => i !== 3);
  const from = 1 - Math.min(open, 1);
  const rows = [from, ...line.map(([t]) => t).filter(t => t > from)];
  for (const s of [-1, 1]) {
    for (const u of [-1, 1]) {
      const n = unit([s * wide, u * thick, 0]);
      grid(
        out,
        rows.length - 1,
        across.length - 1,
        (i, j) => {
          const w = halfAt(rows[i]);
          const [k, rgb] = across[j];
          // As thin toward the point as it is narrow.
          const x = s * thick * (w / wide) * (1 - k);
          // The grid faces the way its rows cross its columns: turned over on two of the faces.
          return [[x, u * w * k, -(base + long * (rows[i] - from))], n, [...rgb]];
        },
        -2,
      );
    }
  }
  return faced(out);
};

/** The triangles of `v` wound to face their own normals. */
export const faced = (v: number[]): number[] => {
  for (let i = 0; i < v.length; i += 30) {
    const [a, b, c] = [i, i + 10, i + 20].map((k): Vec3 => [v[k], v[k + 1], v[k + 2]]);
    const [p, q] = [b.map((x, d) => x - a[d]), c.map((x, d) => x - a[d])];
    const f =
      (p[1] * q[2] - p[2] * q[1]) * v[i + 3] +
      (p[2] * q[0] - p[0] * q[2]) * v[i + 4] +
      (p[0] * q[1] - p[1] * q[0]) * v[i + 5];
    if (f < 0) {
      const spare = v.slice(i + 10, i + 20);
      v.copyWithin(i + 10, i + 20, i + 30);
      spare.forEach((x, k) => (v[i + 20 + k] = x));
    }
  }
  return v;
};

/** Appends the gladius in the right hand at `pos` turned by `q`, its blade `open`. */
export const heldGladius = (out: Out, pos: Vec3, q: Quat, lod: Lod, open: number) => {
  const [at, ax] = [grip(pos, q), axes(q)];
  place(out, hilt(lod), at, ax, [0, 0, 0], 1);
  place(out, blade(lod, open), at, ax, [0, 0, 0], 1);
};
