// The flak shotgun broken open: its two spent shells and their clip thrown out, and the breech that
// smokes after them (beams/flak.ts draws the smoke). No DOM.
import type { Vec3 } from '../../mesh';
import { drop } from '../drops';
import { flakClip } from './clip';
import { BARREL_X } from './constants';
import { FLAK_SCALE, grow } from './shape';
import { shell } from './shells';
import { CLIP, THROWN } from './data';

// The names importers take from here.
export { SMOKING } from './data';

let strip: number[] | undefined;
const clip = () => {
  if (!strip) {
    strip = flakClip();
    grow(strip);
  }
  return strip;
};

/**
 * The spent shells, whose heads' middle is at `foot` with axes `ax` ([right, up, forward into the
 * chambers]), thrown out of a gun moving at `vel` to fall to `floor`, and the clip that held them.
 */
export const eject = (foot: Vec3, ax: Vec3[], vel: Vec3, floor: number, own: boolean) => {
  // Seen from outside, not over his head.
  const k = own ? 1 : 0.6;
  const [r, , f] = ax;
  // Level, whichever way the open barrels point.
  const l = Math.hypot(f[0], f[2]) || 1;
  const ahead: Vec3 = [f[0] / l, 0, f[2] / l];
  const fly = (model: number[], x: number, { up, right, back, spin }: typeof CLIP) =>
    drop(
      model,
      foot.map((c, i) => c + r[i] * x) as Vec3,
      ax.map(a => [...a]) as Vec3[],
      [0, 1, 2].map(
        i => vel[i] + k * (r[i] * right - ahead[i] * back + (i == 1 ? up - r[1] * right : 0)),
      ) as Vec3,
      [0, 1, 2].map(i => r[i] * spin[0] + ahead[i] * spin[1]) as Vec3,
      floor,
    );
  THROWN.forEach((t, k) => fly(shell(2), (2 * k - 1) * BARREL_X * FLAK_SCALE[0], t));
  fly(clip(), 0, CLIP);
};

/** A breech that smokes: the middle of its two chambers, how far the reload is, and whether it is in the own view. */
export interface Vent {
  at: Vec3;
  s: number;
  own: boolean;
}
/** The breeches open this frame, by player: where the smoke comes out (Tracer.flak reads and empties it). */
export const vents = new Map<number, Vent>();
