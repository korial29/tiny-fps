// The gun: a curved alien sidearm lofted from rings (chrome grey metal, cyan glow), and the maths of the
// hand that holds it. Model space has the middle of the grip at the origin, x right, y up, the
// muzzle toward -z (like mesh.ts); place() carries it to the world. No DOM.

// The alien sidearm: its model.
import type { Vec3 } from '../mesh';
import { unit } from '../mesh';
import { tube } from './loft';
import { glow } from './paint';
import { body } from './plasma/body';
import { details } from './plasma/details';
import { HULL_FAR, HULL_NEAR, facets } from './plasma/hull';
import { scratches } from './plasma/scratches';
import { HULL_FACET } from './plasma/data';
import { strip } from './plasma/strips';
import { grip, trigger } from './plasma/grip';
import {
  HULL_SIDES,
  MUZZLE,
  HULL_AT,
  HULL_FROM,
  HULL_TAPER,
  HULL_THIN,
  HULL_TO,
  HULL_WIDE,
  SMALL_FAR,
  SMALL_NEAR,
  STEP_FAR,
  STEP_NEAR,
} from './data/sidearm';

// The names other folders import from here.
export { BACK, HUNTER_MUZZLE, MUZZLE, REAR, TILT } from './data/sidearm';

/** The normal of the Hunter's pistol's screen face through BACK (pistol.ts). */
export const BACK_N: Vec3 = unit([0, 0.469, 0.883]);

export const built: number[][] = [];
/**
 * The gun at a level of detail (0 far, 1 near), built once, in the vertex format of mesh.ts: the
 * upper body after a reference picture (the user, 2026-12-15: plasma/body.ts, a long flat deck,
 * the rod on its edge, the front block round the emitter, the screen's housing at the back), the
 * slim lower shell under the hand with its cyan line, the shaped grip and its trigger (plasma/).
 */
export const gun = (lod: number): number[] => {
  if (built[lod]) {
    return built[lod];
  }
  const m = lod ? SMALL_NEAR : SMALL_FAR;
  const out: number[] = [];
  body(out, lod);
  // The hull in fewer sides round than the body but more rings along its curve (plasma/hull.ts).
  const hn = HULL_SIDES;
  facets(out, lod ? HULL_NEAR : HULL_FAR, hn);
  // The grip, sunk in the shell and the body, and the trigger in front of it.
  grip(out, lod);
  trigger(out, lod);
  // A strip of light along each side of the hull, along its curve (data/sidearm.ts HULL_STRIP).
  strip(
    out,
    lod ? HULL_NEAR : HULL_FAR,
    hn,
    HULL_FROM,
    HULL_TO,
    HULL_AT,
    lod ? STEP_NEAR : STEP_FAR,
    !!lod,
    {
      wide: HULL_WIDE,
      thin: HULL_THIN,
      taper: HULL_TAPER,
      facet: HULL_FACET,
    },
  );
  // The emitter: a glowing cap out of the front block's face.
  tube(
    out,
    [
      [0.198, 0.077, 0, 0],
      [0.2, 0.077, 0.011, 0.011],
      [0.207, 0.0757, 0.008, 0.008],
      [-MUZZLE[2], MUZZLE[1], 0, 0],
    ],
    m,
    glow,
  );
  if (lod) {
    details(out);
    scratches(out, 0);
  }
  return (built[lod] = out);
};
