// A fern's stand-in far off (Decor.grassDistant, drawn from GRASS_FAR to DUNE_FAR): a soft low
// dome with a rounded, shaken rim, smooth normals so it shades round, the ferns' greens lighter at
// its top, and a foot sunk in the sand in the sand's colour, so it rises out of the dune with no
// hard edge. Wide and low, nothing thin enough to flicker at 200 m. On MASS: lit as leaves.
import { hash } from '../../shared/maths/hash';
import { MASS } from '../foliage/layers';
import { FERN_STAND as B } from './data';

/** The stand-in of the fern seed `s` at (x, y, z) into `o`, `k` its size, `sand` the colour at its foot; none for some. */
export const bush = (
  o: number[],
  x: number,
  y: number,
  z: number,
  s: number,
  k: number,
  sand: number[],
) => {
  const h = (n: number) => hash(s, n, 191);
  if (h(0) >= B.keep) {
    return;
  }
  const r = (k * (B.wide[0] + (B.wide[1] - B.wide[0]) * h(1))) / 2;
  const tall = k * (B.tall[0] + (B.tall[1] - B.tall[0]) * h(2));
  const n = B.sides;
  const turn = 2 * Math.PI * h(3);
  const tone = 0.85 + 0.3 * h(4);
  /** Ring `j` (0 the foot, 1 the shoulder, 2 the top) at step i: place, normal and colour. */
  const at = (i: number, j: number): number[] => {
    const a = turn + (2 * Math.PI * (i % n)) / n;
    const q = 1 + B.wobble * (hash(s, (i % n) + 8, 193) - 0.5) * 2;
    const [d, up] = j === 0 ? [r * q, -B.sink] : j === 1 ? [0.8 * r * q, 0.6 * tall] : [0, tall];
    const [ca, sa] = [Math.cos(a), Math.sin(a)];
    const [nx, ny, nz] =
      j === 2 ? [0, 1, 0] : [ca * (j ? 0.75 : 0.5), j ? 0.66 : 0.87, sa * (j ? 0.75 : 0.5)];
    const c = j === 0 ? sand : (j === 1 ? B.mid : B.top).map(v => v * tone);
    return [x + d * ca, y + up, z + d * sa, nx, ny, nz, c[0], c[1], MASS, c[2]];
  };
  const tri = (a: number[], b: number[], c: number[]) => o.push(...a, ...b, ...c);
  const top = at(0, 2);
  for (let i = 0; i < n; i++) {
    const [f0, f1, s0, s1] = [at(i, 0), at(i + 1, 0), at(i, 1), at(i + 1, 1)];
    tri(f0, f1, s1);
    tri(f0, s1, s0);
    tri(s0, s1, top);
  }
};
