// The flak shotgun's barrels: the part that tips open about the hinge to reload.
import { STRIDE } from '../../mesh';
import type { Out } from '../../verts';
import type { Paint } from '../loft';
import {
  BARREL_END,
  BARREL_R,
  BARREL_X,
  BARREL_Z,
  BOSS,
  CHAMBER_R,
  FLAK_HINGE,
  DECK,
  RIB,
  RIB_FOOT,
  RIDGE,
  SIGHT,
} from './constants';
import { bore, brushed, dark, face, grained, worn } from './paint';
import { plate } from './plate';
import { skin } from '../../shape/sweep';
import { B, grow, quad, rev } from './shape';
import { BORE_R } from './data';

/** The radius of the breech's sleeve round each chamber, flush with the bosses behind it (fixed.ts). */
export const SLEEVE_R = BOSS.r - 0.0003;

/** The barrel at Blender x `cx`: polished steel brushed round its own axis, its bore near black. */
const barrelPaint = (cx: number): Paint => {
  const steel = brushed(cx, BARREL_Z - 0.025, Math.sign(cx));
  return (p, n) => {
    const y = -p[2] - 0.13;
    const r = Math.hypot(p[0] - cx, p[1] + 0.025 - BARREL_Z);
    return y > 0.38 && r < BORE_R + 0.0002 && y < BARREL_END - 0.0005 ? bore(p, n) : steel(p, n);
  };
};

/**
 * One barrel at Blender x `cx`, `n` sides: the sleeve round its chamber with a raised ring before
 * it, the tube, the muzzle's thicker band, its edge rounded, and the
 * bore (a wall into the dark close, a black disc further).
 */
const barrel = (out: Out, cx: number, n: number, lod: number) => {
  const R = BARREL_R;
  const band = R * 1.07;
  const steel = lod > 1 ? barrelPaint(cx) : farPaint(cx);
  if (lod > 1) {
    // Skinned in pieces, so that each step keeps a crisp edge; the raised ring rubbed bright.
    const lip = SLEEVE_R + 0.0006;
    const pieces: [number[][], Paint?][] = [
      // The breech face, a ring round the empty chamber.
      [
        [
          [0, CHAMBER_R],
          [0, SLEEVE_R],
        ],
        face,
      ],
      [
        [
          [0, SLEEVE_R],
          [0.0262, SLEEVE_R],
        ],
      ],
      [
        [
          [0.0262, lip],
          [0.0305, lip],
        ],
        worn,
      ],
      [
        [
          [0.0305, lip],
          [0.033, R * 1.07],
        ],
      ],
      [
        [
          [0.033, R * 1.07],
          [0.06, R],
          [0.346, R],
        ],
      ],
      [
        [
          [0.346, R],
          [0.346, band],
        ],
      ],
      [
        [
          [0.346, band],
          [0.4005, band],
          [0.403, R * 0.97],
          [0.403, BORE_R],
          [0.395, 0],
        ],
      ],
    ];
    for (const [rows, paint = steel] of pieces) {
      skin(out, rev(cx, rows, n, BARREL_Z), paint);
    }
  } else {
    const rows = [
      [0, 0],
      [0, SLEEVE_R],
      [0.032, SLEEVE_R],
      [0.036, R],
      [0.403, R],
      [0.403, 0],
    ];
    skin(out, rev(cx, rows, n, BARREL_Z), steel);
  }
  // The chamber's dark, seen with the gun broken open (the shells are shells()).
  if (lod > 1) {
    const hollow = [
      // Shallow: the rib's foot lies just ahead of it.
      [0.014, 0],
      [0, CHAMBER_R],
    ];
    skin(out, rev(cx, hollow, n, BARREL_Z), bore);
  }
};
/** barrelPaint() without a bore's wall: black in the middle of the muzzle's face. */
const farPaint = (cx: number): Paint => {
  const steel = barrelPaint(cx);
  return (p, n) =>
    -p[2] - 0.13 > 0.4 && Math.hypot(p[0] - cx, p[1] + 0.025 - BARREL_Z) < 0.001
      ? bore(p, n)
      : steel(p, n);
};

/**
 * The top rib, in steps: a wide flat rib from the muzzle to the breech, over the gap between the
 * barrels; on its rear half a wider plate, its outline notched; on that a ridge rising toward the
 * eye between two grooves, and at its end the block sight.
 */
const rib = (out: Out, lod: number) => {
  const b = lod > 1 ? 0.0011 : 0;
  plate(out, RIB, RIB_FOOT, b);
  plate(out, lod > 1 ? DECK : [DECK[0], DECK[DECK.length - 1]], 0.0835, b);
  plate(out, lod > 1 ? RIDGE : [RIDGE[0], RIDGE[2]], 0.094, b);
  plate(out, SIGHT, 0.097, lod > 1 ? 0.0052 : 0);
  if (lod > 1) {
    for (const s of [-1, 1]) {
      const [x0, x1, z] = [s * 0.0085, s * 0.0112, 0.0978];
      quad(
        out,
        [B(x0, 0.07, z), B(x0, 0.15, z), B(x1, 0.146, z), B(x1, 0.074, z)],
        [0, 1, 0],
        dark,
      );
    }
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
 * reload: the two thick barrels side by side in polished steel, banded at the breech and the muzzle, the
 * two chambers in their breech, the walnut fore-end under them and the stepped rib on top with
 * its block sight. Built about FLAK_HINGE: see hinged() for the turn that opens them. `lod` 0 far, 1 near, 2 close.
 */
export const flakBarrels = (lod: number): number[] => {
  if (barreled[lod]) {
    return barreled[lod];
  }
  const out: number[] = [];
  if (lod) {
    for (const s of [-1, 1]) {
      barrel(out, s * BARREL_X, lod > 1 ? 16 : 6, lod);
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
          [0, 0.043, BARREL_R],
          [BARREL_END, 0.043, BARREL_R],
          [BARREL_END, 0],
        ],
        6,
        BARREL_Z,
      ),
      brushed(0, BARREL_Z - 0.025),
    );
    plate(out, RIB, 0.08, 0);
  }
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
