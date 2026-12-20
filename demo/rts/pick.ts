// What the cursor points at in the tactics view (lot 1, 2026-12-19): the ray through a pixel, and
// the first floor it meets. Pure, no DOM (pick.test.ts).
import { basis } from '../../src/client/mesh';
import { FOV_DEG } from '../../src/client/render/constants';
import { floorAt } from '../../src/shared/physics';
import type { Vec3 } from '../../src/shared/nav';
import type { World } from '../../src/shared/world';
import type { View } from './marks';

/** Metres a step of the march along the ray, and how far it goes. */
const [STEP, FAR] = [0.4, 400];

/** The ray from the eye through the screen point (sx, sy), each 0 to 1 from the top left. */
export const rayOf = (view: View, sx: number, sy: number, aspect: number): [Vec3, Vec3] => {
  const t = Math.tan(((FOV_DEG + view.fov) * Math.PI) / 360);
  const [r, u, f] = basis(view.yaw, view.pitch);
  const [a, b] = [(2 * sx - 1) * t * aspect, (1 - 2 * sy) * t];
  const d = [0, 1, 2].map(i => f[i] + r[i] * a + u[i] * b);
  const n = Math.hypot(d[0], d[1], d[2]);
  return [view.pov, d.map(v => v / n) as Vec3];
};

/**
 * The first floor the ray meets: marched in STEP metres, a floor within a step over the point is
 * the hit (a roof's top passed through from above). Walls seen side on are gone through.
 */
export const groundHit = (w: World, [o, d]: [Vec3, Vec3]): Vec3 | undefined => {
  for (let s = 0; s < FAR; s += STEP) {
    const [x, y, z] = [o[0] + d[0] * s, o[1] + d[1] * s, o[2] + d[2] * s];
    const top = floorAt(w, x, z, y + STEP);
    if (top >= y) {
      return [x, top, z];
    }
  }
  return undefined;
};
