// What the dropship's pieces share: the frame a piece is laid in, a
// lathed piece on an axis (mesh.ts smooth and place). Model space as in shared/tactics/dropship/data.ts.
import { dress, place, smooth } from '../mesh';
import type { Vec3 } from '../mesh';
import { layer } from '../shape/emit';

export type Axes = [Vec3, Vec3, Vec3];
/** The model's own axes: right, up, back (z). */
export const LEVEL: Axes = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];

/**
 * A lathed piece: `profile` [radius, length] along `axes`' third (its forward, -z of place()) from
 * `c`, `sides` round, smooth shaded in `rgb` on layer `l`.
 */
export const turned = (
  out: number[],
  profile: [number, number][],
  sides: number,
  c: Vec3,
  axes: Axes,
  rgb: number[],
  l = -1,
) => {
  const from = out.length;
  place(out, dress(smooth(profile, sides), [1, 1, 1]), c, axes, [0, 0, 0], 1, rgb);
  layer(out, from, l);
};
