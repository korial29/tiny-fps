// The viaduct's teal walls as plate girders, drawn only: a dark band at the foot and under the top,
// rows of rivets along the bands' edges, a flat stiffener every couple of metres, and a steel cap
// over the top. Runners run along these walls: nothing stands more than a few centimetres off them,
// and the hand-height stripe of the runner's vision (vision.ts) is left clear.
import { TEAM_TINT } from '../../shared/map';
import { TEX } from '../../shared/types';
import type { Brush } from '../../shared/world';
import type { Vec3 } from '../mesh';
import type { Tiers } from '../render/detail/tiers';
import { close } from '../render/detail/tiers';
import type { Out } from './parts';
import { cube } from './parts';

/** A plate wall: paint tinted but not in a team's colour (a banner), at most 1.5 m thick, 5 m high and 8 m long or more, standing off the floor. */
export const isPlateWall = (b: Brush, floor: number) => {
  const [w, h, d] = [0, 1, 2].map(a => b.max[a] - b.min[a]);
  return (
    b.side == TEX.PAINT &&
    !!b.tint &&
    !TEAM_TINT.includes(b.tint) &&
    !b.ghost &&
    b.min[1] > floor &&
    h >= 5 &&
    Math.min(w, d) <= 1.5 &&
    Math.max(w, d) >= 8
  );
};

/** The runner's stripe on a free-standing wall, over its foot (vision.ts HAND), and a margin round it. */
const STRIPE: [number, number] = [1.05, 1.6];
/** The stiffeners' pitch and how far they and the bands stand off the plate. */
const PITCH = 2;
const PROUD = 0.025;
/** The rivets' pitch, size and height. */
const RIVET: [pitch: number, size: number, high: number] = [0.25, 0.05, 0.022];

/** A rivet: a small four-sided dome (a pyramid) on the face at p, its normal n along axis a. */
const rivet = (out: Out, p: Vec3, a: number, dir: number, tex: number, w: number) => {
  const [size, high] = [RIVET[1] / 2, RIVET[2]];
  const o = a == 0 ? 2 : 0;
  const tip = p.slice() as Vec3;
  tip[a] += dir * high;
  const corner = (i: number, j: number): Vec3 => {
    const v = p.slice() as Vec3;
    v[o] += i * size;
    v[1] += j * size;
    return v;
  };
  const ring = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)];
  for (let k = 0; k < 4; k++) {
    const [u, v] = [ring[k], ring[(k + 1) % 4]];
    const mid = [(u[0] + v[0]) / 2 - p[0], (u[1] + v[1]) / 2 - p[1], (u[2] + v[2]) / 2 - p[2]];
    const n = mid.map((x, i) => (i == a ? dir * size : x));
    const l = Math.hypot(...n);
    for (const q of [u, v, tip]) {
      out.push(...q, ...n.map(x => x / l), q[o], q[1], tex, w);
    }
  }
};

/**
 * The girders' dress of the plate walls among `brushes`. `w` gives the vertex light of a tinted
 * paint at a light: 2 * its palette index + the light (level()). The rivets are near detail
 * (lod.ts), into `t`; its base is returned.
 */
export const girders = (
  brushes: Brush[],
  floor: number,
  w: (b: Brush, light: number) => number,
  t: Tiers = close(),
) => {
  const out = t.base;
  for (const b of brushes) {
    if (!isPlateWall(b, floor)) {
      continue;
    }
    const a = b.max[0] - b.min[0] <= b.max[2] - b.min[2] ? 0 : 2;
    const o = a == 0 ? 2 : 0;
    const [foot, top] = [b.min[1], b.max[1]];
    const bands: [number, number][] = [
      [foot, foot + 0.9],
      [top - 1.1, top - 0.25],
    ];
    for (const hi of [0, 1]) {
      const at = (hi ? b.max : b.min)[a];
      const dir = hi ? 1 : -1;
      const box = (s0: number, s1: number, y0: number, y1: number, proud: number): [Vec3, Vec3] => {
        const [min, max]: [Vec3, Vec3] = [
          [0, y0, 0],
          [0, y1, 0],
        ];
        [min[a], max[a]] = hi ? [at, at + proud] : [at - proud, at];
        [min[o], max[o]] = [s0, s1];
        return [min, max];
      };
      const [s0, s1] = [b.min[o] + 0.12, b.max[o] - 0.12];
      for (const [y0, y1] of bands) {
        cube(out, ...box(s0, s1, y0, y1, PROUD), w(b, 0.55), TEX.PAINT);
        for (const y of [y0 + 0.12, y1 - 0.12]) {
          for (let s = s0 + 0.15; s < s1 - 0.1; s += RIVET[0]) {
            const p: Vec3 = [0, y, 0];
            p[a] = at + dir * PROUD;
            p[o] = s;
            rivet(t.near, p, a, dir, TEX.STEEL, 0.9);
          }
        }
      }
      // Stiffeners from band to band, clear of the stripe at hand height.
      const n = Math.floor((s1 - s0) / PITCH);
      for (let k = 1; k < n; k++) {
        const s = s0 + ((s1 - s0) * k) / n;
        for (const [y0, y1] of [
          [foot + 0.9, foot + STRIPE[0]],
          [foot + STRIPE[1], top - 1.1],
        ]) {
          if (y1 - y0 > 0.1) {
            cube(out, ...box(s - 0.06, s + 0.06, y0, y1, PROUD), w(b, 0.75), TEX.PAINT);
          }
        }
      }
    }
    // The cap: a steel plate over the top, its lips down both faces.
    const [min, max]: [Vec3, Vec3] = [
      [b.min[0], top - 0.2, b.min[2]],
      [b.max[0], top + 0.02, b.max[2]],
    ];
    [min[a], max[a]] = [b.min[a] - 0.03, b.max[a] + 0.03];
    cube(out, min, max, 0.7, TEX.STEEL);
  }
  return out;
};
