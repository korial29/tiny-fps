// The factions' emblems in relief, for the pick (the user, 2026-12-21): the crests' own signs
// (client/conquest/data.ts FACTION_CRESTS) worked as metal, ice and bone. Each is a stack of
// parts; a part's height grows inward from its edge, so a bevel's ridge follows its middle.
import { ROLE } from '../../../src/shared/kit';
import { fbm, rgbOf, smooth } from './noise';

type P = readonly [number, number];
/** The distance to a part's edge at a point, negative inside; the emblem spans -1 to 1. */
type Shape = (x: number, y: number) => number;

interface Part {
  shape: Shape;
  /** The colours from shade to light. */
  ramp: readonly [string, string, string];
  /** How far in the bevel rises, and how steep. */
  bevel: number;
  steep: number;
  /** Polished: the highlight's strength; worn: the grain's. */
  gloss: number;
  grain: number;
  /** Lit from within: no shading. */
  glow?: boolean;
}

const poly =
  (pts: readonly P[]): Shape =>
  (x, y) => {
    let d = Infinity;
    let s = 1;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const ex = pts[j][0] - pts[i][0];
      const ey = pts[j][1] - pts[i][1];
      const wx = x - pts[i][0];
      const wy = y - pts[i][1];
      const k = Math.max(0, Math.min(1, (wx * ex + wy * ey) / (ex * ex + ey * ey)));
      d = Math.min(d, Math.hypot(wx - ex * k, wy - ey * k));
      const a = y >= pts[i][1];
      const b = y < pts[j][1];
      const c = ex * wy > ey * wx;
      if ((a && b && c) || (!a && !b && !c)) {
        s = -s;
      }
    }
    return s * d;
  };
const ring =
  (r: number, half: number): Shape =>
  (x, y) =>
    Math.abs(Math.hypot(x, y) - r) - half;
const disc =
  (r: number): Shape =>
  (x, y) =>
    Math.hypot(x, y) - r;
const mirror =
  (s: Shape): Shape =>
  (x, y) =>
    s(Math.abs(x), y);
const any =
  (...s: Shape[]): Shape =>
  (x, y) =>
    Math.min(...s.map(f => f(x, y)));
const without =
  (a: Shape, b: Shape): Shape =>
  (x, y) =>
    Math.max(a(x, y), -b(x, y));
/** Folds the plane into one of n equal sectors, its axis pointing up. */
const fold =
  (n: number, s: Shape): Shape =>
  (x, y) => {
    const step = (2 * Math.PI) / n;
    const a = Math.atan2(x, -y);
    const near = Math.abs(a - Math.round(a / step) * step);
    const r = Math.hypot(x, y);
    return s(r * Math.sin(near), -r * Math.cos(near));
  };
/** A tapering, bending tube through these points, as [x, y, radius]. */
const tube = (pts: readonly (readonly [number, number, number])[]): Shape => {
  const dots: [number, number, number][] = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    for (let k = 0; k < 8; k++) {
      const m = (q: number) => pts[i][q] + ((pts[i + 1][q] - pts[i][q]) * k) / 8;
      dots.push([m(0), m(1), m(2)]);
    }
  }
  return (x, y) => Math.min(...dots.map(([a, b, r]) => Math.hypot(x - a, y - b) - r));
};

const star = (r: number, inner: number, turn = 0): readonly P[] =>
  Array.from({ length: 10 }, (_, i): P => {
    const a = (i * Math.PI) / 5 + turn;
    const q = i % 2 ? inner : r;
    return [Math.sin(a) * q, -Math.cos(a) * q];
  });

const STEEL = ['#1b2338', '#8d9cc0', '#f4f8ff'] as const;
const COBALT = ['#060c33', '#2a49d8', '#a9bcff'] as const;
const ICE = ['#07445c', '#4fd6f0', '#f2feff'] as const;
const DEEP_ICE = ['#04202f', '#127393', '#8feaff'] as const;
const IRON = ['#0f0a10', '#4d3f4c', '#cdb9c0'] as const;
const BONE = ['#3a2115', '#b8966b', '#fff0cf'] as const;
const BLOOD = ['#2a020e', '#b3143f', '#ff8fab'] as const;

const metal = { bevel: 0.07, steep: 1.1, gloss: 0.8, grain: 0.1 };

/** Each emblem's parts, from the back to the front. */
const PARTS: Readonly<Record<number, readonly Part[]>> = {
  // The Terran star over its fleet's ring, two wings of plates behind.
  [ROLE.MARINE]: [
    {
      ...metal,
      shape: mirror(
        any(
          poly([
            [0.3, -0.42],
            [0.99, -0.56],
            [0.88, -0.32],
            [0.3, -0.14],
          ]),
          poly([
            [0.3, -0.1],
            [0.92, -0.24],
            [0.8, 0.0],
            [0.3, 0.14],
          ]),
          poly([
            [0.3, 0.18],
            [0.82, 0.08],
            [0.68, 0.32],
            [0.3, 0.42],
          ]),
        ),
      ),
      ramp: STEEL,
    },
    { ...metal, shape: disc(0.64), ramp: COBALT, bevel: 0.5, steep: 0.35 },
    { ...metal, shape: ring(0.66, 0.065), ramp: STEEL },
    { ...metal, shape: poly(star(0.93, 0.36)), ramp: STEEL, bevel: 0.4, steep: 0.95, gloss: 0.95 },
    { ...metal, shape: poly(star(0.36, 0.14)), ramp: COBALT, bevel: 0.2, steep: 1.1 },
  ],
  // The Hyōkō crystal: six arms with their barbs, round a hexagon.
  [ROLE.NINJA]: [
    { ...metal, shape: ring(0.62, 0.035), ramp: DEEP_ICE },
    {
      ...metal,
      shape: fold(
        6,
        any(
          poly([
            [-0.2, -0.36],
            [0.1, -0.3],
            [0.36, -0.62],
            [0.28, -0.68],
            [0, -0.46],
          ]),
          poly([
            [-0.1, -0.64],
            [0.04, -0.58],
            [0.23, -0.84],
            [0.16, -0.88],
            [0, -0.72],
          ]),
        ),
      ),
      ramp: DEEP_ICE,
      bevel: 0.06,
      grain: 0.05,
    },
    {
      ...metal,
      shape: fold(
        6,
        poly([
          [0, -0.99],
          [0.105, -0.56],
          [0.075, 0],
          [-0.075, 0],
          [-0.105, -0.56],
        ]),
      ),
      ramp: ICE,
      bevel: 0.2,
      steep: 1.3,
      gloss: 1,
      grain: 0.04,
    },
    {
      ...metal,
      shape: fold(
        6,
        poly([
          [-0.2, -0.29],
          [0.2, -0.29],
          [0.2, 0.1],
          [-0.2, 0.1],
        ]),
      ),
      ramp: ICE,
      bevel: 0.12,
      gloss: 1,
      grain: 0.04,
    },
    {
      ...metal,
      shape: fold(
        6,
        poly([
          [-0.1, -0.13],
          [0.1, -0.13],
          [0.1, 0.1],
          [-0.1, 0.1],
        ]),
      ),
      ramp: DEEP_ICE,
      bevel: 0.05,
      steep: -0.9,
    },
  ],
  // The Krigare helm: bone horns raised, iron plates, the eyes lit, over two crossed blades.
  [ROLE.HUNTER]: [
    {
      ...metal,
      shape: mirror(
        poly([
          [-0.1, 0.02],
          [0.02, -0.1],
          [0.84, 0.78],
          [0.9, 0.97],
          [0.7, 0.9],
        ]),
      ),
      ramp: IRON,
      bevel: 0.1,
    },
    {
      ...metal,
      shape: mirror(
        tube([
          [0.36, -0.26, 0.17],
          [0.62, -0.3, 0.15],
          [0.8, -0.46, 0.115],
          [0.86, -0.68, 0.075],
          [0.8, -0.95, 0.008],
        ]),
      ),
      ramp: BONE,
      bevel: 0.16,
      steep: 1.2,
      gloss: 0.35,
      grain: 0.3,
    },
    {
      ...metal,
      shape: without(
        mirror(
          poly([
            [-0.1, -0.66],
            [0.16, -0.63],
            [0.37, -0.47],
            [0.47, -0.22],
            [0.49, 0.1],
            [0.42, 0.52],
            [0.22, 0.8],
            [0.13, 0.42],
            [-0.1, 0.36],
          ]),
        ),
        mirror(
          poly([
            [0.1, 0.14],
            [0.4, -0.02],
            [0.37, 0.12],
            [0.14, 0.22],
          ]),
        ),
      ),
      ramp: IRON,
      bevel: 0.3,
      steep: 0.85,
      grain: 0.22,
    },
    {
      ...metal,
      shape: mirror(
        poly([
          [-0.1, -0.12],
          [0.1, -0.1],
          [0.5, -0.26],
          [0.52, -0.12],
          [0.12, 0.08],
          [0.07, 0.5],
          [-0.1, 0.62],
        ]),
      ),
      ramp: BLOOD,
      bevel: 0.06,
      grain: 0.16,
    },
    {
      ...metal,
      shape: mirror(
        poly([
          [-0.1, -0.76],
          [0.0, -0.76],
          [0.07, -0.6],
          [0.06, -0.12],
          [-0.1, -0.12],
        ]),
      ),
      ramp: BONE,
      bevel: 0.07,
      gloss: 0.4,
      grain: 0.25,
    },
    {
      ...metal,
      shape: mirror(
        poly([
          [0.16, 0.13],
          [0.37, 0.02],
          [0.35, 0.1],
          [0.17, 0.18],
        ]),
      ),
      ramp: ['#ff2f4e', '#ff5a4a', '#ffd9a0'],
      glow: true,
    },
  ],
};

/** The emblem's side in pixels; it is drawn smaller, smoothed, so it can turn and grow. */
const SIZE = 288;

const drawn = new Map<number, HTMLCanvasElement>();

/** The faction's emblem, drawn once a page. */
export const emblemOf = (role: number): HTMLCanvasElement => {
  const had = drawn.get(role);
  if (had) {
    return had;
  }
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  drawn.set(role, canvas);
  const g = canvas.getContext('2d');
  if (!g) {
    return canvas;
  }
  const img = g.createImageData(SIZE, SIZE);
  const out = img.data;
  const px = 2 / SIZE;
  const span = 1.03;
  const at = (i: number) => ((i + 0.5) * px - 1) * span;
  for (const p of PARTS[role]) {
    const ramp = p.ramp.map(rgbOf);
    const edge = new Float32Array(SIZE * SIZE);
    for (let j = 0; j < SIZE; j++) {
      for (let i = 0; i < SIZE; i++) {
        edge[j * SIZE + i] = p.shape(at(i), at(j));
      }
    }
    // A soft top to the bevel: no hard step where it ends.
    const height = (d: number) => {
      const k = Math.min(1, Math.max(0, -d / p.bevel));
      return p.steep * p.bevel * (k - (k * k) / 3) * 1.5;
    };
    for (let j = 1; j < SIZE - 1; j++) {
      for (let i = 1; i < SIZE - 1; i++) {
        const o = j * SIZE + i;
        const cover = Math.max(0, Math.min(1, 0.5 - edge[o] / px));
        // A dark line and its shadow round each part, on what lies behind it.
        const shadow = p.glow ? 0 : 0.75 * (1 - smooth(0, 0.05, edge[o]));
        if (out[o * 4 + 3] && cover < 1 && shadow > 0) {
          for (let q = 0; q < 3; q++) {
            out[o * 4 + q] *= 1 - shadow;
          }
        }
        if (!cover) {
          continue;
        }
        const nx = (height(edge[o - 1]) - height(edge[o + 1])) / (2 * px);
        const ny = (height(edge[o - SIZE]) - height(edge[o + SIZE])) / (2 * px);
        const long = Math.hypot(nx, ny, 1);
        const wear = (fbm(i / 9, j / 9, 3, role * 31, 3) - 0.5) * 2 * p.grain;
        const scratch = (fbm(i / 2.2 + j / 9, j / 26, 9, role * 17, 2) - 0.5) * p.grain;
        const lit = (-nx * 0.55 - ny * 0.62 + 0.56) / long;
        let tone = 0.12 + 0.72 * Math.max(0, lit) + wear + scratch;
        // The sky's reflection low on the slopes turned away.
        tone += 0.14 * Math.max(0, (nx * 0.5 + ny * 0.7) / long);
        const spark = p.gloss * Math.max(0, lit) ** 14 * 0.7;
        if (p.glow) {
          tone = Math.min(1, -edge[o] / 0.03);
        }
        tone = Math.max(0, Math.min(1, tone));
        const [a, b] = tone < 0.5 ? [ramp[0], ramp[1]] : [ramp[1], ramp[2]];
        const k = tone < 0.5 ? tone * 2 : tone * 2 - 1;
        const under = out[o * 4 + 3] / 255;
        const alpha = cover + under * (1 - cover);
        for (let q = 0; q < 3; q++) {
          const v = a[q] + (b[q] - a[q]) * k + spark * 255;
          out[o * 4 + q] =
            (Math.min(255, v) * cover + out[o * 4 + q] * under * (1 - cover)) / alpha;
        }
        out[o * 4 + 3] = alpha * 255;
      }
    }
  }
  g.putImageData(img, 0, 0);
  return canvas;
};
