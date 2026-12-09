// What a shot struck: the material of the face a burst landed on, as a SURFACE group, or IMPACT.WATER
// in the sea. Read once per burst on a face, never per frame; no allocation.
import { atPoint } from '../../../shared/world';
import type { World } from '../../../shared/world';
import { IMPACT, SURFACE, SURFACE_OF_TEX } from './data';

type Vec3 = readonly number[];

/** Whether (x, y, z) is in the box from `min` to `max`, give or take IMPACT.SLACK. */
const within = (min: Vec3, max: Vec3, x: number, y: number, z: number): boolean => {
  const e = IMPACT.SLACK;
  return (
    x >= min[0] - e &&
    x <= max[0] + e &&
    y >= min[1] - e &&
    y <= max[1] + e &&
    z >= min[2] - e &&
    z <= max[2] + e
  );
};

/**
 * The material of the face at `p` with the outward normal `n` (melt's surface()): the brush just
 * behind the face, its top's texture on a top (n's y over IMPACT.UP) and its sides' elsewhere; a
 * door less than half open is metal; with no brush, the relief's ground (the map's: dust on the
 * moon, sand on the beach, stone elsewhere). At or under the sea's surface, water.
 */
export const surfaceHit = (w: World, p: Vec3, n: Vec3): number => {
  const { water, scenery, doors, brushes } = w.def;
  if (water !== undefined && p[1] <= water + IMPACT.WET) {
    return IMPACT.WATER;
  }
  const x = p[0] - n[0] * IMPACT.BEHIND;
  const y = p[1] - n[1] * IMPACT.BEHIND;
  const z = p[2] - n[2] * IMPACT.BEHIND;
  for (const i of atPoint(w, x, z)) {
    const b = brushes[i];
    if (within(b.min, b.max, x, y, z)) {
      return SURFACE_OF_TEX[n[1] > IMPACT.UP ? b.top : b.side] ?? SURFACE.STONE;
    }
  }
  if (doors) {
    for (let i = 0; i < doors.length; i++) {
      if ((w.doors?.[i].open ?? 0) < 0.5 && within(doors[i].min, doors[i].max, x, y, z)) {
        return SURFACE.METAL;
      }
    }
  }
  return scenery === 'moon' ? SURFACE.DUST : scenery === 'beach' ? SURFACE.SAND : SURFACE.STONE;
};
