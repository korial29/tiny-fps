// A strand of lightning: ribbons turned to the eye along a jagged line, a halo under a core.
import { ribbon } from '../beams/geometry';
import type { Vec3 } from '../mesh';
import type { Out } from '../verts';

/** Appends `line`, each of `layers` ([half width, colour]) `wide(i)` times as wide at its point i; thinner within 5 m of `eye`, down to `lo`. */
export const strand = (
  out: Out,
  line: Vec3[],
  layers: readonly (readonly [number, number[]])[],
  wide: (i: number) => number,
  eye: Vec3,
  lo: number,
) => {
  for (let i = 1; i < line.length; i++) {
    for (let z = 0; z < layers.length; z++) {
      const [w, rgb] = layers[z];
      ribbon(out, line[i - 1], line[i], w * wide(i - 1), rgb, eye, 0.01 * z, w * wide(i), lo);
    }
  }
};
