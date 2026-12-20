// B, the power generator under the plaza's solar roof (data.ts): a yellow genset on its skid with
// louvres, a radiator fan on top and its exhaust stack up past the canopy; two transformer cabinets
// with their bushings, the conduit to the genset and up two canopy posts to the panels. The lamps
// on the canopy's corners and the strip on the genset's face take the holder's colour.
import type { Vec3 } from '../../../src/client/mesh';
import {
  CANOPY,
  CANOPY_LAMPS,
  CANOPY_TOP,
  DAIS,
  DARK_RGB,
  GENSET,
  GENSET_OUT,
  MAT,
  PLAZA,
  STACK,
  STEEL_RGB,
  TRANSFORMERS,
  WHITE_RGB,
  YELLOW_RGB,
} from './data';
import type { Box } from './data';
import { ball, bar, block, paint, turned } from './parts';

const [[x0, , z0], [x1, y1, z1]] = GENSET;
const TRANSFORMER_RGB = [0.44, 0.5, 0.46];
const CERAMIC_RGB = [0.55, 0.32, 0.22];
/** The conduit's height over the mat, its radius. */
const [DUCT_Y, DUCT_R] = [MAT + 0.1, 0.08];

export const plant = (out: number[]) => {
  // The skid, the housing on it, its louvres along both long faces.
  block(
    out,
    [
      [x0, DAIS, z0],
      [x1, DAIS + 0.22, z1],
    ],
    0.04,
    DARK_RGB,
  );
  block(
    out,
    [
      [x0 + 0.06, DAIS + 0.22, z0 + 0.06],
      [x1 - 0.06, y1, z1 - 0.06],
    ],
    0.14,
    YELLOW_RGB,
  );
  for (const z of [z0 + 0.03, z1 - 0.09]) {
    for (let i = 0; i < 4; i++) {
      const x = x0 + 0.5 + i * 1.35;
      block(
        out,
        [
          [x, DAIS + 0.7, z],
          [x + 1.05, DAIS + 1.8, z + 0.06],
        ],
        0.02,
        DARK_RGB,
      );
    }
  }
  // The steel frame that carries its far end from the plaza: four posts, a beam under the skid
  // round them, a cross on each face.
  const [fx0, fx1] = [GENSET_OUT[0][0], x1];
  const posts: [number, number][] = [
    [fx0 + 0.02, z0 + 0.02],
    [fx1 - 0.3, z0 + 0.02],
    [fx0 + 0.02, z1 - 0.3],
    [fx1 - 0.3, z1 - 0.3],
  ];
  for (const [x, z] of posts) {
    block(
      out,
      [
        [x, PLAZA, z],
        [x + 0.28, DAIS, z + 0.28],
      ],
      0.04,
      STEEL_RGB,
    );
  }
  block(
    out,
    [
      [fx0 + 0.1, DAIS - 0.3, z0 + 0.1],
      [fx1 - 0.1, DAIS, z1 - 0.1],
    ],
    0.03,
    DARK_RGB,
  );
  const [ya, yb] = [PLAZA + 0.1, DAIS - 0.3];
  for (const z of [z0 + 0.16, z1 - 0.16]) {
    bar(out, [fx0 + 0.3, ya, z], [fx1 - 0.3, yb, z], 0.07, STEEL_RGB);
    bar(out, [fx0 + 0.3, yb, z], [fx1 - 0.3, ya, z], 0.07, STEEL_RGB);
  }
  bar(out, [fx1 - 0.16, ya, z0 + 0.3], [fx1 - 0.16, yb, z1 - 0.3], 0.07, STEEL_RGB);
  bar(out, [fx1 - 0.16, yb, z0 + 0.3], [fx1 - 0.16, ya, z1 - 0.3], 0.07, STEEL_RGB);
  // The radiator on top, its fan guard and hub.
  const fan: Vec3 = [x1 - 1.0, y1 + 0.3, (z0 + z1) / 2 - 0.9];
  block(
    out,
    [
      [fan[0] - 0.8, y1, fan[2] - 0.8],
      [fan[0] + 0.8, fan[1], fan[2] + 0.8],
    ],
    0.06,
    DARK_RGB,
  );
  turned(
    out,
    [
      [0, 0],
      [0.68, 0],
      [0.68, 0.03],
      [0, 0.03],
    ],
    fan,
    0,
    Math.PI / 2,
    [0.12, 0.13, 0.14],
    9,
  );
  ball(out, [fan[0], fan[1] + 0.05, fan[2]], 0.12, STEEL_RGB, false);
  // The exhaust: a silencer on the roof, the stack up past the canopy and its rain cap.
  const [sx, sz] = [(STACK[0][0] + STACK[1][0]) / 2, (STACK[0][2] + STACK[1][2]) / 2];
  turned(
    out,
    [
      [0, 0],
      [0.3, 0.05],
      [0.32, 0.2],
      [0.32, 1.3],
      [0.3, 1.45],
      [0, 1.5],
    ],
    [x0 + 0.9, y1 + 0.34, sz],
    -Math.PI / 2,
    0,
    STEEL_RGB,
  );
  bar(out, [x0 + 2.4, y1 + 0.34, sz], [sx, y1 + 0.34, sz], 0.16, STEEL_RGB);
  bar(out, [sx, y1 + 0.2, sz], [sx, STACK[1][1], sz], 0.2, STEEL_RGB);
  turned(
    out,
    [
      [0, 0],
      [0.34, 0.1],
      [0.3, 0.16],
      [0, 0.1],
    ],
    [sx, STACK[1][1] + 0.05, sz],
    0,
    Math.PI / 2,
    DARK_RGB,
  );
  // The control panel on the face toward the point, its lamps.
  block(
    out,
    [
      [x0 - 0.05, DAIS + 0.9, 119.3],
      [x0 + 0.06, DAIS + 1.9, 120.7],
    ],
    0.03,
    [0.26, 0.28, 0.3],
  );
  [
    [0.2, 0.95, 0.35],
    [0.95, 0.6, 0.15],
    [0.2, 0.95, 0.35],
  ].forEach((rgb, i) => ball(out, [x0 - 0.06, DAIS + 1.7, 119.65 + i * 0.35], 0.05, rgb));
  // The transformers: a cabinet, cooling fins on its outer end, three bushings on top.
  TRANSFORMERS.forEach(([lo, hi]: Box, k) => {
    block(out, [lo, hi], 0.08, TRANSFORMER_RGB);
    const outer = k ? hi[2] : lo[2];
    const s = k ? 1 : -1;
    for (let i = 0; i < 5; i++) {
      const x = lo[0] + 0.25 + i * 0.32;
      block(
        out,
        [
          [x, lo[1] + 0.2, Math.min(outer, outer + s * 0.22)],
          [x + 0.1, hi[1] - 0.25, Math.max(outer, outer + s * 0.22)],
        ],
        0.02,
        TRANSFORMER_RGB.map(c => c * 0.8),
      );
    }
    for (let i = 0; i < 3; i++) {
      const at: Vec3 = [lo[0] + 0.45 + i * 0.45, hi[1], (lo[2] + hi[2]) / 2];
      turned(
        out,
        [
          [0, 0],
          [0.1, 0],
          [0.1, 0.12],
          [0.07, 0.15],
          [0.1, 0.18],
          [0.07, 0.22],
          [0.1, 0.25],
          [0.04, 0.32],
          [0, 0.32],
        ],
        at,
        0,
        Math.PI / 2,
        CERAMIC_RGB,
        1,
      );
    }
    // The conduit: from the cabinet's inner end to the genset, and on to the canopy's post.
    const inner = k ? lo[2] : hi[2];
    const zMid = (z0 + z1) / 2 + s * 1.6;
    const path: Vec3[] = [
      [hi[0] - 0.3, hi[1] - 0.3, inner],
      [hi[0] - 0.3, DUCT_Y, inner - s * 0.25],
      [hi[0] - 0.3, DUCT_Y, zMid],
      [x0, DUCT_Y, zMid],
    ];
    path.slice(1).forEach((p, i) => bar(out, path[i], p, DUCT_R, DARK_RGB));
    const [px, pz] = CANOPY_LAMPS[k ? 3 : 1];
    const post: Vec3[] = [
      [x0 + 0.6, DAIS + 0.25, k ? z1 : z0],
      [x0 + 0.6, DAIS + 0.25, pz - s * 0.5],
      [px - 0.5, DAIS + 0.25, pz - s * 0.5],
      [px - 0.5, CANOPY_TOP - 0.45, pz - s * 0.5],
    ];
    post.slice(1).forEach((p, i) => bar(out, post[i], p, DUCT_R, DARK_RGB));
  });
  // A white warning band round the stack's foot.
  bar(out, [sx, y1 + 1.2, sz], [sx, y1 + 1.45, sz], 0.21, WHITE_RGB);
};

/**
 * The holder's colour: a band round the canopy's roof and a lamp on each of its corners, seen from
 * over it, and a strip over the genset's panel, seen under it.
 */
export const plantOwner = (out: number[], rgb: number[]) => {
  const [cx0, cz0, cx1, cz1] = CANOPY;
  const [y, w] = [CANOPY_TOP + 0.01, 0.4];
  paint(out, cx0, cz0, cx1, cz0 + w, y, rgb);
  paint(out, cx0, cz1 - w, cx1, cz1, y, rgb);
  paint(out, cx0, cz0 + w, cx0 + w, cz1 - w, y, rgb);
  paint(out, cx1 - w, cz0 + w, cx1, cz1 - w, y, rgb);
  for (const [x, z] of CANOPY_LAMPS) {
    bar(out, [x, CANOPY_TOP, z], [x, CANOPY_TOP + 0.3, z], 0.06, DARK_RGB);
    ball(out, [x, CANOPY_TOP + 0.45, z], 0.22, rgb);
  }
  block(
    out,
    [
      [x0 - 0.06, DAIS + 2.0, z0 + 0.6],
      [x0 + 0.06, DAIS + 2.12, z1 - 0.6],
    ],
    0.02,
    rgb,
    true,
  );
};
