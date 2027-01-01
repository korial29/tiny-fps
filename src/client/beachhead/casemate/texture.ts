// The casemates' concrete, in two layers of the landing's textures nothing else on this map wears: TEX.BRICK,
// cast in boards 32 cm wide, the grain and the joints of the timber in it, tie holes, pores, rain's
// streaks; and TEX.MOSS, the same panel with the rust that ran out of its ties and its chipped cover.
// Both meet at any panel's edge. v goes up the wall. Colour and height.
import { clamp } from '../../../shared/maths/clamp';
import { hash } from '../../../shared/maths/hash';
import { fbm, noise } from '../../../shared/maths/noise';
import { TEX } from '../../../shared/types';
import { mix } from '../../mesh';
import { SIZE } from '../../render/textures';

type Rgb = [number, number, number];
const [PALE, DAMP, RUST, GRAVEL]: Rgb[] = [
  [178, 178, 172],
  [104, 104, 98],
  [126, 72, 38],
  [142, 132, 114],
];
const BOARDS = 8;
/** The ties' holes, u and v. */
const TIES = [
  [0.25, 0.3125],
  [0.75, 0.3125],
  [0.25, 0.8125],
  [0.75, 0.8125],
];
/** Where the cover broke off on a stained panel: u, v, radius. */
const SPALLS = [
  [0.42, 0.6, 0.075],
  [0.66, 0.16, 0.05],
];

const panel = (u: number, v: number, stained: boolean): [Rgb, number] => {
  const b = Math.floor(v * BOARDS);
  const fv = (v * BOARDS) % 1;
  // Each board's end, where the next one starts.
  const end = Math.abs(u - (0.12 + 0.76 * hash(b, 1, 331)));
  // The shutter's own edge, all the way up, every tile.
  const joint = fv < 0.07 || end < 0.005 || u < 0.012;
  const grain = noise(u * 10, v * 128, 333 + b, 128);
  const broad = fbm(u * 4, v * 4, 335, 3, 4);
  const pore = hash(Math.floor(u * SIZE), Math.floor(v * SIZE), 337) > 0.988;
  // The rain runs down: long along v.
  const rain = clamp(2.6 * noise(u * 20, v * 2, 339, 20) - 1.25) * clamp(0.3 + broad);
  const tone = 0.93 + 0.08 * (hash(b, 2, 341) - 0.5) + 0.05 * (grain - 0.5);
  let c = mix(PALE, DAMP, clamp(0.7 * rain + 0.9 * clamp(0.42 - broad) + (joint ? 0.3 : 0)));
  let h = 0.72 + 0.06 * grain + 0.05 * hash(b, 3, 343) - (joint ? 0.14 : 0) - (pore ? 0.2 : 0);
  for (const [i, [tu, tv]] of TIES.entries()) {
    const d = Math.hypot(u - tu, v - tv);
    if (stained && i !== 1) {
      // Down from the hole, wandering, thinner and paler as it goes.
      const down = tv - v;
      const long = 0.16 + 0.14 * hash(i, 4, 345);
      const off = Math.abs(u - tu - 0.008 * Math.sin(down * 50 + i));
      const t = clamp(down / long);
      const run = down > 0 ? clamp(1.5 - off / (0.018 * (1 - 0.6 * t))) * (1 - t) : 0;
      c = mix(c, RUST, clamp(0.75 * run + 0.7 * clamp(1.6 - d / 0.02)));
    }
    if (d < 0.015) {
      [c, h] = [mix(c, [40, 38, 36], 0.75), 0.3];
    }
  }
  if (stained) {
    for (const [su, sv, r] of SPALLS) {
      const d =
        Math.hypot(u - su, (v - sv) * 1.5) / (r * (0.65 + 0.7 * noise(u * 24, v * 24, 347, 24)));
      if (d < 1) {
        const stone = hash(Math.floor(u * 64), Math.floor(v * 64), 349);
        c = mix(GRAVEL, stone > 0.6 ? PALE : DAMP, 0.55 * stone);
        h = 0.3 + 0.25 * stone;
      }
    }
  }
  return [c.map(w => w * tone * (pore ? 0.8 : 1)) as Rgb, clamp(h)];
};

/** Paints the two layers over `px`, every layer of the landing's textures. */
export const formwork = (px: Uint8ClampedArray): Uint8ClampedArray => {
  for (const [layer, stained] of [
    [TEX.BRICK, false],
    [TEX.MOSS, true],
  ] as const) {
    for (let i = 0; i < SIZE * SIZE; i++) {
      const [c, h] = panel((i % SIZE) / SIZE, Math.floor(i / SIZE) / SIZE, stained);
      px.set([...c, 255 * h], (layer * SIZE * SIZE + i) * 4);
    }
  }
  return px;
};
