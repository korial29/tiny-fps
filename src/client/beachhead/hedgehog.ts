// The beach's steel obstacle (docs/ASSAULT.md "Cover on the beach"; the user, 2026-12-21: "oui en
// acier", a modern steel obstacle in place of the Czech hedgehogs, no cross): a welded wedge
// barrier, two right-triangle side frames of galvanised square tube with rounded corners (no bare
// box), joined by cross beams, its slope to the sea, its top beam striped hazard yellow, skids under
// its feet and a node at each joint. Over the ghost box of shared/beachhead/cover.ts HEDGEHOG: the
// tall upright inside it, only the low slope's foot past it.
import { hash } from '../../shared/maths/hash';
import { HEDGEHOG } from '../../shared/beachhead/cover';
import { place, solid, type Vec3 } from '../mesh';
import { section, skin } from '../shape/sweep';
import { BEAM, HAZARD, RUST, RUST_WANDER, WEDGE } from './data';
import { flat } from './paint';

const NODE = solid(1, 0, [1]);
const AXES: Vec3[] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];

/** A straight beam from `a` to `b`, its section a rounded square BEAM.half wide, ends closed, in `n` bands of the colours `rgb` in turn. */
const beam = (
  o: number[],
  a: Vec3,
  b: Vec3,
  rgb: number[][],
  n = 1,
  [wx, wy] = [BEAM.half, BEAM.half],
) => {
  const d: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const l = Math.hypot(...d);
  const t: Vec3 = [d[0] / l, d[1] / l, d[2] / l];
  // Across: level, then it crossed with the tangent; X x Y = -t faces the skin out.
  const h = Math.hypot(t[0], t[2]) || 1;
  const X: Vec3 = h > 0.01 ? [-t[2] / h, 0, t[0] / h] : [1, 0, 0];
  const Y: Vec3 = [X[1] * t[2] - X[2] * t[1], X[2] * t[0] - X[0] * t[2], X[0] * t[1] - X[1] * t[0]];
  const ring = (c: Vec3) => section(c, X, Y, wx, wy, BEAM.sides, BEAM.e);
  const p = (d: number): Vec3 => [a[0] + t[0] * d, a[1] + t[1] * d, a[2] + t[2] * d];
  for (let k = 0; k < n; k++) {
    const [u, v] = [p((l * k) / n), p((l * (k + 1)) / n)];
    skin(o, [[u], ring(u), ring(v), [v]], flat(rgb[k % rgb.length]));
  }
};

/** The barrier at (x, z) on the ground `gy`, turned `yaw` (a little off facing the sea), seeded by `s`. */
export const hedgehog = (
  o: number[],
  [x, z, yaw]: [number, number, number],
  gy: (x: number, z: number) => number,
  s: number,
) => {
  const w = WEDGE;
  const a = w.turn * Math.sin(yaw);
  const [c, sn] = [Math.cos(a), Math.sin(a)];
  const y0 = gy(x, z) + BEAM.half - 0.04;
  /** The point `u` m toward the land (x) and `v` m along z of the barrier's middle, `y` m up its frame. */
  const at = (u: number, v: number, y: number): Vec3 => [
    x + u * c - v * sn,
    y0 + y,
    z + u * sn + v * c,
  ];
  const steel = RUST.map(v => v * (1 + RUST_WANDER * (hash(s, 0, 93) - 0.5)));
  const dark = steel.map(v => v * 0.55);
  const top = HEDGEHOG.high - BEAM.half;
  const [f, b, half] = [w.front, w.back, w.wide / 2];
  const m: [number, number] = [f + (b - f) * w.mid, top * w.mid];
  for (const v of [-half, half]) {
    beam(o, at(f, v, 0), at(b, v, 0), [steel]);
    beam(o, at(b, v, 0), at(b, v, top), [steel]);
    beam(o, at(f, v, 0), at(b, v, top), [steel]);
    // The skid under the foot, past each end.
    beam(o, at(f - w.skid, v, -BEAM.half * 0.6), at(b + w.skid, v, -BEAM.half * 0.6), [dark]);
    // The brace from the slope's middle down to the upright's foot.
    beam(o, at(m[0], v, m[1]), at(b, v, 0), [steel]);
    for (const [u, y] of [[f, 0], [b, 0], [b, top], m]) {
      place(o, NODE, at(u, v, y), AXES, [0, 0, 0], w.node, dark);
    }
  }
  beam(o, at(b, -half, top), at(b, half, top), [HAZARD.rgb, dark], w.stripes);
  beam(o, at(b, -half, 0), at(b, half, 0), [steel]);
  beam(o, at(f, -half, 0), at(f, half, 0), [HAZARD.rgb]);
  beam(o, at(m[0], -half, m[1]), at(m[0], half, m[1]), [steel]);
  // The deflector plate over the slope, between the side frames: what a vehicle rides up and stops on.
  const r = Math.atan2(top, b - f);
  const lift = BEAM.half + w.plate;
  const [du, dy] = [-Math.sin(r) * lift, Math.cos(r) * lift];
  beam(
    o,
    at(f + 0.25 + du, 0, (0.25 * top) / (b - f) + dy),
    at(b - 0.12 + du, 0, top - (0.12 * top) / (b - f) + dy),
    [steel.map(v => v * 0.8)],
    1,
    [half - 0.04, w.plate],
  );
};
