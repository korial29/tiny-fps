// The plasma pistol's strips of light (the user, 2026-12-06): each a narrow cyan line set in a dark
// groove along the metal, its lips lit, so the cyan reads and the bloom doesn't smear it.
import { blend } from '../../shape/vec';
import { TAU } from '../../../shared/physics';
import { sub, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import type { Out } from '../../verts';
import { ring } from '../loft';
import type { Paint, Station } from '../loft';
import { GLOW, shade } from '../paint';
import { STRIP_GLOW } from './data';

// The names importers take from here.
export { STRIP_GLOW } from './data';

/** The cyan of a line `k` as bright as STRIP_GLOW's. */
const lineOf =
  (k: number): Paint =>
  () => [GLOW[0] * STRIP_GLOW * k, GLOW[1] * STRIP_GLOW * k, -2, GLOW[2] * STRIP_GLOW * k];
/** The groove's floor, dark, and its lips, lit grey as the chrome they are cut in. */
const floor: Paint = shade([0.03, 0.018, 0.05], [0.08, 0.05, 0.13]);
const lip: Paint = shade([0.16, 0.165, 0.18], [0.62, 0.64, 0.68]);
/** The same without the polished highlight, for a satin surface (the hull's). */
const matte =
  (p: Paint): Paint =>
  (q, n) => {
    const [r, g, , b] = p(q, n);
    return [r * 0.6, g * 0.6, -1, b * 0.6];
  };

/**
 * The surface of the tube through `st` (`n` sides) `f` forward, at `angle` radians up round from
 * the middle of side `x` (1 right, -1 left), `d` out of it; and its normal there. With `facet`,
 * the tube is faceted, its corners at `facet` plus whole numbers round (hull.ts facets()).
 */
export const onTube = (
  st: Station[],
  n: number,
  f: number,
  angle: number,
  x: number,
  d = 0,
  facet?: number,
): Vec3[] => {
  const i = Math.max(
    Math.min(
      st.findIndex(r => r[0] > f),
      st.length - 1,
    ) - 1,
    0,
  );
  const t = (f - st[i][0]) / (st[i + 1][0] - st[i][0]);
  const k = (((x > 0 ? 0 : Math.PI) + x * angle) * n) / TAU;
  /** The ring `i` at `g` round: on its superellipse, or on the flat between its facets' corners (at `facet` + whole numbers). */
  const at = (i: number, g: number) => {
    if (facet === undefined) {
      return ring(st, i, g, n);
    }
    const g0 = Math.floor(g - facet) + facet;
    return blend(ring(st, i, g0, n), ring(st, i, g0 + 1, n), g - g0) as Vec3;
  };
  const p = (j: number, g: number) => blend(at(i, g), at(i + 1, g), j) as Vec3;
  const c = p(t, k);
  const e = sub(p(t + 0.01, k), c);
  const w = sub(p(t, k + 0.01 * x), c);
  const nn = unit([
    e[1] * w[2] - e[2] * w[1],
    e[2] * w[0] - e[0] * w[2],
    e[0] * w[1] - e[1] * w[0],
  ]);
  const o = nn[0] * x > 0 ? nn : (nn.map(v => -v) as Vec3);
  return [c.map((v, j) => v + o[j] * d) as Vec3, o];
};

/** A strip's look (strip()): its groove's and its line's widths, metres, the line's brightness against the bulb's, and its surface. */
export interface StripLook {
  wide?: number;
  thin?: number;
  bright?: number;
  /** Narrowing with the tube where its radius falls under this, metres (0: not). */
  taper?: number;
  /** On a satin surface (the hull's): the groove without the polished highlight. */
  satin?: boolean;
  /** On a faceted tube, its corners this far round from whole numbers (onTube()). */
  facet?: number;
}

/**
 * Appends a strip on both sides of the tube through `st` (`n` sides), from `f0` to `f1` forward
 * at `angle` up round each side: a groove `wide` metres across (its lips lit, its floor dark) and
 * the cyan line `thin` across along its middle, both rounded at their ends; in pieces of `step`
 * metres at most. Without `lips` (far) the groove is one dark band.
 */
export const strip = (
  out: Out,
  st: Station[],
  n: number,
  f0: number,
  f1: number,
  angle: number,
  step: number,
  lips: boolean,
  { wide = 0.0062, thin = 0.0022, bright = 1, taper = 0, satin = false, facet }: StripLook = {},
) => {
  const line = lineOf(bright);
  const [lp, fl] = satin ? [matte(lip), matte(floor)] : [lip, floor];
  const k = Math.ceil((f1 - f0) / step);
  for (const x of [-1, 1]) {
    /** The mean radius round the ring at `f`, to turn metres round into an angle. */
    const radius = (f: number) => {
      const [c, s] = [
        onTube(st, n, f, 0, x, 0, facet)[0],
        onTube(st, n, f, Math.PI / 2, x, 0, facet)[0],
      ];
      return (
        (Math.hypot(...sub(c, onTube(st, n, f, Math.PI, x, 0, facet)[0])) +
          Math.hypot(...sub(s, onTube(st, n, f, -Math.PI / 2, x, 0, facet)[0]))) /
        4
      );
    };
    /** The point `u` (0 to 1) along, `v` metres up round, `d` out. */
    const at = (u: number, v: number, d: number) => {
      const f = f0 + (f1 - f0) * u;
      return onTube(st, n, f, angle + v / radius(f), x, d, facet);
    };
    /** How much of its width a strip keeps at `u` along: rounded off over its last 8 %. */
    const end = (u: number) =>
      Math.sqrt(Math.max(1 - (Math.max(0.08 - u, u - 0.92, 0) / 0.08) ** 2, 0)) *
      (taper ? Math.min(1, radius(f0 + (f1 - f0) * u) / taper) : 1);
    for (let i = 0; i < k; i++) {
      const [u0, u1] = [i / k, (i + 1) / k];
      const [e0, e1] = [end(u0), end(u1)];
      /** A quad from `v0` to `v1` across, `d` out, its two long edges painted `p0` and `p1`. */
      const quad = (v0: number, v1: number, d: number, p0: Paint, p1: Paint) => {
        const q = [at(u0, v0 * e0, d), at(u1, v0 * e1, d), at(u1, v1 * e1, d), at(u0, v1 * e0, d)];
        const nm = at((u0 + u1) / 2, ((v0 + v1) / 4) * (e0 + e1), d)[1];
        const paints = [p0, p0, p1, p1];
        const order = x > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
        for (const j of order) {
          out.push(...q[j][0], ...nm, ...paints[j](q[j][0], nm));
        }
      };
      // The groove: lit lips at its edges falling to the dark floor at its middle; far, all floor.
      if (lips) {
        quad(-wide / 2, 0, 0.00025, lp, fl);
        quad(0, wide / 2, 0.00025, fl, lp);
      } else {
        quad(-wide / 2, wide / 2, 0.00025, fl, fl);
      }
      quad(-thin / 2, thin / 2, 0.0005, line, line);
    }
  }
};
