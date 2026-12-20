// A landing zone under open sky (lot 4, 2026-12-20, the main session: on Tranquility the base
// stands in the dome's hall, where LANDING metres from it a dropship would come down through the
// roof). Where the spot reinforce.ts landingOf() takes has a roof over it, the zone is the nearest
// level floor under open sky out toward the other base: on the moon, the landing pads' and the
// dome's level front. Highline's spot is open: it keeps it. Pure, no DOM (zone.test.ts).
import type { Vec3 } from '../../src/shared/nav';
import { floorAt } from '../../src/shared/physics/collision';
import { near } from '../../src/shared/world';
import type { World } from '../../src/shared/world';
import { ZONE_FAR, ZONE_LEVEL, ZONE_R, ZONE_ROOF, ZONE_STEP } from './data';

/** Whether no brush hangs over the square of half side `r` round (x, z) higher than ZONE_ROOF over `y`. */
export const openAt = (w: World, x: number, y: number, z: number, r: number): boolean =>
  near(w, x, z, r).every(k => {
    const b = w.def.brushes[k];
    return (
      b.min[1] <= y + ZONE_ROOF ||
      b.min[0] >= x + r ||
      b.max[0] <= x - r ||
      b.min[2] >= z + r ||
      b.max[2] <= z - r
    );
  });

/** The floor at (x, z) when the disc of ZONE_R round it is level within ZONE_LEVEL and open over it, else none. */
const levelAt = (w: World, x: number, z: number, top: number): number | undefined => {
  const y = floorAt(w, x, z, top);
  if (!Number.isFinite(y)) {
    return undefined;
  }
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    for (const r of [ZONE_R / 2, ZONE_R]) {
      const f = floorAt(w, x + r * Math.cos(a), z + r * Math.sin(a), top);
      if (!(Math.abs(f - y) <= ZONE_LEVEL)) {
        return undefined;
      }
    }
  }
  return openAt(w, x, y, z, ZONE_R) ? y : undefined;
};

/**
 * The nearest level open floor to `mine` within ZONE_FAR, on the half toward `theirs`, every
 * ZONE_STEP metres in the frame of the line between them (so that a mirrored map's two are
 * mirrored), else none.
 */
export const openZone = (w: World, mine: Vec3, theirs: Vec3): Vec3 | undefined => {
  const d = Math.hypot(theirs[0] - mine[0], theirs[2] - mine[2]) || 1;
  const [ux, uz] = [(theirs[0] - mine[0]) / d, (theirs[2] - mine[2]) / d];
  const n = Math.floor(ZONE_FAR / ZONE_STEP);
  const tries: [number, number][] = [];
  for (let a = 0; a <= n; a++) {
    for (let b = -n; b <= n; b++) {
      if (Math.hypot(a, b) <= n) {
        tries.push([a * ZONE_STEP, b * ZONE_STEP]);
      }
    }
  }
  tries.sort((p, q) => Math.hypot(...p) - Math.hypot(...q) || p[1] - q[1] || p[0] - q[0]);
  const top = mine[1] + 3;
  for (const [along, across] of tries) {
    // Across: to the left of the way, as seen from the base.
    const x = mine[0] + ux * along + uz * across;
    const z = mine[2] + uz * along - ux * across;
    const y = levelAt(w, x, z, top);
    if (y !== undefined) {
      return [x, y, z];
    }
  }
  return undefined;
};
