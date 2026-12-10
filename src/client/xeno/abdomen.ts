// The xenomorph's abdomen after human anatomy (2026-12-10, the user): the costal margin, the
// rectus abdominis' six blocks, in chitin on the trunk's skin (hug.ts) under ribs() in body.ts.
import type { Vec3 } from '../mesh';
import { MARGIN, RECTUS } from './data/body';
import { hug } from './hug';

/** The costal margin and the rectus, on the chest joint `base` up the man's rest trunk. */
/** A strand's points, radii and steadying axis. */
export type Cord = [pts: Vec3[], radii: number[], axis: Vec3];

/** The costal margin's height `a` radians round from the front: the rim the cage's ribs stop at. */
export const marginY = (a: number) => {
  const [flank, xiphoid, turn] = MARGIN;
  return xiphoid + (flank - xiphoid) * (Math.sin(Math.min(a, turn)) / Math.sin(turn)) ** 1.15;
};

export const abdomen = (base: number, lod: number): Cord[] => {
  const cords: Cord[] = [];
  const [, , turn, r] = MARGIN;
  for (const s of [-1, 1]) {
    // From the flank, round the cage's lower rim, up to the middle: height by how far round,
    // a little convex (the arch's shoulders), steep near the xiphoid.
    const steps = lod ? 10 : 5;
    const pts: Vec3[] = [];
    const radii: number[] = [];
    for (let k = 0; k <= steps; k++) {
      const g = k / steps;
      const a = turn * (1 - g) + 0.04 * g;
      const y = marginY(a);
      radii.push(r * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(g * 1.15, 1)) ** 0.5));
      pts.push(hug([s * 1.1 * Math.sin(a), y, -0.013 - 1.1 * Math.cos(a)], base, 0.5 * radii[k]));
    }
    cords.push([pts, radii, [0, 1, 0]]);
  }
  if (!lod) {
    return cords;
  }
  for (const s of [-1, 1]) {
    for (const [top, bottom, a, r0] of RECTUS) {
      const pts: Vec3[] = [];
      const radii: number[] = [];
      for (let k = 0; k <= 4; k++) {
        const g = k / 4;
        const y = top + (bottom - top) * g;
        // Narrower toward the pelvis within the block too.
        const th = a * (1 - 0.06 * g);
        // A muscle belly: full in its middle, rounded at both ends.
        const f = 0.35 + 0.65 * Math.sin(Math.PI * (0.08 + 0.84 * g)) ** 0.6;
        radii.push(r0 * f * (1 - 0.1 * g));
        pts.push(hug([s * Math.sin(th), y, -Math.cos(th)], base, 0.6 * radii[k]));
      }
      cords.push([pts, radii, [1, 0, 0]]);
    }
  }
  return cords;
};
