import type { Vec3 } from '../../mesh';
import type { FaceOf } from './types';

/**
 * The faces of the axis box lo..hi, each as 4 corners wound so that it faces out, with its outward
 * normal, handed to `face` in the order +y, -y, +x, -x, +z, -z. `skip` leaves out the faces whose
 * bit is set: 1 and 2 the low and high z, 4 and 8 y, 16 and 32 x.
 */
export const boxFaces = (lo: Vec3, hi: Vec3, skip: number, face: FaceOf) => {
  const [[x0, x1], [y0, y1], [z0, z1]] = [0, 1, 2].map(k => [lo[k], hi[k]]);
  const faces: [number, Vec3, Vec3[]][] = [
    [
      8,
      [0, 1, 0],
      [
        [x0, y1, z0],
        [x0, y1, z1],
        [x1, y1, z1],
        [x1, y1, z0],
      ],
    ],
    [
      4,
      [0, -1, 0],
      [
        [x0, y0, z0],
        [x1, y0, z0],
        [x1, y0, z1],
        [x0, y0, z1],
      ],
    ],
    [
      32,
      [1, 0, 0],
      [
        [x1, y0, z0],
        [x1, y1, z0],
        [x1, y1, z1],
        [x1, y0, z1],
      ],
    ],
    [
      16,
      [-1, 0, 0],
      [
        [x0, y0, z0],
        [x0, y0, z1],
        [x0, y1, z1],
        [x0, y1, z0],
      ],
    ],
    [
      2,
      [0, 0, 1],
      [
        [x0, y0, z1],
        [x1, y0, z1],
        [x1, y1, z1],
        [x0, y1, z1],
      ],
    ],
    [
      1,
      [0, 0, -1],
      [
        [x0, y0, z0],
        [x0, y1, z0],
        [x1, y1, z0],
        [x1, y0, z0],
      ],
    ],
  ];
  for (const [bit, n, q] of faces) {
    if (!(skip & bit)) {
      face(q, n);
    }
  }
};
