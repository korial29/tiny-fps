// The dropship's landing gear (the skids with their upturned toes and the struts up to the hull),
// its rear ramp (built round its hinge, for draw.ts to lower and raise) and its position lights.
import type { Vec3 } from '../../../src/client/mesh';
import { rod } from '../../../src/client/shape/lathe';
import type { Lod } from '../../../src/client/shape/cache';
import {
  DARK,
  GEAR,
  HULL,
  LIGHTS,
  POD_H,
  POD_R,
  RAMP_L,
  RAMP_T,
  RAMP_W,
  SKID_R,
  SKID_X,
  SKID_Z0,
  SKID_Z1,
  STEEL,
  STRUTS_Z,
} from '../../../src/shared/tactics/dropship/data';
import { podFrames } from './pods';
import { LEVEL, slab } from './parts';

export const gear = (out: number[], lod: number) => {
  const l: Lod = 1;
  for (const side of [-1, 1]) {
    const x = side * SKID_X;
    const y = SKID_R;
    if (lod) {
      rod(out, l, [x, y, SKID_Z1], [x, y, SKID_Z0], [0, 1, 0], SKID_R, GEAR);
      // The toe, turned up ahead of the skid.
      rod(out, l, [x, y, SKID_Z0 + 0.02], [x, y + 0.42, SKID_Z0 - 0.45], [1, 0, 0], SKID_R, GEAR);
      rod(out, l, [x, y, SKID_Z1 - 0.02], [x, y + 0.2, SKID_Z1 + 0.25], [1, 0, 0], SKID_R, GEAR);
    } else {
      slab(
        out,
        [x, y, (SKID_Z0 + SKID_Z1) / 2],
        LEVEL,
        [SKID_R, SKID_R, (SKID_Z1 - SKID_Z0) / 2],
        0,
        GEAR,
      );
    }
    for (const z of lod ? STRUTS_Z : []) {
      // From the skid up and in to the hull's belly, raked a little.
      const foot: Vec3 = [x, y + SKID_R * 0.5, z];
      const top: Vec3 = [side * (HULL[0][1] - 0.35), HULL[0][4] + 0.1, z - Math.sign(z) * 0.25];
      if (lod) {
        rod(out, l, foot, top, [0, 0, 1], [0.11, 0.08], GEAR);
      } else {
        slab(
          out,
          [(foot[0] + top[0]) / 2, (foot[1] + top[1]) / 2, z],
          LEVEL,
          [0.08, (top[1] - foot[1]) / 2, 0.08],
          0,
          GEAR,
        );
      }
    }
  }
};

/**
 * The ramp round its hinge (the origin), lying along +z with its walking face up (+y): a plate
 * with chamfered edges, the treads across it, the side rails. draw.ts turns it about x.
 */
export const ramp = (out: number[], lod: number) => {
  slab(
    out,
    [0, -RAMP_T / 2, RAMP_L / 2],
    LEVEL,
    [RAMP_W / 2, RAMP_T / 2, RAMP_L / 2],
    lod ? 0.05 : 0,
    STEEL,
    -1,
    true,
  );
  if (!lod) {
    return;
  }
  for (let k = 1; k < 5; k++) {
    slab(out, [0, 0.015, (k * RAMP_L) / 5], LEVEL, [RAMP_W / 2 - 0.25, 0.02, 0.06], 0, DARK);
  }
  for (const side of [-1, 1]) {
    slab(
      out,
      [side * (RAMP_W / 2 - 0.08), 0.04, RAMP_L / 2],
      LEVEL,
      [0.08, 0.06, RAMP_L / 2 - 0.03],
      0.03,
      GEAR,
      -1,
      true,
    );
  }
};

/** The position lights: small lamps on the spine and on each duct's outer lip, glowing (-2) in `rgb`. */
export const lights = (out: number[], rgb: number[], lod: number) => {
  const lamp = (c: Vec3) => slab(out, c, LEVEL, [0.1, 0.07, 0.1], 0, rgb, -2);
  LIGHTS.forEach(lamp);
  for (const { c, axes } of lod ? podFrames() : []) {
    const side = Math.sign(c[0]);
    const up = axes[1];
    const r = POD_R - 0.08;
    lamp([c[0] + side * r, c[1] + up[1] * (POD_H / 2 + 0.05), c[2] + up[2] * (POD_H / 2 + 0.05)]);
  }
};
