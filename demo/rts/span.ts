// The steps of a marker line that can land on the canvas (2026-12-23, the RTS monkey): a control
// point's ring passing just in front of the eye projects some of its corners thousands of times off
// screen, and the line between them once drew every one of its millions of 1 × 1 rects, nearly all
// off the canvas: 30 to 170 ms of fillRect a frame (seed 7 and 457 on Highline). Only the steps
// whose pixel can fall on the canvas are walked now, on the same parametrisation (step k of n at
// a + (b - a) k / n), so every pixel drawn is the same as before.

/** Pixels outside the canvas a step may still stand and be walked: rounding moves it by half one. */
const MARGIN = 1;

/** The span along one axis of the steps whose coordinate lies within [lo, hi], as [k0, k1]. */
const axis = (a: number, b: number, n: number, lo: number, hi: number): [number, number] => {
  const d = b - a;
  if (d === 0) {
    return a >= lo && a <= hi ? [0, n] : [1, 0];
  }
  const t0 = ((lo - a) / d) * n;
  const t1 = ((hi - a) / d) * n;
  return [Math.floor(Math.min(t0, t1)) - 1, Math.ceil(Math.max(t0, t1)) + 1];
};

/**
 * The line from (ax, ay) to (bx, by) in `n` steps, kept to the steps that may fall on a canvas of
 * `w` × `h`: [k0, k1], empty when k0 > k1. Each step outside it lands off the canvas.
 */
export const spanOf = (
  ax: number,
  ay: number,
  bx: number,
  by: number,
  n: number,
  w: number,
  h: number,
): [number, number] => {
  const [x0, x1] = axis(ax, bx, n, -MARGIN, w + MARGIN);
  const [y0, y1] = axis(ay, by, n, -MARGIN, h + MARGIN);
  return [Math.max(0, x0, y0), Math.min(n, x1, y1)];
};
