// SMAA's area texture, made at load (no image in the game): for an edge between a pixel and its
// neighbour below (or left), how much of the pixel the true outline covers, from the run of edge it
// sits on. The run's ends each have a crossing edge on the pixel's side (+), the neighbour's (-) or
// none; the outline is rebuilt from them as SMAA does: from a crossing end, half a pixel off the
// edge, to the run's middle, or straight from one end to the other when they cross on opposite
// sides (a Z). Its integral over the pixel says which side blends into the other and by how much.

/** The outline's height at the crossing ends of each kind: none, the pixel's side, the neighbour's. */
const ENDS = [0, 0.5, -0.5];
/** Samples taken across a pixel to integrate the outline. */
const STEPS = 32;

/** The outline's height at s along a run of d pixels whose ends stand at h0 and h1. */
const height = (s: number, d: number, h0: number, h1: number) => {
  if (h0 * h1 < 0) {
    return h0 + ((h1 - h0) * s) / d;
  }
  const m = d / 2;
  return s < m ? h0 * (1 - s / m) : (h1 * (s - m)) / m;
};

/**
 * The area of the pixel `left` pixels from the run's start and `right` from its end, whose ends
 * cross the kinds e1 and e2 (indices into ENDS): [the share of the pixel taken by the neighbour's
 * side, the share of the neighbour taken by the pixel's]. One of them is 0: where the outline
 * crosses the edge inside the pixel the larger part is kept, as SMAA does.
 */
export const area = (e1: number, e2: number, left: number, right: number): [number, number] => {
  const d = left + right + 1;
  let [up, down] = [0, 0];
  for (let i = 0; i < STEPS; i++) {
    const h = height(left + (i + 0.5) / STEPS, d, ENDS[e1], ENDS[e2]);
    up += Math.max(h, 0) / STEPS;
    down += Math.max(-h, 0) / STEPS;
  }
  return up > down ? [up, 0] : [0, down];
};

/**
 * The texture's bytes, RG8: the 9 pairs of end kinds side by side, each a square of `max + 1`
 * pixels, its distance to the run's start along x and to its end along y.
 */
export const areaTexture = (max: number) => {
  const n = max + 1;
  const out = new Uint8Array(9 * n * n * 2);
  for (let e = 0; e < 9; e++) {
    for (let r = 0; r < n; r++) {
      for (let l = 0; l < n; l++) {
        const [a, b] = area(Math.floor(e / 3), e % 3, l, r);
        const at = (r * 9 * n + e * n + l) * 2;
        out[at] = Math.round(a * 255);
        out[at + 1] = Math.round(b * 255);
      }
    }
  }
  return out;
};
