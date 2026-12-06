// Highline's stone: the towers' formed concrete, the roofs' pavers and the podium's granite. Each
// writes one HS x HS layer of RGBA (colour, height in alpha) at byte `o` of `px`; texel (i, j) is
// u = (i + 0.5) / HS across, v = (j + 0.5) / HS up, and the tile spans 4 m both ways (ids.ts), so
// x and y below are metres from its corner, y up.
import { hash } from '../../../shared/maths/hash';
import { HS } from './ids';
import { clamp, fbm, grain, lattice, len, smooth } from './noise';

/** Metres a tile spans: every surface of this file. */
const M = 4;

export type Layer = (px: Uint8ClampedArray, o: number) => void;

/** Writes texel k (its index in the layer) at byte o: colour r, g, b in 0..255 and height h in 0..1. */
export const put = (
  px: Uint8ClampedArray,
  o: number,
  k: number,
  r: number,
  g: number,
  b: number,
  h: number,
) => {
  const at = o + k * 4;
  px[at] = r;
  px[at + 1] = g;
  px[at + 2] = b;
  px[at + 3] = h * 255;
};

/**
 * Concrete cast against 2 m by 1 m form panels: a fine dark joint round each, six tie holes in two
 * rows with a faint drip under each, bugholes (small pits, more near a panel's top), a tone a panel,
 * a cloudy mottle, sand grain, and darker streaks hanging from the top of the tile: from under the
 * storey's band, where the rain runs off it.
 */
export const wall: Layer = (px, o) => {
  const cloud = fbm(3, 4, 101);
  const sand = lattice(256, 103);
  const streakFine = lattice(96, 105);
  const streakWide = lattice(12, 107);
  const g = grain(HS, 109);
  for (let j = 0; j < HS; j++) {
    for (let i = 0; i < HS; i++) {
      const u = (i + 0.5) / HS;
      const v = (j + 0.5) / HS;
      const x = u * M;
      const y = v * M;
      const px0 = x % 2;
      const py0 = y % 1;
      const pa = Math.floor(x / 2);
      const pb = Math.floor(y);
      const edge = Math.min(px0, 2 - px0, py0, 1 - py0);
      // The tie holes: thirds across, quarters up.
      const tx = px0 - Math.min(Math.max(Math.round(px0 * 1.5 - 0.5), 0), 2) / 1.5 - 1 / 3;
      const ty = py0 - (py0 < 0.5 ? 0.25 : 0.75);
      const tr = Math.sqrt(tx * tx + ty * ty);
      const drip =
        Math.abs(tx) < 0.01 && ty < 0 && ty > -0.22
          ? (1 + ty / 0.22) * (1 - Math.abs(tx) / 0.01)
          : 0;
      // Bugholes on a 2 cm grid.
      const ba = Math.floor(x * 50);
      const bb = Math.floor(y * 50);
      const bh = hash(ba, bb, 111);
      const pit =
        bh < 0.004 + 0.01 * smooth(0.6, 0.95, py0)
          ? clamp(1 - len(x * 50 - ba - 0.5, y * 50 - bb - 0.5) / (0.25 + 20 * bh))
          : 0;
      const m = cloud(u, v);
      const streak =
        (0.55 * streakFine(x * 24, 0) + 0.45 * streakWide(x * 3, 0)) ** 2 *
        Math.exp(-(M - y) / 1.1) *
        (0.6 + 0.4 * m);
      let k =
        (0.96 + 0.05 * (hash(pa, pb, 113) - 0.5) * 2) *
        (0.94 + 0.12 * m) *
        (0.97 + 0.04 * sand(u * 256, v * 256) + 0.025 * (g[j * HS + i] - 0.5)) *
        (1 - 0.2 * streak - 0.05 * drip) *
        (1 - 0.3 * pit);
      let h = 0.7 + 0.08 * m + 0.03 * g[j * HS + i] - 0.25 * pit;
      if (tr < 0.03) {
        // The hole's plug: a dark recess in a slightly darker cone.
        const d = tr < 0.019 ? 1 : 1 - (tr - 0.019) / 0.011;
        k *= 1 - 0.5 * d;
        h = 0.7 - 0.55 * d;
      }
      // The joint between form panels: a soft dark line with a faint lip of grout beside it.
      const joint = smooth(0.0075, 0.002, edge);
      k *= (1 - 0.28 * joint) * (1 + 0.03 * smooth(0.016, 0.009, edge) * (1 - joint));
      h -= 0.08 * joint;
      put(px, o, j * HS + i, 212 * k, 212 * k, 208 * k, clamp(h));
    }
  }
};

/**
 * Roof slabs of 1 m by 50 cm in a running bond, on pedestals: an open joint of 5 mm round each,
 * a rounded arris, a fine exposed aggregate (pale and dark grains in a pale matrix), a tone and a
 * slight tilt a slab, dust and a little moss gathered along the joints, and broad patches where
 * water stood.
 */
export const roof: Layer = (px, o) => {
  const cloud = fbm(2, 4, 121);
  const dust = fbm(16, 3, 123);
  const g = grain(HS, 125);
  const pebble = lattice(160, 127);
  for (let j = 0; j < HS; j++) {
    for (let i = 0; i < HS; i++) {
      const u = (i + 0.5) / HS;
      const v = (j + 0.5) / HS;
      const x = u * M;
      const y = v * M;
      const b = Math.floor(y * 2);
      const xs = x + (b & 1) * 0.5;
      const a = Math.floor(xs) % M;
      const lx = xs - Math.floor(xs) - 0.5;
      const ly = y * 2 - b - 0.5;
      const edge = Math.min(0.5 - Math.abs(lx), (0.5 - Math.abs(ly)) / 2);
      const tone = 0.93 + 0.1 * hash(a, b, 129);
      const warm = (hash(a, b, 131) - 0.5) * 0.04;
      const tilt = (hash(a, b, 133) - 0.5) * lx + (hash(a, b, 135) - 0.5) * ly;
      const gv = g[j * HS + i];
      const stone = gv > 0.9 ? 1.1 : gv < 0.08 ? 0.8 : 1;
      const m = cloud(u, v);
      const pb = pebble(u * 160, v * 160);
      const du = dust(u, v);
      const wet = smooth(0.55, 0.78, m) * 0.1;
      const joint = smooth(0.04, 0.0, edge) * (0.4 + 0.8 * du);
      const moss = joint * smooth(0.6, 0.78, dust(u + 0.37, v + 0.21)) * hash(a, b, 137);
      let k = tone * stone * (0.96 + 0.07 * pb) * (1 - wet) * (1 - 0.14 * joint);
      let h = 0.72 + 0.12 * tilt + 0.04 * (stone - 1) + 0.03 * pb;
      if (edge < 0.01) {
        // The arris rounds down to the joint.
        const r = edge / 0.01;
        h -= 0.08 * (1 - Math.sqrt(r));
        k *= 0.86 + 0.14 * r;
      }
      // The open joint, soft over a texel and a half so no stretch of it drops between texels.
      const gap = smooth(0.0065, 0.0015, edge);
      k *= 1 - 0.55 * gap;
      h -= 0.1 * gap;
      const r0 = 214 * (1 + warm);
      const g0 = 212;
      const b0 = 206 * (1 - warm);
      put(
        px,
        o,
        j * HS + i,
        (r0 * (1 - moss) + 110 * moss) * k,
        (g0 * (1 - moss) + 120 * moss) * k,
        (b0 * (1 - moss) + 84 * moss) * k,
        clamp(h),
      );
    }
  }
};

/** The granite's grains: black mica, white quartz, pink feldspar, grey. */
const GRANITE = [58, 58, 60, 214, 210, 204, 176, 150, 142, 138, 136, 134];

/** Honed granite in slabs of 1.33 m by 0.67 m: salt and pepper grains, a tone a slab, faint veins, 4 mm joints. */
export const podium: Layer = (px, o) => {
  const g = grain(HS, 141);
  const vein = fbm(4, 4, 143);
  const fleck = lattice(200, 145);
  for (let j = 0; j < HS; j++) {
    for (let i = 0; i < HS; i++) {
      const u = (i + 0.5) / HS;
      const v = (j + 0.5) / HS;
      const x = u * M;
      const y = v * M;
      const a = Math.floor(x * 0.75);
      const b = Math.floor(y * 1.5);
      const lx = x * 0.75 - a;
      const ly = y * 1.5 - b;
      const edge = Math.min(lx / 0.75, (1 - lx) / 0.75, ly / 1.5, (1 - ly) / 1.5);
      const gv = g[j * HS + i];
      const f = fleck(u * 200, v * 200);
      const vn = 1 - Math.abs(vein(u, v) - 0.5) * 2;
      // A grain of black mica, white quartz, pink feldspar or the grey between them.
      const pick = gv < 0.22 ? 0 : gv > 0.8 ? 1 : f > 0.7 ? 2 : 3;
      const k = (0.92 + 0.12 * hash(a, b, 147)) * (0.94 + 0.12 * f) * (1 + 0.1 * vn ** 6);
      const r = GRANITE[pick * 3] * k;
      const gr = GRANITE[pick * 3 + 1] * k;
      const bl = GRANITE[pick * 3 + 2] * k;
      if (edge < 0.0025) {
        put(px, o, j * HS + i, 40, 40, 42, 0.35);
      } else {
        put(px, o, j * HS + i, r, gr, bl, 0.82 + 0.03 * f);
      }
    }
  }
};
