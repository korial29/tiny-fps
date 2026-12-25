// The sand under a shape laid on it: its heights over the middle's, read once as the shape is told,
// on the spokes of its circle, then eased along them. The beach's ground (walked()) is cheap, not free: a shock
// wave would read it a hundred times a frame.
import { walked } from '../../../shared/beach';
import type { Up } from '../storm/write';

const RINGS = 5;

export const createPatch = (sides: number) => {
  const h = new Float64Array(sides * (RINGS + 1));
  let reach = 1;
  let [x, y, z] = [0, 0, 0];
  const up: Up = (i, r) => {
    const at = (i % sides) * (RINGS + 1);
    const u = Math.min(1, r / reach) * RINGS;
    const k = Math.min(RINGS - 1, Math.floor(u));
    return h[at + k] + (h[at + k + 1] - h[at + k]) * (u - k);
  };
  return {
    up,
    get x() {
      return x;
    },
    get y() {
      return y;
    },
    get z() {
      return z;
    },
    /** Laid round (px, pz), out to `r`. */
    lay(px: number, pz: number, r: number): void {
      [x, z, reach] = [px, pz, r];
      y = walked(x, z);
      for (let i = 0; i < sides; i++) {
        const a = (2 * Math.PI * i) / sides;
        for (let k = 0; k <= RINGS; k++) {
          const d = (r * k) / RINGS;
          h[i * (RINGS + 1) + k] = walked(x + Math.cos(a) * d, z + Math.sin(a) * d) - y;
        }
      }
    },
  };
};
export type Patch = ReturnType<typeof createPatch>;
