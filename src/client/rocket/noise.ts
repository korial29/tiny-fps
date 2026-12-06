// The puffs' texture: two fields of billows that repeat, a byte each. Made once, at the map's load.
import { ease } from '../shape/ease';

/** Texels a side. */
export const TEXELS = 128;

const hash = (x: number, y: number, s: number) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** Value noise of `n` cells a side, repeating; (u, v) in 0..1. */
const value = (u: number, v: number, n: number, s: number) => {
  const [x, y] = [u * n, v * n];
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [f, g] = [x - i, y - j];
  const [a, b] = [ease(f), ease(g)];
  const at = (p: number, q: number) => hash((i + p) % n, (j + q) % n, s);
  const top = at(0, 0) + (at(1, 0) - at(0, 0)) * a;
  const low = at(0, 1) + (at(1, 1) - at(0, 1)) * a;
  return top + (low - top) * b;
};

/** Round lobes with sharp creases between them, as smoke billows: 1 - |noise|, over four octaves. */
const billow = (u: number, v: number, s: number) => {
  let [sum, k, all] = [0, 1, 0];
  for (let n = 5; n <= 40; n *= 2) {
    sum += k * Math.abs(2 * value(u, v, n, s + n) - 1);
    all += k;
    k *= 0.55;
  }
  return 1 - sum / all;
};

/** The texture's texels, two bytes each. */
export const noise = (): Uint8Array => {
  const out = new Uint8Array(TEXELS * TEXELS * 2);
  for (let o = 0; o < out.length; o++) {
    const i = o >> 1;
    const b = billow((i % TEXELS) / TEXELS, Math.floor(i / TEXELS) / TEXELS, (o & 1) * 91 + 3);
    // Spread over the whole byte: a sum of octaves gathers round its middle.
    out[o] = 255 * Math.min(Math.max((b - 0.35) / 0.6, 0), 1);
  }
  return out;
};
