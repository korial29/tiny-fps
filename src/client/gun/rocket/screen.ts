// The rocket launcher's counter: three red digits and a green wedge on the collar's black screen.
import { glow as lit, tri } from '../../flag';
import type { Vec3 } from '../../mesh';
import { DIGITS, segments } from '../display';
import { SCREEN, SLOPE } from './collar';

/** The digits' width, height, thickness and step, and where they start, on the slope (u right, v up it). */
const [W, H, T, STEP, U, V] = [0.0145, 0.0165, 0.0026, 0.0195, -0.0125, 0.0125];
const RED = [1.25, 0.1, 0.05];
const GREEN = [0.16, 0.95, 0.12];
/** Off the glass, metres. */
const OFF = 0.0008;

const made = new Map<number, number[]>();
/** `n` rockets on the screen, in the gun's space, glowing. Made once a number. */
export const counter = (n: number): number[] => {
  n = Math.min(Math.max(Math.floor(n), 0), 999);
  let v = made.get(n);
  if (!v) {
    const out: number[] = (v = []);
    const p = (a: number, b: number): Vec3 => {
      const q = SLOPE(a, b);
      return [q[0], q[1] + OFF * 0.57, q[2] + OFF * 0.82];
    };
    const quad = (q: number[][], rgb: number[]) => {
      const [a, b, c, d] = q.map(([x, y]) => p(x, y));
      tri(out, a, b, c, rgb);
      tri(out, a, c, d, rgb);
    };
    const segs = segments(W, H, T);
    [...`${n}`.padStart(3, '0')].forEach((ch, i) => {
      for (const s of DIGITS[+ch]) {
        const [a, b, c, d] = segs[s];
        const g = 0.0005;
        const at = U + i * STEP - STEP / 2;
        quad(
          [
            [at + a + g, V + b + g],
            [at + c - g, V + b + g],
            [at + c - g, V + d - g],
            [at + a + g, V + d - g],
          ],
          RED,
        );
      }
    });
    // The wedge, in three steps rising to the digits.
    const [x0, x1] = [-SCREEN[0] + 0.006, U - STEP / 2 - 0.004];
    const foot = 0.0085;
    for (let i = 0; i < 3; i++) {
      const [b0, b1] = [foot + i * 0.0048, foot + i * 0.0048 + 0.0038];
      const l = (b: number) => x0 + ((x1 - x0) * (b - foot)) / 0.0144;
      quad(
        [
          [l(b0), b0],
          [x1, b0],
          [x1, b1],
          [l(b1), b1],
        ],
        GREEN,
      );
    }
    lit(out, 0, 1);
    made.set(n, out);
  }
  return v;
};
