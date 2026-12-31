// The crossbow's scope: a black turned body flared at both ends, its teal lenses, its turrets and mounts.
import { PANE } from '../../mesh';
import type { Vec3 } from '../../mesh';
import type { Lod } from '../../shape/cache';
import {
  FINE,
  GLASS,
  GLASS_RIM,
  LENSES,
  LENS_R,
  MOUNT,
  MOUNTS,
  SCOPE,
  SCOPE_INK,
  SCOPE_Y,
  TURRET,
  TURRET_F,
  WORN,
} from './data';
import { ASIDE, UPWARD, at, block, forged, polished, turned } from './kit';

/** The lens's colour, darker toward its rim. */
const glass = (p: Vec3) => {
  const k = Math.min(Math.hypot(p[0], p[1] - SCOPE_Y) / LENS_R, 1);
  const [r, g, b] = GLASS.map((v, i) => v + (GLASS_RIM[i] - v) * k);
  return [r, g, PANE, b];
};

export const scope = (out: number[], lod: Lod) => {
  const n = FINE.scope[lod];
  const axis: Vec3 = [0, SCOPE_Y, 0];
  const black = polished(SCOPE_INK);
  // Far, without the rims' inner faces.
  turned(out, lod > 1 ? SCOPE : lod ? SCOPE.slice(1, 9) : SCOPE.slice(2, 8), n, black, axis);
  const [back, front] = LENSES;
  turned(
    out,
    [
      [0, back - (lod ? 0 : 0.002)],
      [LENS_R, back - (lod ? 0 : 0.002)],
    ],
    n,
    glass,
    axis,
  );
  turned(
    out,
    [
      [LENS_R, front + (lod ? 0 : 0.003)],
      [0, front + (lod ? 0 : 0.003)],
    ],
    n,
    glass,
    axis,
  );
  for (const [a, b] of MOUNTS) {
    const [foot, jaw] = MOUNT;
    block(out, 0, [[-foot[0], foot[1], a], [foot[0], foot[2], b], 0], forged(WORN), 0);
    if (lod) {
      block(out, lod > 1 ? 1 : 0, [[-jaw[0], jaw[1], a], [jaw[0], jaw[2], b], 0.004], black, 1);
    }
  }
  if (lod) {
    for (const axes of [UPWARD, ASIDE]) {
      const rows = lod > 1 ? TURRET.slice(1) : TURRET.slice(2);
      turned(
        out,
        [...rows, [0, TURRET[3][1]]],
        FINE.small[lod],
        black,
        at(0, SCOPE_Y, TURRET_F),
        axes,
      );
    }
  }
};
