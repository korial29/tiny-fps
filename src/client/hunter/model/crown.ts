// The crown of the Hunter's bare head: a band of worn metal plates over the brow from temple to
// temple, the dreadlocks' roots behind it, and the short uneven spikes that stand on it.
import { TWILL, mix, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { bell } from '../../shape/bell';
import { ease } from '../../shape/ease';
import { grid } from '../../shape/grid';
import { gridNormals } from '../../shape/normal';
import { tube } from '../../shape/sweep';
import { neg } from '../../shape/vec';
import { BAND, SPIKES, WORN, WORN_LIGHT } from '../data/face';
import { skullAt } from './face';

/** A spike from `root` along `way`, `back` curving its tip rearward, its half widths across the skull and out of it, `blunt` of them left at its end. */
const spike = (
  out: number[],
  root: Vec3,
  way: Vec3,
  long: number,
  wide: number,
  thick: number,
  blunt: number,
  lod: 0 | 1,
) => {
  const steps = lod ? 6 : 3;
  const path = Array.from({ length: steps + 1 }, (_, i): Vec3 => {
    const t = i / steps;
    // It sinks a little into the plates, and its tip curls up.
    const d = long * (blunt && i === steps ? 1 - 1 / steps + 0.02 : t) - 0.018 * (1 - t);
    return [root[0] + way[0] * d, root[1] + way[1] * d + long * 0.1 * t * t, root[2] + way[2] * d];
  });
  tube(
    out,
    path,
    i => {
      const t = i / steps;
      // Narrower at the foot, which closes in the plates.
      // A broken one is closed by its last ring, flat.
      const k = i === steps ? 0 : i ? 1 - (1 - blunt) * (blunt ? t : 1 - (1 - t) ** 0.85) : 0.45;
      return [Math.max(thick * k, 1e-5), Math.max(wide * k, 1e-5)];
    },
    lod ? 10 : 6,
    (_, i, a) =>
      // Bright down its outer face and to its tip, grimy at the foot.
      mix(
        WORN,
        WORN_LIGHT,
        Math.min(1, 0.35 + 0.5 * bell(Math.min(a, 1 - a), 0.16) + 0.5 * (i / steps) ** 2),
      ),
    unit([root[0], 0, root[2]]),
    false,
    TWILL,
  );
};

/** The band's lower edge at `a` radians from the front. */
const edge = (a: number) => BAND.front + (BAND.temple - BAND.front) * ease(Math.abs(a) / 1.15);

/** The band of plates. */
export function band(out: number[], lod: 0 | 1) {
  const cols = BAND.plates * (lod ? 6 : 3);
  const rows = lod ? 6 : 3;
  const colour: Vec3[][] = [];
  const at = Array.from({ length: rows + 1 }, (_, i) => {
    colour.push([]);
    return Array.from({ length: cols + 1 }, (_, j): Vec3 => {
      const [v, u] = [i / rows, j / cols];
      const a = (u * 2 - 1) * BAND.turn;
      const plate = (((u * BAND.plates + 0.5) % 1) + 1) % 1;
      // Each plate a scale: a low roof with a groove either side, thick at its pointed lower lip,
      // sinking into the skull above.
      const roof = 1 - Math.abs(plate * 2 - 1);
      const y = edge(a) + v * BAND.high - BAND.point * (1 - v) * (roof - 0.5);
      const p = skullAt(y, a);
      const n = unit([p[0], 0, p[2]]);
      const lift =
        -0.004 +
        ease((BAND.turn - Math.abs(a)) / 0.25) *
          (BAND.off + 0.004) *
          (v < 0.2 ? v * 5 : ((1 - v) / 0.8) ** 0.75) *
          (0.35 + 0.65 * ease(roof * 2));
      colour[i].push(
        mix(WORN, WORN_LIGHT, roof < 0.2 ? 0 : 0.35 + 0.65 * bell(v - 0.4, 0.4) * roof),
      );
      return [p[0] + n[0] * lift, y, p[2] + n[2] * lift];
    });
  });
  const normals = gridNormals(at).map(row => row.map(neg));
  grid(out, rows, cols, (i, j) => [at[i][j], normals[i][j], colour[i][j]], TWILL);
}

/** The spikes that stand on it. */
export function spikes(out: number[], lod: 0 | 1) {
  for (const [a, y, long, wide, thick, aside, back, blunt] of SPIKES) {
    const p = skullAt(y, a);
    const n = unit([p[0], 0, p[2]]);
    const way = unit([n[0] * aside, 1, n[2] * aside + back]);
    spike(out, [p[0] - n[0] * 0.004, y, p[2] - n[2] * 0.004], way, long, wide, thick, blunt, lod);
  }
}
