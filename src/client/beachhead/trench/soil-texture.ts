// The trenches' mud (the user, 2027-01-02: "can we improve the ground textures of the trenches? the mud"), in a layer of
// the landing's textures nothing else on this map wears: churned in ridges, clods, soles trodden into it, pebbles and
// bits of straw. Near neutral: the vertex's tone is its colour (glsl.ts). Colour, and height, which the water fills.
import { clamp } from '../../../shared/maths/clamp';
import { hash } from '../../../shared/maths/hash';
import { fbm, noise } from '../../../shared/maths/noise';
import { mix } from '../../mesh';
import { layered } from '../layers';
import { ROUGH } from '../hill/data';
import { MUD_TEX } from './data';

type Rgb = [number, number, number];
const [LOW, HIGH, PEBBLE, STRAW]: Rgb[] = [
  [74, 69, 64],
  [196, 188, 176],
  [214, 212, 206],
  [226, 206, 156],
];
/** The clods: how many a tile's side, how high. */
const CLODS = [
  [8, 0.8],
  [19, 0.75],
];
/** From `b` to `a` on a tile that repeats. */
const off = (a: number, b: number) => a - b - Math.round(a - b);

/** Soles in the tile: u, v, the way they point, radians. */
const SOLES = [
  [0.24, 0.3, 0.5],
  [0.52, 0.66, 0.8],
  [0.82, 0.2, 3.9],
];
/** A sole's half length and half width, of the tile. */
const [LONG, WIDE] = [0.115, 0.042];
/** How much (u, v) is under a sole, and its height there: lugs across it, a gap before the heel, mud squeezed up round it. */
const trodden = (u: number, v: number): [number, number] => {
  let [k, h] = [0, 0];
  for (const [a, b, way] of SOLES) {
    const [x, y] = [off(u, a), off(v, b)];
    const f = (x * Math.cos(way) + y * Math.sin(way)) / LONG;
    const s = (y * Math.cos(way) - x * Math.sin(way)) / WIDE;
    // Wider at the ball than at the heel.
    const d = Math.hypot(Math.max(Math.abs(f) - 0.55, 0) / 0.45, s / (0.85 + 0.2 * f));
    const rim = clamp(1 - Math.abs(d - 1.22) * 4);
    const under = clamp((1.05 - d) * 6);
    const lug = f > -0.42 && f < -0.25 ? 0.5 : Math.sin(f * 20) > 0 ? 0.24 : 0;
    k = Math.max(k, under);
    h += 0.2 * rim + under * lug;
  }
  return [k, h];
};

/** The texel at (u, v): the trenches' mud, or the hill's earth (`rough`): no sole, larger clods, runnels down v, more stones and roots. */
const churned = (u: number, v: number, rough = false): [Rgb, number] => {
  const wu = u + 0.09 * (noise(u * 4, v * 4, 501, 4) - 0.5);
  const wv = v + 0.09 * (noise(u * 4, v * 4, 503, 4) - 0.5);
  const [pu, pv] = [(wu + 1) % 1, (wv + 1) % 1];
  const broad = fbm(pu * 3, pv * 3, 505, 3, 3);
  // Ridges where boots have pushed it up, smeared one way.
  const ridge = 1 - 2 * Math.abs(fbm(pu * 7, pv * (rough ? 7 : 4), 507, 3, 7) - 0.5) * 1.6;
  const fine = noise(u * 42, v * 42, 509, 42);
  // Clods: round lumps in the cells of a grid, some left out.
  let clod = 0;
  // Out of round, and dragged one way.
  const cu = u + 0.035 * (noise(u * 14, v * 14, 529, 14) - 0.5) + 0.05 * (broad - 0.5);
  const cv = v + 0.05 * (noise(u * 14, v * 14, 531, 14) - 0.5);
  for (const [N, big] of CLODS) {
    const [ci, cj] = [Math.floor(cu * N), Math.floor(cv * N)];
    for (let i = ci - 1; i <= ci + 1; i++) {
      for (let j = cj - 1; j <= cj + 1; j++) {
        const [a, b] = [(i + 2 * N) % N, (j + 2 * N) % N];
        if (hash(a, b, 511) < 0.3) {
          const r = 0.35 + 0.55 * hash(a, b, 513);
          const d = Math.hypot(
            cu * N - i - hash(a, b, 515),
            (cv * N - j - hash(a, b, 517)) * (1 + 0.5 * hash(a, b, 519)),
          );
          clod = Math.max(clod, big * r * Math.sqrt(clamp(1 - (d / r) ** 2)));
        }
      }
    }
  }
  let h = 0.02 + 0.36 * broad + 0.3 * clamp(ridge) ** 2 + 0.36 * clod + 0.13 * fine;
  if (rough) {
    // Runnels the rain has cut, washed smooth at the bottom.
    const run = clamp(1 - 9 * Math.abs(fbm(pu * 6, pv * 3, 533, 2, 3) - 0.5));
    h = 1.15 * h * (1 - 0.75 * run) + 0.05 * run;
  }
  const [k, lug] = rough ? [0, 0] : trodden(u, v);
  h = h * (1 - 0.8 * k) + 0.06 * k + lug;
  let c = mix(LOW, HIGH, clamp(1.5 * h - 0.3 + 0.25 * (fine - 0.5)));
  // Pebbles, washed clean.
  const P = 20;
  const [a, b] = [Math.floor(u * P), Math.floor(v * P)];
  if (k < 0.1 && hash(a, b, 521) < (rough ? 0.13 : 0.05)) {
    const d = Math.hypot(u * P - a - 0.5, (v * P - b - 0.5) * 1.3);
    const r = 0.25 + 0.22 * hash(a, b, 523);
    if (d < r) {
      c = mix(PEBBLE, LOW, 0.7 * hash(a, b, 525) + 0.3 * (d / r));
      h += 0.2 * (1 - d / r);
    }
  }
  // Straw and root ends, a texel wide.
  for (let i = 0; i < (rough ? 16 : 9); i++) {
    const q = (n: number) => hash(i, n, 527);
    const [x, y, way] = [off(u, q(0)), off(v, q(1)), 6.28 * q(2)];
    const f = x * Math.cos(way) + y * Math.sin(way);
    const s = y * Math.cos(way) - x * Math.sin(way) - 6 * f * f * (q(3) - 0.5);
    if (Math.abs(f) < 0.016 + 0.026 * q(4) && Math.abs(s) < 0.0045) {
      c = mix(c, STRAW, 0.3 + 0.4 * q(5));
      h += 0.1;
    }
  }
  return [c, clamp(h)];
};

/** Paints the two layers over `px`, every layer of the landing's textures. */
export const churn = (px: Uint8ClampedArray): Uint8ClampedArray => {
  layered(px, [[MUD_TEX.layer, 1]], (u, v) => churned(u, v));
  layered(px, [[ROUGH.layer, 1]], (u, v) => churned(u, v, true));
  return px;
};
