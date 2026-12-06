// The rocket launcher's screen: six small lights on the collar's black glass, one a barrel, lit
// for each rocket loaded for the volley.
import { ROCKET_TUBES } from '../../../shared/rocket/constants';
import { glow as lit, tri } from '../../flag';
import type { Vec3 } from '../../mesh';
import { SCREEN, SLOPE } from './collar';

/** A light's radius and the step between two, on the slope (u right, v up it), and the row's height. */
const [R, STEP, V] = [0.0055, 0.0156, (SCREEN[2] + SCREEN[3]) / 2];
/** A lit light's ice blue, and an empty one's faint glass. */
const ON = [0.45, 0.95, 1.3];
const OFF = [0.04, 0.075, 0.095];
/** Off the glass, metres. */
const LIFT = 0.0008;

const made = new Map<number, number[]>();
/** The screen with `n` lights lit, from the left, in the gun's space, glowing. Made once a number. */
export const lights = (n: number): number[] => {
  n = Math.min(Math.max(Math.floor(n), 0), ROCKET_TUBES);
  let v = made.get(n);
  if (!v) {
    const out: number[] = (v = []);
    const p = (a: number, b: number, up: number): Vec3 => {
      const q = SLOPE(a, b);
      return [q[0], q[1] + up * 0.57, q[2] + up * 0.82];
    };
    /** An octagon round (u, V), in six triangles fanned from one corner. */
    const disc = (u: number, rgb: number[]) => {
      const rim = (j: number) => {
        const a = (j * Math.PI) / 4 + Math.PI / 8;
        return p(u + R * Math.cos(a), V + R * Math.sin(a), LIFT);
      };
      for (let k = 1; k < 7; k++) {
        tri(out, rim(0), rim(k), rim(k + 1), rgb);
      }
    };
    for (let i = 0; i < ROCKET_TUBES; i++) {
      disc((i - (ROCKET_TUBES - 1) / 2) * STEP, i < n ? ON : OFF);
    }
    lit(out, 0, 1);
    made.set(n, out);
  }
  return v;
};
