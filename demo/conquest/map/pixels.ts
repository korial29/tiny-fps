// The map's one source of chance: a hash, the same at every visit.

/** A fixed pseudo-random number in [0, 1) for a pixel and a seed: the map is the same each time. */
export const hash = (x: number, y: number, seed = 0): number => {
  let h =
    (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 2246822519)) |
    0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
