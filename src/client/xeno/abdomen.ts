// The xenomorph's abdomen after human anatomy (2026-12-10, the user): the costal margin,
// in chitin on the trunk's skin (hug.ts) under ribs() in body.ts. Its muscles: abs.ts.
import type { Vec3 } from '../mesh';
import { MARGIN, MARGIN_END } from './data/body';
import { hug } from './hug';

/** A strand's points, radii and steadying axis. */
export type Cord = [pts: Vec3[], radii: number[], axis: Vec3];

/** The costal margin's height `a` radians round from the front: the rim the cage's ribs stop at. */
export const marginY = (a: number) => {
  const [flank, xiphoid, turn] = MARGIN;
  return xiphoid + (flank - xiphoid) * (Math.sin(Math.min(a, turn)) / Math.sin(turn)) ** 1.15;
};

/** The costal margin's cords, left and right, on the chest joint `base` up the man's rest trunk. */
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
      // Its flank's end sunk in the skin (2026-12-13): the floating ribs that hid it are gone.
      const end = MARGIN_END[1] * Math.max(0, 1 - g / MARGIN_END[0]) ** 2;
      pts.push(
        hug([s * 1.1 * Math.sin(a), y, -0.013 - 1.1 * Math.cos(a)], base, out * radii[k] - end),
      );
    }
    cords.push([pts, radii, [0, 1, 0]]);
  }
  return cords;
};
