// What lies past an open map's ground, as tiles in rings wider and wider with the distance: a setting
// gives its height and paints them (Tranquility's plain, Landfall's sea and jungle). Pure.
import { unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { lerp } from '../shape/vec';
import type { Field } from './field';

/** A ring: how far out it goes past the site, and its tiles' side, about. */
export type Ring = [out: number, side: number];
/** A tile's corner: its place (y over the ground's level) and the slope's normal. */
export interface Corner {
  p: Vec3;
  n: Vec3;
}

/** Metres past the site's rectangle. */
export const beyond = (f: Field, x: number, z: number) =>
  Math.hypot(Math.max(-x, x - f.w, 0), Math.max(-z, z - f.l, 0));

/** Each tile of the rings off the level ground to `put`, its four corners in turn, its heights by `under`. */
export const rings = (
  f: Field,
  list: Ring[],
  under: (f: Field, x: number, z: number) => number,
  put: (c: Corner[]) => void,
) => {
  /**
   * A ring's tiles along an axis of the site, `size` long: cut at the last ring's edges, so that no
   * tile lies over that one's (a water drawn twice there showed as a line).
   */
  const cuts = (ring: number, size: number) => {
    const [out, side] = list[ring];
    const had = ring ? list[ring - 1][0] : 0;
    const run = (lo: number, hi: number) => {
      const n = Math.max(1, Math.round((hi - lo) / side));
      return Array.from({ length: n }, (_, i) => lerp(lo, hi, i / n));
    };
    return [
      ...run(-out, -had),
      ...run(-had, size + had),
      ...run(size + had, size + out),
      size + out,
    ];
  };
  list.forEach(([out], ring) => {
    const [xs, zs] = [cuts(ring, f.w), cuts(ring, f.l)];
    const had = ring ? list[ring - 1][0] : 0;
    const wider = ring + 1 < list.length ? [cuts(ring + 1, f.w), cuts(ring + 1, f.l)] : undefined;
    const seen = new Map<number, Corner>();
    /** The height, on this ring's outer side read along the next one's tiles: no gap between the two. */
    const height = (x: number, z: number): number => {
      if (wider) {
        const along = (v: number, at: number[]) => {
          const k = at.findIndex((_, n) => at[n + 1] > v + 1e-6);
          return [at[k], at[k + 1]];
        };
        if (x === -out || x === f.w + out) {
          const [a, b] = along(z, wider[1]);
          return lerp(under(f, x, a), under(f, x, b), (z - a) / (b - a));
        }
        if (z === -out || z === f.l + out) {
          const [a, b] = along(x, wider[0]);
          return lerp(under(f, a, z), under(f, b, z), (x - a) / (b - a));
        }
      }
      return under(f, x, z);
    };
    const corner = (i: number, j: number) => {
      const key = i + j * 4096;
      let v = seen.get(key);
      if (!v) {
        const [x, z] = [xs[i], zs[j]];
        const e = Math.min(list[ring][1] / 2, 4);
        const n = unit([
          under(f, x - e, z) - under(f, x + e, z),
          2 * e,
          under(f, x, z - e) - under(f, x, z + e),
        ]);
        seen.set(key, (v = { p: [x, height(x, z), z], n }));
      }
      return v;
    };
    // Where this ring starts: the tiles wholly within the last one's are its own.
    const within = (a: number, b: number, size: number) =>
      a >= -had - 1e-6 && b <= size + had + 1e-6;
    for (let j = 0; j + 1 < zs.length; j++) {
      for (let i = 0; i + 1 < xs.length; i++) {
        if (ring) {
          if (within(xs[i], xs[i + 1], f.w) && within(zs[j], zs[j + 1], f.l)) {
            continue;
          }
        } else if (
          // Not under the level ground.
          [0, 1].every(a => [0, 1].every(b => f.past(xs[i + a], zs[j + b]) < 0.6))
        ) {
          continue;
        }
        put([corner(i, j), corner(i + 1, j), corner(i + 1, j + 1), corner(i, j + 1)]);
      }
    }
  });
};
