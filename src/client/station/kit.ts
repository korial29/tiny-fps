// Small mesh helpers shared by the station's meshes (satellite.ts, station/command.ts): boxes and
// bars in flat colours, in the scenery's vertex layout (position, normal, r, g, layer, b).
import { SHINE, dress, segment, smooth } from '../mesh';
import type { Vec3 } from '../mesh';
import { boxFaces } from '../render/prims/box';
import { quadTris } from '../render/prims/quad';

export type Out = number[];

export const vert = (o: Out, p: Vec3, n: Vec3, rgb: number[], layer: number) =>
  o.push(...p, ...n, rgb[0], rgb[1], layer, rgb[2]);

/** A box from a to b with outward normals, a flat colour on layer `layer`. */
export const slab = (o: Out, a: Vec3, b: Vec3, rgb: number[], layer = -1) =>
  boxFaces(a, b, 0, (q, n) =>
    quadTris(q, (...t) => {
      for (const p of t) {
        vert(o, p, n, rgb, layer);
      }
    }),
  );

/** smooth() of a profile, `sides` round, in a flat colour on `layer`. */
export const lathed = (
  profile: [number, number][],
  rgb: number[],
  layer: number,
  sides: number,
) => {
  const v = dress(smooth(profile, sides), rgb);
  for (let i = 8; i < v.length; i += 10) {
    v[i] = layer;
  }
  return v;
};

/**
 * A round bar of radius r from a to b. Its section is turned toward y; a plumb bar gets [1, 1, 0],
 * which aim() projects onto x: along y its section had no width and the bar was drawn as nothing.
 */
export const bar = (o: Out, a: Vec3, b: Vec3, r: number, rgb: number[], layer = SHINE) =>
  segment(
    o,
    lathed(
      [
        [0, 0],
        [r, 0],
        [r, 1],
        [0, 1],
      ],
      rgb,
      layer,
      8,
    ),
    a,
    b,
    [+(a[0] == b[0] && a[2] == b[2]), 1, 0],
    1,
  );
