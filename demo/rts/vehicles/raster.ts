// A model's vertices as a small pixel picture: an orthographic view from ahead, to one side and
// above, flat colours under one light, each texel over its nearest triangle, a dark line round the
// whole. No DOM (raster.test.ts); pictures.ts puts the result on a canvas.
import { STRIDE } from '../../../src/client/mesh';

/** Radians the model is turned about its up axis (its nose is -z), then tipped toward the eye. */
const [TURN, TIP] = [2.45, 0.55];
/** Toward the light, in the view's frame (x right, y up, z to the eye). */
const LIGHT = [-0.45, 0.75, 0.48];
/** Samples a texel each way. */
const SUB = 3;

const [cy, sy, cx, sx] = [Math.cos(TURN), Math.sin(TURN), Math.cos(TIP), Math.sin(TIP)];

const toView = (x: number, y: number, z: number): [number, number, number] => {
  const [a, c] = [x * cy + z * sy, z * cy - x * sy];
  return [a, y * cx - c * sx, c * cx + y * sx];
};

/** RGBA pixels of `size` x `size` of the triangles `v` (mesh.ts's layout), transparent round them. */
export const raster = (v: ArrayLike<number>, size: number): Uint8ClampedArray => {
  const n = Math.floor(v.length / STRIDE);
  const pts = Array.from({ length: n }, (_, i) =>
    toView(v[i * STRIDE], v[i * STRIDE + 1], v[i * STRIDE + 2]),
  );
  const span = [0, 1].map(k => {
    let [lo, hi] = [Infinity, -Infinity];
    for (const p of pts) {
      lo = Math.min(lo, p[k]);
      hi = Math.max(hi, p[k]);
    }
    return [lo, hi];
  });
  const big = size * SUB;
  const k = (big - 4 * SUB) / Math.max(span[0][1] - span[0][0], span[1][1] - span[1][0]);
  const [mx, my] = span.map(([lo, hi]) => (lo + hi) / 2);
  const rgb = new Float32Array(big * big * 3);
  const depth = new Float32Array(big * big).fill(-Infinity);
  for (let t = 0; t + 2 < n; t += 3) {
    const [a, b, c] = [0, 1, 2].map(j => {
      const p = pts[t + j];
      return [big / 2 + (p[0] - mx) * k, big / 2 - (p[1] - my) * k, p[2]];
    });
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    if (!area) {
      continue;
    }
    const o = t * STRIDE;
    const normal = toView(v[o + 3], v[o + 4], v[o + 5]);
    // A glowing part (flag.ts glow(), layer -2) takes no shading.
    const lit =
      v[o + 8] === -2 ? 1 : 0.7 + 0.75 * Math.abs(normal.reduce((s, x, i) => s + x * LIGHT[i], 0));
    const colour = [v[o + 6], v[o + 7], v[o + 9]].map(x => Math.min(1, x * lit) * 255);
    const [x0, x1] = [Math.min(a[0], b[0], c[0]), Math.max(a[0], b[0], c[0])];
    const [y0, y1] = [Math.min(a[1], b[1], c[1]), Math.max(a[1], b[1], c[1])];
    for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(big - 1, y1); y++) {
      for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(big - 1, x1); x++) {
        const [px, py] = [x + 0.5, y + 0.5];
        const u = ((b[0] - px) * (c[1] - py) - (c[0] - px) * (b[1] - py)) / area;
        const w = ((c[0] - px) * (a[1] - py) - (a[0] - px) * (c[1] - py)) / area;
        const s = 1 - u - w;
        const z = u * a[2] + w * b[2] + s * c[2];
        if (u >= 0 && w >= 0 && s >= 0 && z > depth[y * big + x]) {
          depth[y * big + x] = z;
          rgb.set(colour, (y * big + x) * 3);
        }
      }
    }
  }
  const out = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const sum = [0, 0, 0];
      let hits = 0;
      for (let j = 0; j < SUB * SUB; j++) {
        const at = (y * SUB + ((j / SUB) | 0)) * big + x * SUB + (j % SUB);
        if (depth[at] > -Infinity) {
          hits++;
          sum.forEach((_, i) => (sum[i] += rgb[at * 3 + i]));
        }
      }
      // Half covered or more: a texel of the model, so that its edge stays crisp.
      if (hits * 2 >= SUB * SUB) {
        out.set([...sum.map(s => s / hits), 255], (y * size + x) * 4);
      }
    }
  }
  const solid = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < size && y < size && out[(y * size + x) * 4 + 3] === 255;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (
        !solid(x, y) &&
        (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))
      ) {
        out.set([7, 8, 11, 254], (y * size + x) * 4);
      }
    }
  }
  return out;
};
