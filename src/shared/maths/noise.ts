// Value noise over the integer lattice of hash(), and its sum over octaves. Only + - * and
// Math.floor: the same on every engine, so shared code may build physics from it.
import { hash } from './hash';

/** The smoothstep fade of a lattice fraction t in [0, 1]. */
const fade = (t: number): number => t * t * (3 - 2 * t);

/**
 * Smooth value noise at (x, y) under the seed `s`, in [0, 1): flat across every lattice line, so a
 * fold along one leaves no crease. With a period `p` (an integer), the lattice wraps every p cells
 * for x, y >= 0: a texture that tiles. Without, it never repeats.
 */
export const noise = (x: number, y: number, s: number, p = Infinity): number => {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const u = fade(x - i);
  const v = fade(y - j);
  // x % Infinity is x: no period, no wrap.
  const [i0, i1, j0, j1] = [i % p, (i + 1) % p, j % p, (j + 1) % p];
  return (
    (hash(i0, j0, s) * (1 - u) + hash(i1, j0, s) * u) * (1 - v) +
    (hash(i0, j1, s) * (1 - u) + hash(i1, j1, s) * u) * v
  );
};

/**
 * Fractal sum of `o` octaves of noise() at (x, y), in [0, 1): octave k at twice the frequency of
 * the last, half its weight, seed s + k and period p * 2^k (with a period, it still tiles every p
 * cells of the first octave).
 */
export const fbm = (x: number, y: number, s: number, o: number, p = Infinity): number => {
  let [sum, w] = [0, 0.5];
  for (let k = 0; k < o; k++, w /= 2) {
    sum += w * noise(x * (1 << k), y * (1 << k), s + k, p * (1 << k));
  }
  return sum / (1 - w * 2);
};
