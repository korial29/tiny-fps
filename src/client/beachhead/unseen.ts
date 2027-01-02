// What of the landing nobody sees and is not drawn (2027-01-02, its frame on the GPU): what the cliffs' lip hides from
// whoever is under it, and the sand's shadow on itself. No DOM.
import { ENDS } from '../../shared/beachhead/climb';
import { LIP_Y } from '../../shared/beachhead/cliff';
import { MID } from '../../shared/beachhead/frame';
import { only, type Cells, type SightOf } from '../render/cells';
import { STRIDE } from '../mesh';

/** A line along the beach inside the rock or the clifftop's ground wherever one is between its ends, x and y (unseen.test.ts). */
export const LIP = [104.5, LIP_Y - 0.25] as const;
/** Metres of it either side of the beach's middle. */
const HALF = MID + ENDS;

/**
 * Decor.sight, each run by its own points: from under the lip one shows only over it, when it stands higher from
 * the lip than the eye's own line to it goes on.
 */
export const overLip: SightOf = (v, [{ n, first, count }]) => {
  const [x, y] = LIP;
  const off = (z: number) => Math.abs(z - MID) > HALF;
  // How steeply the points of each run stand over the lip from it, at most: endlessly for one it cannot hide.
  const steep = new Float64Array(n).fill(-Infinity);
  steep.forEach((_, r) => {
    for (let i = 0; i < count[r]; i++) {
      const o = (first[r] + i) * STRIDE;
      const up = v[o] <= x || off(v[o + 2]) ? Infinity : (v[o + 1] - y) / (v[o] - x);
      steep[r] = Math.max(steep[r], up);
    }
  });
  const shown = new Uint8Array(n);
  return (_, eye) => {
    // As steeply as the eye's own line to the lip goes on.
    const line =
      eye[0] >= x || eye[1] >= y || off(eye[2]) ? -Infinity : (y - eye[1]) / (x - eye[0]);
    for (let r = 0; r < n; r++) {
      shown[r] = +(steep[r] >= line);
    }
    return shown;
  };
};

/** The beach's ground before this x is gentler than the sun is high: it casts no shadow (unseen.test.ts). */
export const GENTLE = 92;
/**
 * Decor.sunlit's `casts` for the landing, whose first `sand` vertices are its ground: all but the beach. By the
 * bunkers the ground casts, for their concrete is seen from under it, through its back.
 */
export const casting =
  (sand: number) =>
  (runs: Cells): Cells =>
    only(runs, at => runs.first[at / 6] >= sand || runs.box[at + 3] > GENTLE);
