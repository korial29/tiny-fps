// What the trenches' revetments wear (the user, 2027-01-02: "leave no plain texture on the trenches' panels"), in layers of
// the landing's textures nothing else on this map draws (data.ts WEAR): the woven geotextile, stained and worn, and the
// same cloth with the mud climbing it, which meet at any tile's edge; and two galvanised sheets side by side, one
// rustier, from foot to top. v goes up the wall. Colour and height.
import { clamp } from '../../../shared/maths/clamp';
import { hash } from '../../../shared/maths/hash';
import { fbm, noise } from '../../../shared/maths/noise';
import { mix } from '../../mesh';
import { SIZE } from '../../render/textures';
import { layered } from '../layers';
import { WEAR } from './data';

type Rgb = [number, number, number];
const [TAN, STAIN, PALE, HOLE, MUDDY, ZINC, DULL, RUST, CRUST]: Rgb[] = [
  [170, 149, 115],
  [104, 86, 62],
  [192, 175, 142],
  [44, 36, 28],
  [82, 64, 48],
  [154, 161, 163],
  [108, 116, 120],
  [146, 86, 50],
  [88, 52, 36],
];

/** Worn through or torn: u, v, how long down and across, how far it leans. */
const TEARS = [
  [0.27, 0.62, 0.07, 0.016, 0.25],
  [0.74, 0.3, 0.035, 0.022, -0.5],
];

const woven = (u: number, v: number, muddy: boolean): [Rgb, number] => {
  const [x, y] = [Math.floor(u * SIZE), Math.floor(v * SIZE)];
  // A tape over, a tape under, two texels each; some tapes paler from end to end.
  const [i, j] = [x >> 1, y >> 1];
  const over = (i + j) & 1;
  const tape = over ? hash(i, 1, 541) : hash(j, 2, 541);
  const edge = over ? x & 1 : y & 1;
  const broad = fbm(u * 3, v * 3, 543, 3, 3);
  const blot = noise(u * 7, v * 5, 545, 35);
  // Rain runs down it from the top: long along v.
  const rain = clamp(2.4 * noise(u * 24, v * 2, 547, 24) - 1.3);
  // Creases between the pickets, slantwise.
  const crease = Math.abs(noise(u * 3 + v * 2, v * 4, 549, 12) - 0.5);
  const fold = clamp(1 - crease * 11);
  let c = mix(TAN, STAIN, clamp(1.9 * (broad - 0.45) + 0.55 * rain + 0.4 * clamp(blot - 0.62) * 3));
  c = mix(c, PALE, clamp(0.9 * clamp(0.42 - broad) * 3 + 0.3 * fold));
  let k = 0.84 + 0.18 * tape + 0.08 * over - 0.06 * edge;
  let h = 0.3 + 0.03 * over + 0.03 * tape + 0.14 * fold;
  // A seam where two widths overlap, stitched beside it.
  if (x === 66) {
    k *= 0.55;
  } else if (x === 63 && y % 4 < 2) {
    [c, h] = [PALE, 0.8];
  }
  for (const [a, b, long, wide, lean] of TEARS) {
    const s = (v - b) / long;
    const d =
      Math.abs(u - a - lean * (v - b)) / wide + 0.5 * (noise(u * 32, v * 32, 551, 32) - 0.5);
    const gape = Math.sqrt(clamp(1 - s * s));
    if (d < gape && gape > 0) {
      [c, k, h] = [HOLE, 1, 0.05];
    } else if (d < gape + 0.9 && Math.abs(s) < 1.25) {
      // Frayed round it.
      c = mix(c, PALE, 0.7);
      k *= hash(x, y, 553) < 0.35 ? 0.7 : 1.05;
    }
  }
  if (muddy) {
    const climb =
      0.16 + 0.52 * fbm(u * 5, 0.5, 555, 3, 5) + 0.18 * (noise(u * 20, v * 20, 557, 20) - 0.5);
    const mud = clamp((climb - v) * 7);
    const damp = clamp((climb + 0.24 - v) * 3.5);
    const spot = noise(u * 26, v * 26, 559, 26) > 0.5 + 0.55 * v ? 0.75 * clamp(3 - 3.6 * v) : 0;
    c = mix(mix(c, STAIN, 0.75 * damp), MUDDY, Math.max(0.9 * mud, spot));
    k = k * (1 - 0.6 * mud) + 0.6 * mud * (0.8 + 0.4 * noise(u * 30, v * 30, 561, 30));
    h += 0.25 * mud * noise(u * 18, v * 18, 563, 18);
  }
  return [c.map(w => w * k) as Rgb, clamp(h)];
};

const galvanised = (u: number, v: number): [Rgb, number] => {
  const old = u < 0.5 ? 0 : 1;
  const across = (u * 2) % 1;
  // The zinc's crystals, each its own grey: the nearest of points scattered one a square.
  const N = 40;
  let [best, id] = [9, 0];
  for (let i = -1; i <= 1; i++) {
    for (let j = -1; j <= 1; j++) {
      const [a, b] = [Math.floor(u * N) + i, Math.floor(v * N) + j];
      const d = Math.hypot(u * N - a - hash(a, b, 571), v * N - b - hash(a, b, 573));
      if (d < best) {
        [best, id] = [d, hash(a, b, 575)];
      }
    }
  }
  const broad = fbm(u * 6, v * 4, 577 + old, 3, 12);
  const fine = noise(u * 44, v * 44, 579, 44);
  const side = Math.min(across, 1 - across);
  // Rust eats in from the edges, and runs down from the top and from the bolts under the waling bar.
  const from =
    clamp(1 - side * 9) * 0.5 + clamp((v - 0.9) * 8) * 0.75 + clamp((0.16 - v) * 6) * 0.6;
  const run = clamp(2.8 * noise(u * 34, v * 2.5, 581, 34) - 1.45);
  const falls = run * (clamp(1.3 * v - 0.1) * 0.55 + (v < 0.66 ? clamp(1.5 * v) * 0.5 : 0));
  const rust = clamp(
    1.5 * from * (0.35 + broad) + falls + (old ? 2.6 : 1.9) * (broad - (old ? 0.47 : 0.62)),
  );
  let c = mix(ZINC, DULL, clamp(0.85 * id + 0.9 * (broad - 0.4)));
  c = mix(
    c,
    mix(RUST, CRUST, clamp(1.6 * fine - 0.3)),
    clamp(1.25 * rust - 0.08 + 0.3 * (fine - 0.5) * clamp(rust * 4)),
  );
  const climb = 0.05 + 0.34 * fbm(u * 10, 0.5, 583, 3, 10);
  const spot = noise(u * 40, v * 40, 585, 40) > 0.6 + 1.1 * v ? 0.7 : 0;
  const mud = Math.max(clamp((climb - v) * 9), spot);
  c = mix(c, MUDDY, 0.88 * mud);
  const k = (0.92 + 0.14 * fine) * (1 - 0.15 * clamp(v < 0.3 ? 1 - v / 0.3 : 0));
  return [
    c.map(w => w * k) as Rgb,
    clamp(0.55 + 0.05 * id - 0.14 * rust * fine + 0.12 * mud * fine),
  ];
};

/** Paints the three layers over `px`, every layer of the landing's textures. */
export const wear = (px: Uint8ClampedArray): Uint8ClampedArray => {
  layered(px, [[WEAR.cloth, 1]], (u, v) => woven(u, v, false));
  layered(px, [[WEAR.foot, 1]], (u, v) => woven(u, v, true));
  layered(px, [[WEAR.sheet, 1]], galvanised);
  return px;
};
