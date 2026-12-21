// A steel hedgehog (docs/ASSAULT.md "Cover on the beach"): three galvanised beams crossed at right
// angles through one middle, standing on three of their ends, each a square tube with rounded
// corners (no bare box), its ends hazard yellow, a hub where they cross (the user, 2026-12-21:
// modern, not WWII's rusty iron). Over the ghost box of
// shared/beachhead/cover.ts HEDGEHOG.
import { hash } from '../../shared/maths/hash';
import { HEDGEHOG } from '../../shared/beachhead/cover';
import { place, solid, type Vec3 } from '../mesh';
import { section, skin } from '../shape/sweep';
import { BEAM, HAZARD, RUST, RUST_WANDER } from './data';
import { flat } from './paint';

/** A straight beam from `a` to `b`, its section a rounded square BEAM.half wide, ends closed and yellow. */
const beam = (o: number[], a: Vec3, b: Vec3, rgb: number[]) => {
  const d: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const l = Math.hypot(...d);
  const t: Vec3 = [d[0] / l, d[1] / l, d[2] / l];
  // Across: level, then it crossed with the tangent; X x Y = -t faces the skin out.
  const h = Math.hypot(t[0], t[2]) || 1;
  const X: Vec3 = [-t[2] / h, 0, t[0] / h];
  const Y: Vec3 = [X[1] * t[2] - X[2] * t[1], X[2] * t[0] - X[0] * t[2], X[0] * t[1] - X[1] * t[0]];
  const ring = (c: Vec3) => section(c, X, Y, BEAM.half, BEAM.half, BEAM.sides, BEAM.e);
  const p = (d: number): Vec3 => [a[0] + t[0] * d, a[1] + t[1] * d, a[2] + t[2] * d];
  const [a1, b1] = [p(HAZARD.tip), p(l - HAZARD.tip)];
  skin(o, [[a], ring(a), ring(a1), [a1]], flat(HAZARD.rgb));
  skin(o, [[a1], ring(a1), ring(b1), [b1]], flat(rgb));
  skin(o, [[b1], ring(b1), ring(b), [b]], flat(HAZARD.rgb));
};

/** The hedgehog at (x, z) on the ground `gy`, its first beam turned `yaw`, seeded by `s`. */
export const hedgehog = (
  o: number[],
  [x, z, yaw]: [number, number, number],
  gy: (x: number, z: number) => number,
  s: number,
) => {
  const half = HEDGEHOG.beam / 2;
  // Each beam at 54.7° from the upright, 120° apart round it: mutually square, ends level.
  const [up, out] = [1 / Math.sqrt(3), Math.sqrt(2 / 3)];
  const mid: Vec3 = [x, gy(x, z) + half * up - 0.08, z];
  for (let k = 0; k < 3; k++) {
    const a = yaw + (k * 2 * Math.PI) / 3;
    const e: Vec3 = [out * Math.cos(a), up, out * Math.sin(a)];
    const shade = 1 + RUST_WANDER * (hash(s, k, 93) - 0.5);
    beam(
      o,
      [mid[0] - e[0] * half, mid[1] - e[1] * half, mid[2] - e[2] * half],
      [mid[0] + e[0] * half, mid[1] + e[1] * half, mid[2] + e[2] * half],
      RUST.map(v => v * shade),
    );
  }
  place(
    o,
    solid(1, 0, [0.2]),
    mid,
    [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ],
    [0, 0, 0],
    1,
    RUST.map(v => v * 0.6),
  );
};
