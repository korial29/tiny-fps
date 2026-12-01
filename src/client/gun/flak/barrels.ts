// The flak shotgun's barrels: the part that tips open about the hinge to reload.
import { STRIDE, sub, unit } from '../../mesh';
import type { Out } from '../../verts';
import type { Paint } from '../loft';
import { COLLAR_LEN, COLLARS, collars } from './collar';
import {
  BARREL_END,
  BARREL_R,
  BARREL_X,
  BARREL_Z,
  FLAK_HINGE,
  RIB_FOOT,
  RIB_TOP,
  RIB_W,
  RIB_Y0,
  RIB_Y1,
  TOOTH_TOP,
} from './constants';
import { engraving } from './engrave';
import { bore, brass, brushed, dark, grained, polish } from './paint';
import { B, cross, grow, quad, rev, skin } from './shape';

export { COLLAR_LEN, COLLARS };

/**
 * The barrel at Blender x `cx`: brushed steel round its own axis, then its dark muzzle ring and
 * the bore near black, by how far along a vertex is (Blender y) and how far from the axis.
 */
const barrelPaint = (cx: number): Paint => {
  const steel = brushed(cx, BARREL_Z - 0.025, Math.sign(cx));
  return (p, n) => {
    const y = -p[2] - 0.13;
    const r = Math.hypot(p[0] - cx, p[1] + 0.025 - BARREL_Z);
    return y < 0.3818
      ? steel(p, n)
      : r < 0.001 || (r < 0.0127 && y < 0.4025)
        ? bore(p, n)
        : dark(p, n);
  };
};

/**
 * One barrel at Blender x `cx`, `n` sides: its breech face round the brass, its edge rounded into
 * the tube, the tube, a bevel up to the dark muzzle ring, the ring's front edge rounded, and the
 * bore (a cone into the dark close, a black disc further).
 */
const barrel = (out: Out, cx: number, n: number, lod: number) => {
  const R = BARREL_R;
  const ring = R * 1.12;
  skin(
    out,
    rev(
      cx,
      [
        [0, 0],
        [0, R],
        [0.3812, R],
        [0.3832, ring],
        ...(lod > 1
          ? [
              [0.4022, ring],
              [0.403, 0.0125],
              [0.395, 0],
            ]
          : [
              [0.403, ring],
              [0.403, 0],
            ]),
      ],
      n,
    ),
    barrelPaint(cx),
  );
  // The shell's brass head in the chamber, a hair proud of the breech face, close only.
  if (lod > 1) {
    skin(
      out,
      rev(
        cx,
        [
          [-0.0005, 0],
          [-0.0005, 0.013],
        ],
        n,
      ),
      brass,
    );
  }
};

/** Brushed along the rib's own middle. */
const ribSteel = brushed(0, (RIB_FOOT + RIB_TOP) / 2 - 0.025);

/**
 * The rib's notched teeth, 2.5 mm high every 6.5 mm (none inside the collars): a sawtooth, each
 * tooth 2.5 mm long, a ramp rising forward from the rib's width to a point over its front, three
 * faces (a triangle seen from the side or from behind).
 */
const teeth = (out: Out) => {
  const half = 0.00125;
  for (let y = RIB_Y0 + 0.006; y < RIB_Y1 - 0.008; y += 0.0065) {
    if (COLLARS.some(c => y > c - 0.002 && y < c + COLLAR_LEN + 0.002)) {
      continue;
    }
    const top = B(0, y + half, TOOTH_TOP);
    const c = [
      [-1, -1],
      [1, -1],
      [0, 1],
    ].map(([x, d]) => B(x * RIB_W, y + d * half, RIB_TOP));
    for (let i = 0; i < 3; i++) {
      const [p, q] = [c[i], c[(i + 1) % 3]];
      const n = unit(cross(sub(q, p), sub(top, p)));
      for (const v of [p, q, top]) {
        out.push(...v, ...n, ...ribSteel(v, n));
      }
    }
  }
};

/**
 * The top rib: a bar of the barrels' brushed steel between them, its top edges rounded, a dark
 * flute along each side, notched on top and a steel bead at its front close.
 */
const rib = (out: Out, lod: number) => {
  const [y0, y1] = [RIB_Y0, RIB_Y1];
  const mid = (RIB_FOOT + RIB_TOP) / 2;
  const [hw, hh] = [RIB_W, (RIB_TOP - RIB_FOOT) / 2];
  // A rounded bar: its section a superellipse, square but for its corners.
  skin(
    out,
    rev(
      0,
      [
        [y0, 0],
        ...(lod > 1
          ? [
              [y0, hw * 0.8, hh * 0.8],
              [y0 + 0.001, hw, hh],
              [y1 - 0.001, hw, hh],
              [y1, hw * 0.8, hh * 0.8],
            ]
          : [
              [y0, hw, hh],
              [y1, hw, hh],
            ]),
        [y1, 0],
      ],
      4,
      mid,
      0.01,
    ),
    ribSteel,
  );
  if (lod) {
    for (const s of [-1, 1]) {
      const x = s * (RIB_W + 0.0002);
      quad(
        out,
        [
          B(x, y0 + 0.006, 0.0795),
          B(x, y1 - 0.006, 0.0795),
          B(x, y1 - 0.006, 0.0812),
          B(x, y0 + 0.006, 0.0812),
        ],
        [s, 0, 0],
        dark,
      );
    }
  }
  if (lod > 1) {
    teeth(out);
    // The front bead, a small steel ball on the rib's top.
    const r = 0.0017;
    const ball = [0, 0.71, 1, 0.71, 0].map((k, i) => [0.3668 + (i * 2 * r) / 4, r * k]);
    skin(out, rev(0, ball, 5, RIB_TOP + r * 0.9), polish);
  }
};

/**
 * The fore-end under the barrels: walnut with its grain along the barrels, its section a rounded
 * box, its back eased against the action and its front rounded off like a nose.
 */
const foreEnd = (out: Out, n: number, lod: number) => {
  const [z, b, a] = [0.03765, 0.01515, 0.025];
  const rows =
    lod > 1
      ? [
          [0.0115, 0],
          [0.012, a - 0.004, b - 0.003],
          [0.016, a, b],
          [0.17, a, b],
          [0.1835, a - 0.003, b - 0.002],
          [0.1905, a - 0.012, b - 0.0075],
          [0.1912, 0],
        ]
      : lod
        ? [
            [0.0115, 0],
            [0.012, a - 0.003, b - 0.002],
            [0.017, a, b],
            [0.174, a, b],
            [0.1895, a - 0.008, b - 0.005],
            [0.191, 0],
          ]
        : [
            [0.0115, 0],
            [0.012, a, b],
            [0.1905, a - 0.006, b - 0.004],
            [0.191, 0],
          ];
  skin(out, rev(0, rows, n, z, 0.8), grained(B(0, 0.1, z), [0, 0, -1], [0, 1, 0]));
};

const barreled: number[][] = [];
/**
 * The flak shotgun's barrels (the user's Blender blockout, 2026-12-01), the part that tips open to
 * reload: the two barrels side by side in brushed steel with their dark muzzle rings, bores and
 * the brass of the shells in their breech, the walnut fore-end under them, the notched rib on top
 * with its bead, and the two dark flak collars round both, an ember slit glowing in each side.
 * Built about FLAK_HINGE: see hinged() for the turn that opens them. `lod` 0 far, 1 near, 2 close.
 */
export const flakBarrels = (lod: number): number[] => {
  if (barreled[lod]) {
    return barreled[lod];
  }
  const out: number[] = [];
  if (lod) {
    for (const s of [-1, 1]) {
      barrel(out, s * BARREL_X, lod > 1 ? 12 : 7, lod);
    }
    if (lod > 1) {
      engraving(out, 'barrels');
    }
    rib(out, lod);
  } else {
    // Far: the pair as one oval.
    skin(
      out,
      rev(
        0,
        [
          [0, 0],
          [0, 0.038, BARREL_R],
          [BARREL_END, 0.038, BARREL_R],
          [BARREL_END, 0],
        ],
        6,
      ),
      brushed(0, BARREL_Z - 0.025),
    );
  }
  collars(out, lod);
  foreEnd(out, lod > 1 ? 10 : lod ? 6 : 4, lod);
  // Drawn bigger than the blockout (FLAK_SCALE), then about the hinge, where it is drawn too.
  grow(out);
  for (let i = 0; i < out.length; i += STRIDE) {
    for (let d = 0; d < 3; d++) {
      out[i + d] -= FLAK_HINGE[d];
    }
  }
  return (barreled[lod] = out);
};
