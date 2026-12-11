// The boxes that cover a shape on a square grid, for the rocks' collision (moon.ts fitted(), Landfall's islets).

/**
 * Boxes on a grid of N by N points (`inl`, 1 where the shape is, row j at j * N), each [i0, j0, i1,
 * j1] in points: every box in the shape that no wider box holds is listed, then picked one after
 * the other, the largest first, then the one that brings the most of the outline (points in the
 * shape with a neighbour out of it) within NEAR points of a box, overlapping one already picked,
 * until the whole outline is, or 40 boxes. No crack between them.
 */
export const cover = (inl: Uint8Array, N: number, NEAR: number): number[][] => {
  const on = (i: number, j: number) => i >= 0 && i < N && j >= 0 && j < N && inl[i + j * N] > 0;
  // The outline: points in the rock with a neighbour out of it. `left` counts those no box is near yet, summed from the corner.
  const edge = new Uint8Array(N * N);
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      edge[i + j * N] =
        on(i, j) && !(on(i - 1, j) && on(i + 1, j) && on(i, j - 1) && on(i, j + 1)) ? 1 : 0;
    }
  }
  // Every box on the grid that is in the rock and no wider box holds: between two columns, each run of points in all of them.
  const rects: number[][] = [];
  const all = new Uint8Array(N);
  // Between every other column on a wide grid.
  const hop = N > 48 ? 2 : 1;
  for (let i0 = 0; i0 < N; i0 += hop) {
    all.fill(1);
    for (let i1 = i0; i1 < N; i1++) {
      let any = false;
      for (let j = 0, from = 0; j <= N; j++) {
        all[j] = j < N && all[j] && inl[i1 + j * N] ? 1 : 0;
        if (!all[j]) {
          if (j - 1 - from >= 2 && i1 - i0 >= 2 && (i1 - i0) % hop === 0) {
            rects.push([i0, from, i1, j - 1]);
          }
          any ||= j - 1 > from;
          from = j + 1;
        }
      }
      if (!any) {
        break;
      }
    }
  }
  const sum = new Int32Array((N + 1) * (N + 1));
  const count = (i0: number, j0: number, i1: number, j1: number) => {
    const [a0, b0, a1, b1] = [
      Math.max(i0, 0),
      Math.max(j0, 0),
      Math.min(i1, N - 1) + 1,
      Math.min(j1, N - 1) + 1,
    ];
    return (
      sum[a1 + b1 * (N + 1)] -
      sum[a0 + b1 * (N + 1)] -
      sum[a1 + b0 * (N + 1)] +
      sum[a0 + b0 * (N + 1)]
    );
  };
  const picked: number[][] = [];
  for (let k = 0; k < 40 && rects.length; k++) {
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        sum[i + 1 + (j + 1) * (N + 1)] =
          edge[i + j * N] +
          sum[i + (j + 1) * (N + 1)] +
          sum[i + 1 + j * (N + 1)] -
          sum[i + j * (N + 1)];
      }
    }
    let [best, score] = [-1, 0];
    for (let m = 0; m < rects.length; m++) {
      const q = rects[m];
      if (k && !picked.some(p => q[0] < p[2] && p[0] < q[2] && q[1] < p[3] && p[1] < q[3])) {
        continue;
      }
      const area = (q[2] - q[0]) * (q[3] - q[1]);
      const gain = k ? count(q[0] - NEAR, q[1] - NEAR, q[2] + NEAR, q[3] + NEAR) : 2;
      const v = k ? gain * 1e6 + area : area;
      if (gain >= 2 && v > score) {
        [best, score] = [m, v];
      }
    }
    if (best < 0) {
      break;
    }
    const [i0, j0, i1, j1] = rects[best];
    picked.push(rects[best]);
    for (let i = Math.max(i0 - NEAR, 0); i <= Math.min(i1 + NEAR, N - 1); i++) {
      for (let j = Math.max(j0 - NEAR, 0); j <= Math.min(j1 + NEAR, N - 1); j++) {
        edge[i + j * N] = 0;
      }
    }
  }
  return picked;
};
