// Value noise for the worlds and the draperies: smooth, seeded, no table.
const cell = (x: number, y: number, z: number, seed: number) => {
  let h = Math.imul(x, 0x27d4eb2d) ^ Math.imul(y, 0x165667b1) ^ Math.imul(z, 0x9e3779b1) ^ seed;
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const fade = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export const noise = (x: number, y: number, z: number, seed: number): number => {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const k = Math.floor(z);
  const u = fade(x - i);
  const v = fade(y - j);
  const w = fade(z - k);
  const row = (b: number, c: number) =>
    mix(cell(i, j + b, k + c, seed), cell(i + 1, j + b, k + c, seed), u);
  return mix(mix(row(0, 0), row(1, 0), v), mix(row(0, 1), row(1, 1), v), w);
};

/** Octaves of it, each half as strong and twice as fine: 0 to 1, mostly round 0.5. */
export const fbm = (x: number, y: number, z: number, seed: number, octaves: number): number => {
  let sum = 0;
  let amp = 0.5;
  let all = 0;
  for (let o = 0; o < octaves; o++) {
    sum += amp * noise(x, y, z, seed + o * 101);
    all += amp;
    amp *= 0.5;
    x = x * 2.03 + 7.1;
    y = y * 2.03 + 3.7;
    z = z * 2.03 + 5.3;
  }
  return sum / all;
};

export const smooth = (a: number, b: number, x: number): number => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export const rgbOf = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
};
