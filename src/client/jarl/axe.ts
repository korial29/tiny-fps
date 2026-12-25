// The Jarl's great axe (data/axe.ts), 2.2 m long: a crooked haft bound with hide, a wide notched
// blade ahead, a hooked spike behind, worn and stained. In its own space: the haft up y, its head at the
// top, the edge towards -z, his right fist at 0.
import { FORGED, GILT, STRIDE, add, mix, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J } from '../rig';
import type { Quat } from '../rig';
import { grid } from '../shape/grid';
import { gridNormals } from '../shape/normal';
import { neg } from '../shape/vec';
import { tube } from '../shape/sweep';
import { ease } from '../shape/ease';
import { AXE, BLADE, HOOK, NOTCHES } from './data/axe';
import { BLOOD, BRONZE, EDGE, IRON, LEATHER, STRAP } from './data/paint';
import { spike } from './plates';
import { skullAt } from './skull';
import type { Tailor } from './skin';
import { fist } from './stand';
import { tuft } from './tuft';
import { dice } from './wrap';

/** The haft's middle line at the height `y`: not quite straight. */
const haft = (y: number): Vec3 => [0.006 * Math.sin(3.1 * y + 0.4), y, 0.009 * Math.sin(2.3 * y)];
/** The outline [y, z] along `line`'s points, `t` 0 to 1, eased between them. */
const along = (line: number[][], t: number): number[] => {
  const n = line.length - 1;
  const i = Math.min(n - 1, Math.floor(t * n));
  const u = t * n - i;
  const at = (k: number) => line[Math.min(n, Math.max(0, k))];
  const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
  return [0, 1].map(
    k =>
      b[k] +
      0.5 *
        u *
        (c[k] -
          a[k] +
          u * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k] + u * (3 * (b[k] - c[k]) + d[k] - a[k]))),
  );
};

/** A flat blade between the lines `root` and `edge` ([y, z] each), `deep` thick at its root: two faces that meet at the edge. */
const blade = (
  o: number[],
  root: number[][],
  edge: number[][],
  deep: number,
  nu: number,
  nv: number,
  notched: boolean,
) => {
  for (const s of [1, -1]) {
    const g = Array.from({ length: nu + 1 }, (_, i) =>
      Array.from({ length: nv + 1 }, (_, j): Vec3 => {
        const [u, v] = [i / nu, j / nv];
        const [a, b] = [along(root, v), along(edge, v)];
        let bite = 0;
        for (const [at, w, d] of notched ? NOTCHES : []) {
          bite += d * Math.max(0, 1 - Math.abs(v - at) / w);
        }
        const k = u * (1 - bite * ease((u - 0.7) / 0.3));
        // Full to four fifths of the way, then ground down to the edge; hollowed in its middle.
        const w =
          deep *
          (1 - 0.45 * u) *
          (1 - ease((u - 0.8) / 0.2)) *
          (1 - 0.35 * ease(u * 3) * ease((0.8 - u) * 6));
        const side = 1 - (0.9 * Math.max(0, Math.abs(v - 0.5) * 2 - 0.85)) / 0.15;
        return [s * Math.max(0.0008, w * side), a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
      }),
    );
    let n = gridNormals(g);
    if (n[nu >> 1][nv >> 1][0] * s < 0) {
      n = n.map(r => r.map(neg));
    }
    grid(
      o,
      nu,
      nv,
      (i, j) => {
        const u = i / nu;
        const stain = ease((u - 0.45) / 0.4) * ease((dice(i * 7 + j, 2) - 0.45) / 0.3) * 0.7;
        const c = u > 0.86 ? EDGE : mix(IRON, mix(BLOOD, IRON, 0.4), stain);
        return [g[i][j], n[i][j], u > 0.8 && u <= 0.86 ? mix(IRON, EDGE, 0.5) : c];
      },
      FORGED,
    );
  }
};

const axes = new Map<number, number[]>();
/** The axe at `lod`, in its own space. */
export const axe = (lod: number): number[] => {
  let o = axes.get(lod);
  if (o) {
    return o;
  }
  axes.set(lod, (o = []));
  const n = lod > 2 ? 44 : lod ? 24 : 9;
  const path = Array.from({ length: n + 1 }, (_, i) =>
    haft(AXE.butt + ((AXE.top - AXE.butt) * i) / n),
  );
  const bound = (y: number) => AXE.bound.some(([a, b]) => y > a && y < b);
  tube(
    o,
    path,
    i => [AXE.r + (bound(path[i][1]) ? 0.003 + 0.003 * (i % 2) : 0.002 * Math.sin(i * 2.1))],
    lod > 2 ? 10 : lod ? 7 : 5,
    (p, i, a) =>
      bound(p[1])
        ? mix(LEATHER, BLOOD, i % 2 ? 0.45 : 0.15)
        : mix([0.11, 0.075, 0.045], [0.2, 0.14, 0.085], 0.5 + 0.5 * Math.sin(a * 19 + p[1] * 7)),
    [1, 0, 0],
  );
  // The head: a socket of iron clasped in bronze, the blade, the hook behind, the spike on top.
  const ring = (y: number, r: number, h: number, gold: boolean) =>
    tube(
      o!,
      [-1, -0.8, 0.8, 1].map(t => add(haft(y), [0, t * h, 0])),
      i => [i % 3 ? r : r * 0.7],
      lod > 2 ? 12 : 7,
      () => (gold ? BRONZE : IRON),
      [1, 0, 0],
      false,
      gold ? GILT : FORGED,
    );
  ring(AXE.head, 0.042, 0.13, false);
  for (const y of [-0.125, 0.125]) {
    ring(AXE.head + y, 0.049, 0.018, true);
  }
  ring(AXE.butt + 0.03, 0.033, 0.03, true);
  const fine = lod > 2 ? [12, 36] : lod ? [7, 20] : [3, 8];
  blade(o, BLADE.root, BLADE.edge, BLADE.deep, fine[0], fine[1], lod > 0);
  blade(o, HOOK.root, HOOK.edge, HOOK.deep, fine[0] >> 1, Math.max(3, fine[1] >> 2), false);
  spike(o, haft(AXE.top - 0.02), [0, 1, 0], 0.17, 0.026, lod);
  spike(o, haft(AXE.butt + 0.01), [0, -1, 0], 0.09, 0.022, lod);
  if (lod) {
    // A skull tied under the head, and tufts of the pelt.
    const [x, y, z] = AXE.skull;
    o.push(...skullAt([x, y, z], 0.72, [0.1, Math.PI / 2, 0], lod));
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const d: Vec3 = [Math.sin(a), 0, Math.cos(a)];
      tuft(
        o,
        add(haft(AXE.head - 0.15), d.map(v => v * AXE.r) as Vec3),
        d,
        unit([d[0] * 0.5, -1, d[2] * 0.5]),
        0.13 + 0.05 * dice(i),
        0.02,
        0.6,
      );
    }
    tube(
      o,
      [-0.02, 0.02].map(t => add(haft(y + 0.07), [0, t, 0])),
      () => [AXE.r + 0.007],
      8,
      () => STRAP,
      [1, 0, 0],
    );
  }
  return o;
};

/** The middle it spins about in flight, from his fist (its own space). */
export const SPIN: Vec3 = [0, AXE.spin, 0];

/** A way of the axe's own space in the frame of the hand that holds it. */
const turned = ([x, u, z]: number[]): Vec3 => [x, z, -u];
/** The vertices `v` of the axe in a hand's frame, its point at the height `y` at `at`: the head beyond the thumb, the edge the way the knuckles go. */
const inHand = (v: number[], at: Vec3, y = 0): number[] => {
  const o: number[] = [];
  for (let i = 0; i < v.length; i += STRIDE) {
    const p = turned([v[i], v[i + 1] - y, v[i + 2]]);
    o.push(p[0] + at[0], p[1] + at[1], p[2] + at[2]);
    o.push(...turned([v[i + 3], v[i + 4], v[i + 5]]), v[i + 6], v[i + 7], v[i + 8], v[i + 9]);
  }
  return o;
};
/** The axe in his right fist. */
export const heldAxe = (t: Tailor, lod: number) => t.own(inHand(axe(lod), fist(0)), J.HAND_R);

/** Where the axe in his right fist has its middle (SPIN), and how it is turned, in the hand's frame: its flight leaves from there and comes back to it (flight.ts). */
export const HELD_MID: Vec3 = add(fist(0), turned(SPIN));
export const HELD_TURN: Quat = [-Math.SQRT1_2, 0, 0, Math.SQRT1_2];

/** A half of the axe broken at `cut`, round the fist it is left in, the haft's height `y` there: the butt's or the head's. */
export const halfAxe = (lod: number, cut: number, head: boolean, y: number): number[] => {
  const v = axe(lod);
  const o: number[] = [];
  for (let i = 0; i < v.length; i += 3 * STRIDE) {
    // Splintered: each strip of the haft breaks off where it does.
    const mid = (v[i + 1] + v[i + 1 + STRIDE] + v[i + 1 + 2 * STRIDE]) / 3;
    if (mid > cut === head) {
      for (let k = 0; k < 3 * STRIDE; k++) {
        o.push(v[i + k]);
      }
    }
  }
  return inHand(o, [0, 0, 0], y);
};
