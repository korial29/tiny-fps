// The bunker's hatch (the user, 2026-11-29): a concrete collar round the opening in the clearing,
// and its two steel leaves thrown open on their hinges along the long sides, past upright, west
// and east in the world, the stair going down between them (the user, 2026-11-30). Modelled in
// the plan's frame (shared/beach/bunker.ts), where the stair runs along x: the leaves stand on
// the sides z - W and z + W. The leaves' paint is worn: olive, chipped to the steel, rusted in patches and in streaks
// run down from the top; ribs and a hand wheel; the numbers stencilled small and faded on one
// leaf. Rounded everywhere (bunker/round.ts). Drawn only: the stair's brushes are the way down.
import { BUNKER, ZED } from '../../shared/beach';
import { noise } from '../../shared/maths/noise';
import type { Vec3 } from '../mesh';
import type { Out } from '../station/kit';
import { vert } from '../station/kit';
import { COLLAR } from './clear';
import { GLYPH } from './font';
import { rbox, rounded } from './round';

const MID = ZED / 2;

const CONCRETE = [0.3, 0.3, 0.28];
const OLIVE = [0.26, 0.29, 0.19];
const RIB = [0.3, 0.33, 0.23];
const RUST = [0.26, 0.13, 0.06];
const STEEL = [0.27, 0.27, 0.26];
const IRON = [0.14, 0.14, 0.15];
const STENCIL = [0.44, 0.43, 0.37];

/** The numbers, small and faded on the east leaf. */
const NUMBERS = '4 8 15 16 23 42';
/** How far past upright the leaves fell open, radians. */
const OPEN = 0.35;
/** The worn paint's grid on each face, metres. */
const CELL = 0.1;

const sm = (t: number) => {
  const u = Math.min(Math.max(t, 0), 1);
  return u * u * (3 - 2 * u);
};
const mix = (a: number[], b: number[], t: number) => a.map((v, k) => v + (b[k] - v) * t);

/**
 * The paint at (u, v) on a leaf, u across it and v up it from the hinge (metres), `k` the leaf and
 * face: olive with its shades, chips worn to the steel along the edges and here and there, rust in
 * patches and in streaks run down from the free edge.
 */
const worn = (u: number, v: number, top: number, k: number) => {
  const shade = 0.85 + 0.3 * noise(u * 1.7, v * 1.7, 30 + k);
  let c = OLIVE.map(x => x * shade);
  const edge = Math.min(v, top - v, u < 0 ? u + 99 : 99);
  const chip = noise(u * 9, v * 9, 40 + k) + 0.35 * (1 - sm(edge / 0.25));
  c = mix(c, STEEL, sm((chip - 0.84) / 0.05));
  const patch = noise(u * 1.1, v * 1.1, 50 + k) * 0.7 + noise(u * 5, v * 5, 60 + k) * 0.3;
  const streak = noise(u * 7, v * 0.35, 70 + k) * sm((v - top * 0.35) / (top * 0.6));
  c = mix(c, RUST, Math.max(0.8 * sm((patch - 0.66) / 0.12), 0.7 * sm((streak - 0.6) / 0.15)));
  return c;
};

export const hatch = (o: Out) => {
  const { HATCH, W, ROOF } = BUNKER;
  const [x0, x1] = HATCH;
  const [y0, y1] = [ROOF - 0.02, ROOF + 0.14];
  const c = COLLAR;
  // The collar: a frame of concrete round the opening, rounded.
  rounded(o, [x0 - c, y0, MID - W - c], [x1 + c, y1, MID - W], CONCRETE);
  rounded(o, [x0 - c, y0, MID + W], [x1 + c, y1, MID + W + c], CONCRETE);
  rounded(o, [x0 - c, y0, MID - W], [x0, y1, MID + W], CONCRETE);
  rounded(o, [x1, y0, MID - W], [x1 + c, y1, MID + W], CONCRETE);
  // The leaves, each hinged on the collar's inner edge at its end and fallen open past upright.
  const across = (x1 - x0) / 2 + 0.05;
  const half = W / 2 + 0.03;
  // Along the hinge: -x, so that (Zx, up, n) keeps its hand.
  const Zx: Vec3 = [-1, 0, 0];
  for (const s of [-1, 1]) {
    const hinge: Vec3 = [(x0 + x1) / 2, y1 + 0.03, MID + s * W];
    // Up the leaf from its hinge, and its outer face's normal (its top when it was shut).
    const up: Vec3 = [0, Math.cos(OPEN), s * Math.sin(OPEN)];
    const n: Vec3 = [0, -Math.sin(OPEN), s * Math.cos(OPEN)];
    const at = (k: number, l: number, z = 0): Vec3 => [
      hinge[0] - z,
      hinge[1] + up[1] * k + n[1] * l,
      hinge[2] + up[2] * k + n[2] * l,
    ];
    const axes: [Vec3, Vec3, Vec3] = [Zx, up, n];
    rbox(o, at(half, 0.04), axes, [across, half, 0.04], OLIVE, -1, 0.03);
    // Its worn paint on both faces, a hair off them: a grid of cells, each corner its own colour.
    const top = 2 * half;
    for (const [l, nn, k] of [
      [0.0815, n, 0],
      [-0.0015, [-n[0], -n[1], -n[2]] as Vec3, 1],
    ] as [number, Vec3, number][]) {
      const [nu, nv] = [Math.ceil((2 * across - 0.06) / CELL), Math.ceil((top - 0.06) / CELL)];
      const p = (i: number, j: number): [Vec3, number[]] => {
        const u = -across + 0.03 + ((2 * across - 0.06) * i) / nu;
        const v = 0.03 + ((top - 0.06) * j) / nv;
        return [at(v, l, u), worn(u + s * 13, v, top, k + (s > 0 ? 2 : 0))];
      };
      for (let i = 0; i < nu; i++) {
        for (let j = 0; j < nv; j++) {
          const q = [p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)];
          // Wound to face along nn.
          const order = (k === 0) === s > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
          for (const m of order) {
            vert(o, q[m][0], nn, q[m][1], -1);
          }
        }
      }
    }
    // Ribs across the outer face, worn too, and the rust along the leaf's free edge.
    for (const k of [0.35, 0.95, 1.55]) {
      rbox(o, at(k, 0.1), axes, [across - 0.08, 0.04, 0.022], RIB, -1, 0.018);
    }
    rbox(o, at(top - 0.03, 0.04), axes, [across, 0.035, 0.045], RUST, -1, 0.025);
    // The hinges: five knuckles along the edge, round.
    for (const dz of [-1, -0.5, 0, 0.5, 1].map(k => k * (across - 0.3))) {
      rbox(o, at(0, 0, dz), [Zx, up, n], [0.14, 0.06, 0.06], IRON, -1, 0.05);
    }
    if (s < 0) {
      // A hand wheel on the inner face of one leaf: a hub and four spokes, a rim of bars.
      rbox(o, at(half, -0.06), axes, [0.05, 0.05, 0.05], IRON, -1, 0.04);
      const R = 0.24;
      for (let a = 0; a < 12; a++) {
        const [t0, t1] = [(a / 12) * Math.PI * 2, ((a + 1) / 12) * Math.PI * 2];
        const mid = (t0 + t1) / 2;
        const L = R * Math.sin(Math.PI / 12);
        const seg: [Vec3, Vec3, Vec3] = [
          [0, 0, 1].map((_, q) => -Math.sin(mid) * Zx[q] + Math.cos(mid) * up[q]) as Vec3,
          [0, 0, 1].map((_, q) => Math.cos(mid) * Zx[q] + Math.sin(mid) * up[q]) as Vec3,
          n,
        ];
        const ctr = at(half + R * Math.sin(mid), -0.08, R * Math.cos(mid));
        rbox(o, ctr, seg, [L + 0.01, 0.018, 0.018], IRON, -1, 0.015);
      }
      for (const a of [0, Math.PI / 2]) {
        const seg: [Vec3, Vec3, Vec3] = [
          [0, 0, 1].map((_, q) => Math.cos(a) * Zx[q] + Math.sin(a) * up[q]) as Vec3,
          [0, 0, 1].map((_, q) => -Math.sin(a) * Zx[q] + Math.cos(a) * up[q]) as Vec3,
          n,
        ];
        rbox(o, at(half, -0.08), seg, [R, 0.015, 0.015], IRON, -1, 0.012);
      }
    } else {
      // The numbers, a stencil's small faded dots low on the outer face, by the hinge.
      const dot = 0.022;
      const wide = (6 * NUMBERS.length - 1) * dot;
      [...NUMBERS].forEach((ch, k) => {
        for (const [i, j] of GLYPH[ch] ?? []) {
          const z = -(-wide / 2 + (6 * k + i + 0.5) * dot);
          const v = 0.62 - (j + 0.5) * dot;
          const p = at(v, 0.0835, z);
          for (const m of [
            [-1, -1],
            [1, -1],
            [1, 1],
            [-1, -1],
            [1, 1],
            [-1, 1],
          ]) {
            const d = dot * 0.42;
            vert(
              o,
              [p[0] - m[0] * d, p[1] + m[1] * d * up[1], p[2] + m[1] * d * up[2]],
              n,
              STENCIL,
              -1,
            );
          }
        }
      });
    }
  }
};
