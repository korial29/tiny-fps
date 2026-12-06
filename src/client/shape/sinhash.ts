// The classic shader hash on the CPU: the fraction of a sine scaled up. Designed from
// station/hull.ts, station/computer.ts, station/satellite.ts and moonbase/samples.ts, whose
// operation order it keeps; each call site keeps its own way of folding its integers into x.

/** A hash of `x` in [0, 1): the fraction of sin(x) × 43758.5453. Not bit-exact across engines. */
export const sinHash = (x: number) => {
  const h = Math.sin(x) * 43758.5453;
  return h - Math.floor(h);
};
