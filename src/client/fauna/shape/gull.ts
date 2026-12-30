// A herring gull, 0.6 m long and 1.35 m from tip to tip: in flight (the first pose) and standing with its wings
// folded over its back (the second). It faces -z, its middle at the origin.
import type { Vec3 } from '../../mesh';
import { FLOATS, PART, fan, limb, tube } from './tube';
import type { Pt } from './tube';

/** Under 0.8, or the classic picture's bloom made it glow. */
const WHITE: Vec3 = [0.76, 0.77, 0.76];
const GREY: Vec3 = [0.5, 0.55, 0.62];
const DARK: Vec3 = [0.06, 0.06, 0.07];
/** Over white: a thin wing lets the sky through, and its underside is always in its own shade. */
const UNDER: Vec3 = [1.2, 1.22, 1.25];
const BELLY: Vec3 = [1, 1, 1];
const BEAK: Vec3 = [0.78, 0.53, 0.09];
/** The inner wing's hind edge, over the back when folded. */
const HEM: Vec3 = [0.62, 0.65, 0.69];
const PINK: Vec3 = [0.82, 0.55, 0.45];

/** The trunk's rings from the tail to the beak's root: z, y, half its width, half its height; standing, the same; the head's share. */
const TRUNK = [
  [0.215, 0.012, 0.01, 0.006, 0.225, -0.026, 0.01, 0.006, 0],
  [0.15, 0.004, 0.036, 0.027, 0.155, -0.018, 0.036, 0.028, 0],
  [0.06, -0.002, 0.058, 0.054, 0.065, -0.006, 0.058, 0.058, 0],
  [-0.03, -0.006, 0.069, 0.066, -0.03, 0.006, 0.07, 0.07, 0],
  [-0.115, -0.001, 0.061, 0.058, -0.1, 0.034, 0.062, 0.06, 0],
  [-0.18, 0.01, 0.044, 0.042, -0.138, 0.085, 0.044, 0.042, 0.25],
  [-0.225, 0.021, 0.037, 0.037, -0.152, 0.13, 0.037, 0.037, 0.8],
  [-0.265, 0.028, 0.039, 0.037, -0.17, 0.165, 0.039, 0.038, 1],
  [-0.3, 0.026, 0.03, 0.027, -0.206, 0.17, 0.03, 0.028, 1],
  [-0.32, 0.02, 0.013, 0.013, -0.228, 0.163, 0.013, 0.013, 1],
] as const;
const SIDES = 8;

/** The wing's cuts from the shoulder out: metres along it, the leading edge's z, the chord; folded: its z, how far down the flank the leading edge is, 0 to 1. */
const WING = [
  [0, -0.1, 0.175, -0.1, 0.75],
  [0.11, -0.12, 0.17, -0.075, 0.95],
  [0.23, -0.142, 0.15, -0.02, 1],
  [0.31, -0.146, 0.135, 0.05, 0.95],
  [0.4, -0.13, 0.115, 0.115, 0.85],
  [0.49, -0.095, 0.092, 0.18, 0.7],
  [0.57, -0.05, 0.062, 0.25, 0.55],
  [0.635, 0.002, 0.02, 0.315, 0.45],
] as const;
/** The shoulder, off the middle. */
export const SHOULDER: Vec3 = [0.045, 0.028, 0];
/** Metres from the shoulder to the wrist, where the hand bends. */
export const WRIST = 0.31;

/** The trunk's half width, half height and middle standing, at the depth z. */
const flank = (z: number): [number, number, number] => {
  for (let i = 1; i < 6; i++) {
    const [p, q] = [TRUNK[i - 1], TRUNK[i]];
    if (z >= q[4]) {
      const t = Math.min(Math.max((p[4] - z) / (p[4] - q[4]), 0), 1);
      return [p[6] + (q[6] - p[6]) * t, p[7] + (q[7] - p[7]) * t, p[5] + (q[5] - p[5]) * t];
    }
  }
  return [0.062, 0.06, 0.034];
};

/** tube()'s six corners of a face: this point of the ring, or the next. */
const CORNER = [0, 0, 1, 0, 1, 1];

const wing = (o: number[], s: number) => {
  const from = o.length;
  tube(
    o,
    PART.WING,
    WING.map(([u, lead, chord, z, low], i) => {
      const thick = 0.011 * (1 - i / (WING.length + 1));
      const [rx, ry, mid] = flank(z);
      // Behind the trunk the folded tips lie over the tail, one along the other.
      const past = Math.max(0, z - 0.16) / 0.16;
      /** At the share f of the chord from the leading edge, `up` over it: in flight, and folded against the flank. */
      const pt = (f: number, up: number, c: Vec3): Pt => {
        const camber = 0.018 * Math.sin(Math.PI * Math.min(f * 1.25, 1)) * (chord / 0.17);
        const a = 0.03 + (low * 1.55 - 0.03) * (1 - f);
        const out = 0.008 + (up > 0 ? 0.006 : -0.004);
        return {
          a: [s * (SHOULDER[0] + u), SHOULDER[1] + camber + up * thick, lead + chord * f],
          b: [
            s * ((Math.max(rx, 0.02) + out) * Math.sin(a) + 0.004),
            mid + 0.012 * past + (Math.max(ry, 0.02) + out) * Math.cos(a),
            z + 0.03 * f - 0.015,
          ],
          u,
          c,
        };
      };
      const tip = i >= WING.length - 2;
      const top = tip ? DARK : i === WING.length - 3 ? ([0.3, 0.33, 0.38] as Vec3) : GREY;
      const below = tip ? ([0.16, 0.16, 0.18] as Vec3) : UNDER;
      return [
        pt(0, 0.1, tip ? DARK : WHITE),
        pt(0.3, 1, top),
        pt(0.72, 0.7, top),
        pt(1, 0.05, tip ? DARK : i < 4 ? HEM : WHITE),
        pt(0.6, -0.4, below),
        pt(0.2, -0.5, below),
      ];
    }),
  );
  // Spread, its two edges are lit as its top, and folded, both sides as the back they lie on: a thin wing's own
  // edges, turned from the sun, drew a dark line along it.
  for (let i = from; i < o.length; i += FLOATS) {
    // Which of its cut's six points it is (tube()'s order): the first four are the top and the edges.
    const v = (i - from) / FLOATS;
    const j = (Math.floor(v / 6) + CORNER[v % 6]) % 6;
    const n = j < 4 ? 1 : -1;
    const [nx, ny, nz] = [0.3 * o[i + 4], 0.3 * o[i + 5] + n, 0.3 * o[i + 6]];
    const k = Math.hypot(nx, ny, nz);
    [o[i + 4], o[i + 5], o[i + 6]] = [nx / k, ny / k, nz / k];
    const [, ry, mid] = flank(o[i + 10]);
    const [x, y] = [o[i + 8], (o[i + 9] - mid) / (1 + ry)];
    const l = Math.hypot(x, y) || 1;
    [o[i + 11], o[i + 12], o[i + 13]] = [x / l, y / l, 0];
  }
};

export const gull = (): number[] => {
  const o: number[] = [];
  const ring = (z: number, y: number, rx: number, ry: number, j: number, lean: number): Vec3 => {
    const t = (2 * Math.PI * (j + 0.5)) / SIDES;
    return [rx * Math.sin(t), y + ry * Math.cos(t), z + lean * ry * Math.cos(t)];
  };
  tube(
    o,
    PART.TRUNK,
    TRUNK.map(([z, y, rx, ry, z2, y2, rx2, ry2, u], i) =>
      Array.from({ length: SIDES }, (_, j) => ({
        a: ring(z, y, rx, ry, j, 0),
        // The raised neck's rings lie level: across the way it goes.
        b: ring(z2, y2, rx2, ry2, j, i > 3 && i < 8 ? [0.45, 0.95, 0.75, 0.2][i - 4] : 0),
        u,
        c: i > 1 && i < 5 && (j === 0 || j === SIDES - 1) ? GREY : j > 2 && j < 5 ? BELLY : WHITE,
      })),
    ),
  );
  // The beak, deeper than wide, hooked down at its tip.
  tube(
    o,
    PART.TRUNK,
    (
      [
        [-0.316, 0.021, 0.0125, 0.0125, -0.224, 0.164],
        [-0.347, 0.018, 0.0085, 0.011, -0.255, 0.16],
        [-0.366, 0.012, 0.004, 0.0065, -0.274, 0.153],
        [-0.372, 0.004, 0.001, 0.001, -0.28, 0.144],
      ] as const
    ).map(([z, y, rx, ry, z2, y2]) =>
      [0, 1, 2, 3].map(j => {
        const t = (Math.PI * j) / 2;
        const [x, h] = [rx * Math.sin(t), ry * Math.cos(t)];
        return { a: [x, y + h, z], b: [x, y2 + h, z2], u: 1, c: BEAK } as Pt;
      }),
    ),
  );
  for (const s of [1, -1]) {
    // An eye.
    fan(
      o,
      PART.TRUNK,
      [
        [0, 0.007],
        [0.007, 0],
        [0, -0.007],
        [-0.007, 0],
      ].map(([z, y]) => ({
        a: [s * 0.0365, 0.036 + y, -0.283 + z],
        b: [s * 0.0365, 0.179 + y, -0.19 + z],
        u: 1,
        c: DARK,
      })),
    );
    wing(o, s);
    // The leg: tucked back under the tail in the air, down when it stands, a webbed foot at its end.
    const leg = (x: number, y: number, z: number, y2: number, z2: number, r: number) => ({
      a: [s * x, y, z] as Vec3,
      b: [s * x, y2, z2] as Vec3,
      r,
      c: PINK,
    });
    limb(o, PART.LEG, [
      leg(0.024, -0.035, 0.05, -0.05, 0.012, 0.009),
      leg(0.024, -0.032, 0.11, -0.105, 0.022, 0.0045),
      leg(0.024, -0.02, 0.17, -0.168, 0.006, 0.004),
    ]);
    fan(
      o,
      PART.LEG,
      (
        [
          [0, 0.02, 0.012],
          [-0.022, 0.004, -0.03],
          [0, 0, -0.045],
          [0.022, 0.004, -0.03],
        ] as const
      ).map(([x, up, z]) => ({
        a: [s * 0.024 + x * 0.3, -0.02 + 0.2 * up, 0.175 + 0.4 * (z + 0.045)],
        b: [s * 0.024 + x, -0.174 + 0.3 * up, z + 0.006],
        c: PINK,
      })),
    );
  }
  // The tail: a fan, half closed when it stands.
  for (const under of [0, 1]) {
    fan(
      o,
      PART.TRUNK,
      (
        [
          [0.026, 0, 0],
          [-0.026, 0, 0],
          [-0.066, 0.115, 0],
          [-0.036, 0.142, 0.004],
          [0, 0.148, 0.006],
          [0.036, 0.142, 0.004],
          [0.066, 0.115, 0],
        ] as const
      ).map(([x, z, y]) => ({
        a: [x, 0.008 + y - 0.004 * under, 0.125 + z],
        b: [0.5 * x, -0.018 + y - 0.004 * under, 0.13 + z],
        c: WHITE,
      })),
    );
  }
  return o;
};
