// How far a body is stopped from a drawn rock on Landfall (the user, 2026-12-11: the rocks' hitbox).
import { CRAGS } from '../src/shared/beach/rocks';
import { ISLES, SPIRE_PARTS } from '../src/shared/beach/islets';

/** The boxes a body meets on a rock or an islet. */
const BOXES: number[][] = [...CRAGS.flatMap(c => c.parts), ...ISLES, ...SPIRE_PARTS];

/** How much further than PLAYER_R from the drawn surface the boxes may stop a body (m). */
export const SLACK = 0.1;

const inBox = (x: number, y: number, z: number) =>
  BOXES.some(b => x >= b[0] && x <= b[3] && y >= b[1] && y <= b[4] && z >= b[2] && z <= b[5]);

/**
 * From the drawn surface at (x + ux r, y, z + uz r), how far a ray inward along (ux, uz) goes
 * before it meets a box (r when it meets none).
 */
export const gapAt = (x: number, z: number, y: number, ux: number, uz: number, r: number) => {
  for (let t = r; t > 0; t -= 0.02) {
    if (inBox(x + ux * t, y, z + uz * t)) {
      return r - t;
    }
  }
  return r;
};
