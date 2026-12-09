// What a foot sounds on: the brush top or the ground under a point, as a SURFACE group. Read on a
// footfall or a landing, never per frame; no allocation.
import { PLAYER_R } from '../../../shared/constants/core';
import { ground } from '../../../shared/relief';
import { atPoint } from '../../../shared/world';
import type { World } from '../../../shared/world';
import { OVER, SURFACE, SURFACE_OF_TEX } from './data';

/**
 * The surface under feet at (x, y, z): the top of the highest brush within the body's radius whose
 * top is at most OVER above y (a bound, Brush.sheer, is never a floor), unless the relief's ground
 * is higher; the ground is the map's: dust on the moon, sand on the beach, stone elsewhere.
 */
export const surfaceAt = (w: World, x: number, y: number, z: number): number => {
  let top = -Infinity;
  let tex = -1;
  for (const i of atPoint(w, x, z)) {
    const b = w.def.brushes[i];
    const { min, max } = b;
    if (
      !b.sheer &&
      max[1] <= y + OVER &&
      max[1] > top &&
      x >= min[0] - PLAYER_R &&
      x <= max[0] + PLAYER_R &&
      z >= min[2] - PLAYER_R &&
      z <= max[2] + PLAYER_R
    ) {
      top = max[1];
      tex = b.top;
    }
  }
  if (tex >= 0 && top >= ground(w, x, z)) {
    return SURFACE_OF_TEX[tex] ?? SURFACE.STONE;
  }
  const s = w.def.scenery;
  return s === 'moon' ? SURFACE.DUST : s === 'beach' ? SURFACE.SAND : SURFACE.STONE;
};
