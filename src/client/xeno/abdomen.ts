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
    for (const [yc, r0, out, inn] of RECTUS) {
      const pts: Vec3[] = [];
      const radii: number[] = [];
      for (let k = 0; k <= 4; k++) {
        const g = k / 4;
        const th = s * (inn + (out - inn) * g);
        // A flat dome: full across its middle, rounded at both ends, narrower outward.
        const f = 0.55 + 0.45 * Math.sin(Math.PI * (0.06 + 0.88 * g)) ** 0.5;
        radii.push(r0 * f);
        pts.push(hug([Math.sin(th), yc + 0.004 * Math.sin(Math.PI * g), -Math.cos(th)], base, 0.35 * radii[k]));
      }
      cords.push([pts, radii, [0, 1, 0]]);
    }
  }
  return cords;
};
