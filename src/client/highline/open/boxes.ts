// The pieces the dressing is made of that the steelwork's kit (../parts.ts) has not: a box in one flat
// colour, lit or glowing, and a slab that climbs along a ramp. Drawn only.
import type { Vec3 } from '../../mesh';
import { cross, sub, unit } from '../../mesh';
import { face } from '../../render/vision';
import type { Out } from '../parts';

/** A box in the flat colour `rgb`, on the lit layer (-1) or the glowing one (-2). */
export const flat = (out: Out, min: Vec3, max: Vec3, rgb: number[], layer = -1) => {
  for (let axis = 0; axis < 3; axis++) {
    face(out, min, max, axis, 0, layer, rgb);
    face(out, min, max, axis, 1, layer, rgb);
  }
};

/** A quad a b c d seen from the side of the normal (b - a) x (c - a), its texture in metres along `u` and `v`. */
const quad = (out: Out, p: Vec3[], uv: (q: Vec3) => [number, number], layer: number, w: number) => {
  const n = unit(cross(sub(p[1], p[0]), sub(p[2], p[0])));
  for (const i of [0, 1, 2, 0, 2, 3]) {
    out.push(...p[i], ...n, ...uv(p[i]), layer, w);
  }
};

/** A climb along axis `a` (0 x, 2 z): the floor's height y0 at s0, y1 at s1. */
export interface Climb {
  a: 0 | 2;
  s0: number;
  s1: number;
  y0: number;
  y1: number;
}
const heightAt = ({ s0, s1, y0, y1 }: Climb, s: number) => y0 + ((y1 - y0) * (s - s0)) / (s1 - s0);

/**
 * A slab along the climb `c` from s `from` to `to`, across `lo` to `hi`, its top `up` over the climb
 * and its bottom at `down` over it, or flat at `low` when given: its top on the layer `top`, its
 * sides on `side`, in the light `w`.
 */
export const slope = (
  out: Out,
  c: Climb,
  [from, to]: [number, number],
  [lo, hi]: [number, number],
  [up, down]: [number, number],
  [top, side]: [number, number],
  w: number,
  low?: number,
) => {
  const o = 2 - c.a;
  const at = (s: number, t: number, y: number): Vec3 => {
    const v: Vec3 = [0, y, 0];
    [v[c.a], v[o]] = [s, t];
    return v;
  };
  const y = (s: number, d: number) => heightAt(c, s) + d;
  const b = (s: number) => low ?? y(s, down);
  // Along x the turn round the box is the other way: the winding with it.
  const push = (p: Vec3[], uv: (q: Vec3) => [number, number], layer: number) =>
    quad(out, c.a === 0 ? p : [p[0], p[3], p[2], p[1]], uv, layer, w);
  const flatUv = (q: Vec3): [number, number] => [q[0], q[2]];
  const along = (q: Vec3): [number, number] => [q[c.a], q[1]];
  const across = (q: Vec3): [number, number] => [q[o], q[1]];
  push(
    [
      at(from, lo, y(from, up)),
      at(from, hi, y(from, up)),
      at(to, hi, y(to, up)),
      at(to, lo, y(to, up)),
    ],
    flatUv,
    top,
  );
  push(
    [at(from, hi, b(from)), at(to, hi, b(to)), at(to, hi, y(to, up)), at(from, hi, y(from, up))],
    along,
    side,
  );
  push(
    [at(to, lo, b(to)), at(from, lo, b(from)), at(from, lo, y(from, up)), at(to, lo, y(to, up))],
    along,
    side,
  );
  push(
    [
      at(from, lo, b(from)),
      at(from, hi, b(from)),
      at(from, hi, y(from, up)),
      at(from, lo, y(from, up)),
    ],
    across,
    side,
  );
  push(
    [at(to, hi, b(to)), at(to, lo, b(to)), at(to, lo, y(to, up)), at(to, hi, y(to, up))],
    across,
    side,
  );
};
