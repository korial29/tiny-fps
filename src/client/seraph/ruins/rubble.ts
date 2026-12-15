// Seraphfall's ruins (docs/SERAPH.md): what fell. Heaps of blocks and voussoirs in the gaps between
// the sections, some sunk, some tilted, some lying on others; stones at the walls' feet; and the two
// fallen blocks that are boxes, drawn square within SKIN of them. Red's; ruin.ts mirrors blue's.
import type { Vec3 } from '../../mesh';
import { unit } from '../../mesh';
import { FOOT, THICK, type Wall } from '../../../shared/seraph/ruins';
import { LEVEL } from '../../../shared/seraph/frame';
import { rnd } from '../mesh';
import { block, turned } from './block';
import { FEET, HEAPS, STONES } from './data';
import { frameOf, stone, type Frame } from './frame';

/** The ground at depth `d` before wall `w`: the perch's top in front of it, the rim's under and behind. */
const ground = (w: string, d: number) => (d < (w == 'back' ? 0 : -0.7) ? LEVEL.perch : FOOT);

/** A fallen stone of `f` at (s, d), `size` across, sunk or lying on `on` (world y), tipped up to `tip` (radians), its own chances `id`. */
const fallen = (
  o: number[],
  f: Frame,
  red: boolean,
  s: number,
  d: number,
  size: number,
  on: number,
  id: number,
  tip = 0.35,
) => {
  const r = (k: number) => 2 * rnd(id, k) - 1;
  const wedge = rnd(id, 1) < 0.35;
  const half = [
    size * (0.6 + 0.3 * rnd(id, 2)),
    size * (0.42 + 0.2 * rnd(id, 3)) * (tip < 0.1 ? 0.7 : 1),
    size * (0.4 + 0.2 * rnd(id, 4)),
  ];
  const ax = turned(
    unit(f.dir(1, 0, 0)),
    [0, 1, 0],
    unit(f.dir(0, 0, -1)),
    Math.PI * r(5),
    tip * r(6),
    tip * r(7),
  );
  const sink = STONES.sink * rnd(id, 8);
  block(
    o,
    {
      c: f.at(s, on + half[1] * (1 - 2 * sink) * Math.abs(ax.v[1]), d),
      ...ax,
      half,
      taper: wedge ? 1.35 : undefined,
      bevel: 0.05,
      flanks: true,
      back: true,
    },
    (p, m) => stone(p, m, red, 0.6),
  );
  return on + half[1] * 2 * (1 - sink);
};

/** Red's rubble: every heap and the stones at the walls' feet. */
export const rubble = (o: number[], red: boolean) => {
  HEAPS.forEach(([w, a, b, n], h) => {
    const f = frameOf(w as Wall);
    const tops: number[][] = [];
    for (let i = 0; i < n; i++) {
      const id = 401 + h * 37 + i;
      const size = STONES.min + (STONES.max - STONES.min) * rnd(id, 11) * (i < n / 2 ? 1 : 0.6);
      // The first half lie on the ground, the rest on one of them.
      const under = i >= n / 2 ? tops[Math.floor(rnd(id, 12) * tops.length)] : undefined;
      const s = under
        ? under[0] + 0.15 * (2 * rnd(id, 13) - 1)
        : a + size / 2 + (b - a - size) * rnd(id, 14);
      const d = under ? under[1] + 0.2 * (2 * rnd(id, 15) - 1) : 0.5 + (THICK - 0.4) * rnd(id, 16);
      const on = under ? under[2] - 0.08 : ground(w, d);
      tops.push([s, d, fallen(o, f, red, s, d, size, on, id)]);
    }
  });
  FEET.forEach(([w, s, size], i) => {
    const f = frameOf(w as Wall);
    // On the perch: the back wall stands on its edge, the sides 0.7 m short of it.
    const d = (w == 'back' ? -0.25 : -0.8) - 0.2 * rnd(601 + i, 1);
    fallen(o, f, red, s, d, size, ground(w, d), 601 + i, 0.08);
  });
};

/** A fallen block that is a box, `lo` to `hi`: one squared stone, turned a hair within SKIN. */
export const boxed = (o: number[], lo: Vec3, hi: Vec3, red: boolean, id: number) => {
  const c: Vec3 = [0, 1, 2].map(k => (lo[k] + hi[k]) / 2) as Vec3;
  const ax = turned(
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, -1],
    0.02 * (2 * rnd(id, 1) - 1),
    0.015 * (2 * rnd(id, 2) - 1),
  );
  block(
    o,
    {
      c,
      ...ax,
      half: [(hi[0] - lo[0]) / 2 - 0.03, (hi[1] - lo[1]) / 2 - 0.02, (hi[2] - lo[2]) / 2],
      bevel: 0.1,
      flanks: true,
      back: true,
    },
    (p, m) => stone(p, m, red, 0.7),
  );
};
