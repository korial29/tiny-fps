// The flak shotgun through a reload in first person, as the super shotgun of the reference video
// moves (the user, 2026-12-04): where its grip goes in the view from where it is held at rest, and
// how the gun turns about it. No DOM.
import type { Vec3 } from '../mesh';
import { keyed } from './keyed';
import { KEYS } from './data/flak';

/** Where the gun is at `s` of a reload: KEYS' six channels, smoothly through them. */
export const flakMove = (s: number): number[] => keyed(KEYS, s);

/** The gun's axes `ax` [right, up, forward] in the view (x right, y up, z ahead), turned as flakMove() says. */
export const flakTurned = ([r, u, f]: Vec3[], [, , , yaw, pitch, roll]: number[]): Vec3[] => {
  const [ca, sa, cb, sb, cc, sc] = [yaw, pitch, roll].flatMap(d => {
    const a = (d * Math.PI) / 180;
    return [Math.cos(a), Math.sin(a)];
  });
  // The lean in the gun's own frame, then its nose up, then to the side.
  const lean: Vec3[] = [
    [0, 1, 2].map(i => r[i] * cc - u[i] * sc) as Vec3,
    [0, 1, 2].map(i => u[i] * cc + r[i] * sc) as Vec3,
    f,
  ];
  return lean.map(([x, y, z]): Vec3 => {
    const [y1, z1] = [y * cb + z * sb, z * cb - y * sb];
    return [x * ca + z1 * sa, y1, z1 * ca - x * sa];
  });
};
