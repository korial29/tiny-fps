// The ground of a generated Tranquility (WorldDef.relief.at): in the arena its field (field.ts),
// past it the hand-made map's crater, its hills and wall, read from its lattice where a node is
// asked for (built once, every generated map shares it). Only + - * /, Math.sqrt and the noise's
// integer hashes, as moon/ground.ts: every engine builds the same lattice. No DOM, no Node API.
import { clamp } from '../../maths/clamp';
import { noise } from '../../maths/noise';
import { MOON } from '../../moon';
import { raise } from '../../relief';
import type { Rift } from '../../moon/rift';
import type { Relief } from '../../relief';
import { CRATER_OUT, HUMMOCKS, RAMP_FADE, SWELL } from './data';
import type { Field, Rock } from './types';

const sm = (t: number) => clamp(t) * clamp(t) * (3 - 2 * clamp(t));
const far = (a: number, b: number) => Math.sqrt(a * a + b * b);

/**
 * Whether a node in the rectangle x0, z0, x1, z1 (z from the centre line) bears the ground under or
 * round boulder k (moon/rocks.ts cragAt() reads it 1.2 radii each way, the lattice is 4 m).
 */
export const under = (k: Rock, [x0, z0, x1, z1]: readonly number[]) =>
  Math.max(x0 - k.x, k.x - x1, z0 + 140 - k.z, k.z - 140 - z1) < 1.2 * k.r + 4;

let hand: Relief | undefined;
/** The hand-made ground at (x, z), from its lattice on a node. */
const outside = (x: number, z: number) => {
  hand ??= raise(MOON.relief!);
  const [i, j] = [(x - hand.x0) / hand.cell, (z - hand.z0) / hand.cell];
  return i % 1 || j % 1 || i < 0 || j < 0 || i >= hand.nx || j >= hand.nz
    ? MOON.relief!.at(x, z)
    : hand.h[i + j * hand.nx];
};

/**
 * The height of a generated map's ground at (x, z), from its field and its lip (red's: blue's half
 * is the mirror). In the arena: hummocks, faded out by the lips, the arena's edge and the level
 * ground; the mounds; the craters, a bowl under the floor and a rim over it, both wandering with
 * the bearing (their slab is lowered under them, field.ts hollowOf()); the jump ramps by the cracks
 * (kickers.ts), the hummocks and the swells back RAMP_FADE m past them.
 */
export const groundOf =
  (
    f: Field,
    lip: readonly number[],
    ramped: Rift['ramped'],
    ramps: readonly (readonly number[])[],
  ) =>
  (x: number, z: number): number => {
    const zc = Math.abs(z - 140);
    const out = Math.max(Math.abs(x - 80) - 80, zc - 140);
    if (out >= 0) {
      return outside(x, z);
    }
    if (zc < 8) {
      // No relief in the rille: its nodes are the lips'.
      return 0;
    }
    const level = f.flats.reduce(
      (m, [x0, z0, x1, z1]) =>
        m *
        sm(
          (far(Math.max(x0 - x, x - x1, 0), Math.max(z0 - zc, zc - z1, 0)) -
            (x0 < x1 ? 5.7 : 7.5)) /
            2,
        ),
      1,
    );
    const flat = f.rocks.some(k => under(k, [x, zc, x, zc]))
      ? 1
      : ramps.reduce(
          (m, [x0, z0, x1, z1]) =>
            m * sm(far(Math.max(x0 - x, x - x1, 0), Math.max(z0 - zc, zc - z1, 0)) / RAMP_FADE),
          1,
        );
    const strips = f.strips.reduce(
      (m, [x0, z0, x1, z1]) =>
        m * sm((far(Math.max(x0 - x, x - x1, 0), Math.max(z0 - zc, zc - z1, 0)) - 5.7) / 2),
      1,
    );
    const i = Math.min(Math.max(Math.floor(x), 0), 159);
    let h =
      HUMMOCKS *
      (Math.max(noise(x / 5, zc / 5, 61) - 0.42, 0) / 0.58 +
        0.5 * Math.max(noise(x / 9, zc / 9, 67) - 0.5, 0)) *
      sm(-out / 6) *
      sm((zc - 14 - Math.max(lip[i], 0)) / 3) *
      level *
      flat *
      strips;
    // The swells, 16 to 26 m from the centre line on: not along a ruled line.
    const [sx, sz] = f.swell;
    h +=
      SWELL *
      sm((zc - 16 - 10 * noise(x / 19, 0.5 + sz, 37)) / 8) *
      sm(-out / 10) *
      level *
      flat *
      strips *
      Math.min(
        (Math.max(4.8 * noise(x / 15 + sx, zc / 15 + sz, 21) - 0.9, 0) +
          Math.max(3 * noise(x / 31 + sx, zc / 31 + sz, 23) - 0.6, 0)) /
          2.6,
        1,
      );
    for (const m of f.mounds) {
      const d = far(x - m.x, zc + 140 - m.z) / m.r;
      h += d < 1 ? m.h * (1 - d * d) * (1 - d * d) : 0;
    }
    for (const b of f.bowls) {
      const [dx, dz] = [x - b.x, zc + 140 - b.z];
      const d = far(dx, dz);
      const [ux, uz] = d ? [dx / d, dz / d] : [1, 0];
      // The radius wanders by a tenth with the bearing, the rim's height by a third.
      const q = (d / b.r) * (0.92 + 0.16 * noise(2.5 * ux + 0.37 * b.x, 2.5 * uz + 0.21 * b.z, 9));
      const rim = b.rim * (0.8 + 0.4 * noise(4 * ux - 0.1 * b.z, 4 * uz + 0.1 * b.x, 10));
      h += q < 1 ? -b.deep + (b.deep + rim) * q * q : rim * sm((CRATER_OUT - q) / (CRATER_OUT - 1));
    }
    return h + ramped(x, zc);
  };
