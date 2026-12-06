// Integer hashing of lattice points, the same on every engine: Math.imul and shifts only, so the
// host, the predictor and the drawing agree to the bit. No DOM, no Node API.

/** Integer hash of the lattice point (x, y) under the seed `s`, to [0, 1). */
export const hash = (x: number, y: number, s: number): number => {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 144665)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
