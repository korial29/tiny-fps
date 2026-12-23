// The crown of the Hunter's bare head: a band of dark plates round the skull, over the dreadlocks'
// roots behind, and the spikes that stand on it, the middle one the tallest.
import { mix, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { bell } from '../../shape/bell';
import { ease } from '../../shape/ease';
import { grid } from '../../shape/grid';
import { gridNormals } from '../../shape/normal';
import { tube } from '../../shape/sweep';
import { neg } from '../../shape/vec';
import { BAND, HORN, HORN_LIGHT, SPIKES, TOP_SPIKES } from '../data/face';
import { skullAt } from './face';

/** A spike from `root` along `way`, `back` curving its tip rearward, its half widths across the skull and out of it. */
const spike = (
  out: number[],
  root: Vec3,
  way: Vec3,
  long: number,
  wide: number,
  thick: number,
  lod: 0 | 1,
) => {
  const steps = lod ? 6 : 3;
  const path = Array.from({ length: steps + 1 }, (_, i): Vec3 => {
    const t = i / steps;
    // It sinks a little into the plates, and its tip curls up.
    const d = long * t - 0.018 * (1 - t);
    return [root[0] + way[0] * d, root[1] + way[1] * d + long * 0.1 * t * t, root[2] + way[2] * d];
  });
  tube(
    out,
    path,
    i => {
      const t = i / steps;
      // Narrower at the foot, which closes in the plates.
      const k = i ? (1 - t) ** 0.85 : 0.45;
      return [Math.max(thick * k, 1e-5), Math.max(wide * k, 1e-5)];
    },
    lod ? 10 : 6,
    (_, i, a) =>
      // A light ridge down its outer face and its tip, dark flanks.
      mix(
        HORN,
        HORN_LIGHT,
        Math.min(1, 0.95 * bell(Math.min(a, 1 - a), 0.12) + 0.5 * (i / steps) ** 3),
      ),
    unit([root[0], 0, root[2]]),
  );
};

/** The band's lower edge at `a` radians from the front. */
const edge = (a: number) => {
  const t = Math.abs(a);
  return t < 1.15
    ? BAND.front + (BAND.temple - BAND.front) * ease(t / 1.15)
    : BAND.temple + (BAND.back - BAND.temple) * ease((t - 1.15) / 1.2);
};

export function crown(out: number[], lod: 0 | 1) {
  const cols = BAND.plates * (lod ? 6 : 3);
  const rows = lod ? 6 : 3;
  const colour: Vec3[][] = [];
  const at = Array.from({ length: rows + 1 }, (_, i) => {
    colour.push([]);
    return Array.from({ length: cols + 1 }, (_, j): Vec3 => {
      const [v, u] = [i / rows, j / cols];
      const a = (u * 2 - 1) * Math.PI;
      const plate = (((u * BAND.plates + 0.5) % 1) + 1) % 1;
      // Each plate a scale: a low roof with a groove either side, thick at its pointed lower lip,
      // sinking into the skull above.
      const roof = 1 - Math.abs(plate * 2 - 1);
      const high = BAND.high[0] + ((BAND.high[1] - BAND.high[0]) * (1 - Math.cos(a))) / 2;
      const y = edge(a) + v * high - BAND.point * (1 - v) * (roof - 0.5);
      const p = skullAt(y, a);
      const n = unit([p[0], 0, p[2]]);
      const lift =
        -0.004 +
        (BAND.off + 0.004) *
          (v < 0.2 ? v * 5 : ((1 - v) / 0.8) ** 0.75) *
          (0.35 + 0.65 * ease(roof * 2));
      colour[i].push(mix(HORN, HORN_LIGHT, roof < 0.2 ? 0 : 0.55 * bell(v - 0.75, 0.3) * roof));
      return [p[0] + n[0] * lift, y, p[2] + n[2] * lift];
    });
  });
  const normals = gridNormals(at).map(row => row.map(neg));
  grid(out, rows, cols, (i, j) => [at[i][j], normals[i][j], colour[i][j]]);

  for (const [a, y, long, wide, thick, lean] of SPIKES) {
    for (const s of a > 0 && a < 3 ? [1, -1] : [1]) {
      const p = skullAt(y, s * a);
      const n = unit([p[0], 0, p[2]]);
      const way = unit([n[0] * lean, 1 - 0.5 * lean, n[2] * lean + 0.32 * (1 - lean)]);
      spike(out, [p[0] - n[0] * 0.004, y, p[2] - n[2] * 0.004], way, long, wide, thick, lod);
    }
  }
  for (const [x, z, long, wide, back] of TOP_SPIKES) {
    for (const s of x ? [1, -1] : [1]) {
      spike(
        out,
        [s * x, 1.955 - x * 0.27 - Math.abs(z) * 0.12, z],
        unit([s * x * 4, 1, back]),
        long,
        wide,
        wide * 0.8,
        lod,
      );
    }
  }
}
