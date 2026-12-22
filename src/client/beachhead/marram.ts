// A tuft of marram on the landing's dune (shared/beachhead/flora.ts GROVE.marram): thin blades
// from one root, each a strip that tapers to a point and arches over toward its tip, a few dry and
// straw; and, for the far shapes' tiles (Decor.grassFar, to GRASS_FAR), a fan of broad spikes
// that keeps its outline without blades too thin to hold a pixel. On MASS (foliage/layers.ts):
// lit as leaves, not cut into a leaflet by FERN_BLADE. Static: Landfall's wind path is the palms'
// instances' (palms/glsl.ts), which the grass tiles do not run.
import { hash } from '../../shared/maths/hash';
import { MASS } from '../foliage/layers';
import { MARRAM_TUFT as T } from './data';

/** A vertex into `o`: place, a normal leant up as the fronds' are (lit from above on both faces), colour. */
const put = (
  o: number[],
  x: number,
  y: number,
  z: number,
  nx: number,
  nz: number,
  c: number[],
  k: number,
) => {
  const m = 1 / Math.hypot(nx, 1.4, nz);
  o.push(x, y, z, nx * m, 1.4 * m, nz * m, c[0] * k, c[1] * k, MASS, c[2] * k);
};

/** The tuft at (x, y, z), seed `s`: its blades into `near`, its fan into `far`. */
export const marram = (
  near: number[],
  far: number[],
  x: number,
  y: number,
  z: number,
  s: number,
) => {
  const h = (k: number) => hash(s, k, 175);
  for (let i = 0; i < T.blades; i++) {
    const g = (k: number) => hash(s, i * 8 + k, 177);
    const a = (2 * Math.PI * (i + 0.8 * g(0))) / T.blades;
    const [ca, sa] = [Math.cos(a), Math.sin(a)];
    const r = T.root * Math.sqrt(g(1));
    let [px, py, pz] = [x + r * ca, y, z + r * sa];
    const rise = T.rise[0] + T.rise[1] * (g(2) - 0.5) - 0.25 * (r / T.root);
    const len = T.long[0] + T.long[1] * g(3);
    const dry = g(4) < T.dry;
    const shade = 0.82 + 0.3 * g(5);
    // Across the blade, turned a little off the way it leans: a strip seen edge on from nowhere.
    const t = a + Math.PI / 2 + 0.6 * (g(6) - 0.5);
    const [tx, tz] = [Math.cos(t), Math.sin(t)];
    const colour = (q: number) => (dry ? T.straw : T.rgb.map((v, m) => v + (T.tip[m] - v) * q * q));
    for (let k = 0; k < T.steps; k++) {
      const [q0, q1] = [k / T.steps, (k + 1) / T.steps];
      const e = rise - T.arch * q1 * q1;
      const d = len / T.steps;
      const [qx, qy, qz] = [
        px + ca * Math.cos(e) * d,
        py + Math.sin(e) * d,
        pz + sa * Math.cos(e) * d,
      ];
      const [w0, w1] = [T.wide * (1 - q0) ** 0.8, T.wide * (1 - q1) ** 0.8];
      // Its normal: across it and along it crossed, leant out the way the blade bows.
      const [nx, nz] = [ca * Math.sin(e), sa * Math.sin(e)];
      const [c0, c1] = [colour(q0), colour(q1)];
      const [k0, k1] = [shade * (0.6 + 0.4 * q0), shade * (0.6 + 0.4 * q1)];
      put(near, px - tx * w0, py, pz - tz * w0, nx, nz, c0, k0);
      put(near, px + tx * w0, py, pz + tz * w0, nx, nz, c0, k0);
      put(near, qx + tx * w1, qy, qz + tz * w1, nx, nz, c1, k1);
      if (k < T.steps - 1) {
        put(near, px - tx * w0, py, pz - tz * w0, nx, nz, c0, k0);
        put(near, qx + tx * w1, qy, qz + tz * w1, nx, nz, c1, k1);
        put(near, qx - tx * w1, qy, qz - tz * w1, nx, nz, c1, k1);
      }
      [px, py, pz] = [qx, qy, qz];
    }
  }
  // Far off: a fan of broad spikes round the root, each its own way out, to the blades' height.
  for (let i = 0; i < T.fan; i++) {
    const a = (Math.PI * (i + 0.6 * h(i))) / T.fan;
    const [ca, sa] = [Math.cos(a), Math.sin(a)];
    const lean = 0.25 * (h(10 + i) - 0.5);
    const tall = (T.long[0] + 0.5 * T.long[1]) * (0.75 + 0.3 * h(20 + i));
    const w = T.fanWide;
    const k = 0.85 + 0.25 * h(30 + i);
    put(far, x - ca * w, y, z - sa * w, 0, 0, T.rgb, 0.65 * k);
    put(far, x + ca * w, y, z + sa * w, 0, 0, T.rgb, 0.65 * k);
    put(
      far,
      x + ca * lean * tall - sa * 0.15 * tall,
      y + tall,
      z + sa * lean * tall + ca * 0.15 * tall,
      0,
      0,
      T.tip,
      k,
    );
  }
};
