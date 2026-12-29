// The Krigare's armour: a thick slab of iron whose front edge laps the next one's rear.
import type { Vec3 } from '../../mesh';
import { sinHash2 } from '../../shape/sinhash';
import { along } from '../../shape/vec';
import { facing, plateOn, wedge } from '../solid';
import type { Quad } from '../solid';

/** What a slab's own edge takes of its lift. */
const THICK = 0.05;

/** A slab on the quad `q`, its edge at u 0 lifted by `a` off it and the one at u 1 by `b`; riveted and worn seen close. */
export const slab = (
  out: number[],
  q: Quad,
  [a, b]: readonly [number, number],
  rgb: readonly number[],
  { from, lod, seed, rivets = 0.55 }: { from: Vec3; lod: number; seed: number; rivets?: number },
) => {
  const lift = [a, b, b, a];
  if (lod > 2) {
    const own = lift.map(v => v - THICK);
    plateOn(out, q, rgb, { from, t: THICK, lift: own, lod, seed, wear: 0.5, rivets });
    return;
  }
  const n = facing(q, from);
  const off = (d: (i: number) => number) => q.map((p, i) => along(p, n, d(i))) as unknown as Quad;
  const tone = 1 + 0.1 * (2 * sinHash2(seed + 2, 9) - 1);
  const own = rgb.map(c => c * tone);
  wedge(
    out,
    off(() => -0.03),
    off(i => lift[i]),
    own,
    { but: [0, 5] },
  );
};
