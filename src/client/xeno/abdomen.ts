// The xenomorph's abdomen after human anatomy (2026-12-10, the user): the costal margin, the
// rectus abdominis' six blocks, in chitin on the trunk's skin (hug.ts) under ribs() in body.ts.
import type { Vec3 } from '../mesh';
import { MARGIN, RECTUS, RECTUS_LIFT } from './data/body';
import { hug } from './hug';

/** A strand's points, radii and steadying axis. */
export type Cord = [pts: Vec3[], radii: number[], axis: Vec3];

/** The costal margin's height `a` radians round from the front: the rim the cage's ribs stop at. */
export const marginY = (a: number) => {
  const [flank, xiphoid, turn] = MARGIN;
  return xiphoid + (flank - xiphoid) * (Math.sin(Math.min(a, turn)) / Math.sin(turn)) ** 1.15;
};

/** The costal margin and the rectus, on the chest joint `base` up the man's rest trunk. */
export const abdomen = (base: number, lod: number): Cord[] => {
  const cords: Cord[] = [];
  const [, , turn, r, out] = MARGIN;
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
      pts.push(hug([s * 1.1 * Math.sin(a), y, -0.013 - 1.1 * Math.cos(a)], base, out * radii[k]));
    }
    cords.push([pts, radii, [0, 1, 0]]);
  }
  if (!lod) {
    return cords;
  }
  for (const s of [-1, 1]) {
    for (const [top, bottom, inn, out, head = 1] of RECTUS) {
      // A dome its half width round, from under its top to over its bottom, narrowing toward
      // the pelvis (its bottom's radius RECTUS_LIFT[1] of its top's); the angle round that puts
      // its middle at x, read off the skin at its height. A block with a `head` under 1 starts
      // that share of its width and widens down nearly its whole length, its inner edge held: its outer
      // edge slants out under the margin's V (2026-12-10, the user: the top pair cut the ribs).
      const [lift, tip] = RECTUS_LIFT;
      const w = (out - inn) / 2;
      const size = (g: number) => {
        const e = Math.min(g / 0.9, 1);
        return w * (head + (1 - head) * e * e * (3 - 2 * e)) * (1 - (1 - tip) * g * g);
      };
      const [r0, r1] = [size(0), size(1)];
      const steps = 4;
      const pts: Vec3[] = [];
      const radii: number[] = [];
      for (let k = 0; k <= steps; k++) {
        const g = k / steps;
        const rk = size(g);
        const y = top - r0 + (bottom + r1 - top + r0) * g;
        const x = inn + rk;
        const per = hug([Math.sin(0.2), y, -Math.cos(0.2)], base, 0)[0] / 0.2;
        const th = s * (x / per);
        radii.push(rk / Math.sqrt(1 - lift * lift));
        pts.push(hug([Math.sin(th), y, -Math.cos(th)], base, lift * radii[k]));
      }
      cords.push([pts, radii, [1, 0, 0]]);
    }
  }
  return cords;
};
