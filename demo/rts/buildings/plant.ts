// B, the power plant at the solar roof (data.ts; pass 2, 2026-12-20, the main session: the central
// point, bigger than A's hut and read from 70 m up): a 9 m yellow genset from under the canopy out
// over the plaza on a steel frame, louvres down its sides, two roof fans and two exhaust stacks;
// the transformer yard on the plaza with its bushings, conduits from it to the genset and from the
// genset up a canopy post to the panels; switchgear cabinets on the mat under the canopy. A band
// round the genset's roof, beacons on its stacks and a band round the canopy take the holder's
// colour.
import type { Vec3 } from '../../../src/client/mesh';
import {
  CANOPY,
  CANOPY_LAMPS,
  CANOPY_TOP,
  DAIS,
  DARK_RGB,
  FANS,
  GENSET,
  GENSET_OUT,
  MAT,
  PLAZA,
  STACKS,
  STEEL_RGB,
  TRANSFORMERS,
  WHITE_RGB,
  YARD,
  YELLOW_RGB,
} from '../../../src/shared/tactics/buildings/data';
import type { Box } from '../../../src/shared/tactics/buildings/data';
import { ball, bar, block, paint, turned } from './parts';

const [[x0, , z0], [x1, y1, z1]] = GENSET;
const zm = (z0 + z1) / 2;
const TRANSFORMER_RGB = [0.44, 0.5, 0.46];
const CERAMIC_RGB = [0.55, 0.32, 0.22];
const DUCT_R = 0.1;
/** The stacks' middles (x, z). */
const STACK_AT = STACKS.map(([lo, hi]) => [(lo[0] + hi[0]) / 2, (lo[2] + hi[2]) / 2]);

/** A cabinet with cooling fins on its outer end (`s` -1: low z, 1: high z) and `bushings` on top. */
const transformer = (out: number[], [lo, hi]: Box, s: number, bushings: number) => {
  block(out, [lo, hi], 0.1, TRANSFORMER_RGB);
  const outer = s > 0 ? hi[2] : lo[2];
  const n = Math.floor((hi[0] - lo[0] - 0.3) / 0.36);
  for (let i = 0; i < n; i++) {
    const x = lo[0] + 0.2 + i * 0.36;
    block(
      out,
      [
        [x, lo[1] + 0.2, Math.min(outer, outer + s * 0.25)],
        [x + 0.12, hi[1] - 0.25, Math.max(outer, outer + s * 0.25)],
      ],
      0.02,
      TRANSFORMER_RGB.map(c => c * 0.8),
    );
  }
  // The yard's big bushings, 1.8 times a cabinet's.
  const k = 1.8;
  for (let i = 0; i < bushings; i++) {
    const at: Vec3 = [
      lo[0] + ((hi[0] - lo[0]) * (i + 1)) / (bushings + 1),
      hi[1],
      (lo[2] + hi[2]) / 2,
    ];
    turned(
      out,
      [
        [0, 0],
        [0.1 * k, 0],
        [0.1 * k, 0.12 * k],
        [0.07 * k, 0.15 * k],
        [0.1 * k, 0.18 * k],
        [0.07 * k, 0.22 * k],
        [0.1 * k, 0.25 * k],
        [0.04 * k, 0.32 * k],
        [0, 0.32 * k],
      ],
      at,
      0,
      Math.PI / 2,
      CERAMIC_RGB,
      1,
    );
  }
};

/** A conduit along the points of `path`. */
const duct = (out: number[], path: Vec3[]) =>
  path.slice(1).forEach((p, i) => bar(out, path[i], p, DUCT_R, DARK_RGB));

/**
 * `site`: the plant as it stands on Highline's dais, its far end over the plaza 2.2 m below and its
 * conduits up the canopy's post. Without it (a generated Highline, site/, 2026-12-20: no dais, no
 * canopy, the plaza's flat roof) the genset stands whole on the roof: the frame, the yard down on
 * the plaza and the conduit up the post are left out, the rest is the same mesh; without `gear`
 * the switchgear too, where the plaza has no room for it (site/data.ts FORMS).
 */
export const plant = (out: number[], site = true, gear = true) => {
  // The skid, the housing on it, its louvres along both long faces.
  block(
    out,
    [
      [x0, DAIS, z0],
      [x1, DAIS + 0.25, z1],
    ],
    0.04,
    DARK_RGB,
  );
  block(
    out,
    [
      [x0 + 0.06, DAIS + 0.25, z0 + 0.06],
      [x1 - 0.06, y1, z1 - 0.06],
    ],
    0.16,
    YELLOW_RGB,
  );
  for (const z of [z0 + 0.03, z1 - 0.09]) {
    for (let i = 0; i < 6; i++) {
      const x = x0 + 0.5 + i * 1.38;
      block(
        out,
        [
          [x, DAIS + 0.8, z],
          [x + 1.05, DAIS + 2.2, z + 0.06],
        ],
        0.02,
        DARK_RGB,
      );
    }
  }
  if (site) {
    frame(out);
  }
  plantTop(out);
  // The yard's transformers on the plaza and their conduits up into the genset's frame.
  if (site) {
    yard(out);
  }
  if (gear) {
    switchgear(out, site);
  }
};

/** The steel frame that carries the genset's far end from the plaza: posts, a beam under the skid round them, crosses on its faces. */
const frame = (out: number[]) => {
  const [fx0, fx1] = [GENSET_OUT[0][0], x1];
  const fxm = (fx0 + fx1) / 2;
  for (const x of [fx0 + 0.02, fxm - 0.15, fx1 - 0.32]) {
    for (const z of [z0 + 0.02, z1 - 0.32]) {
      block(
        out,
        [
          [x, PLAZA, z],
          [x + 0.3, DAIS, z + 0.3],
        ],
        0.04,
        STEEL_RGB,
      );
    }
  }
  block(
    out,
    [
      [fx0 + 0.1, DAIS - 0.35, z0 + 0.1],
      [fx1 - 0.1, DAIS, z1 - 0.1],
    ],
    0.03,
    DARK_RGB,
  );
  const [ya, yb] = [PLAZA + 0.1, DAIS - 0.35];
  for (const z of [z0 + 0.17, z1 - 0.17]) {
    for (const [a, b] of [
      [fx0 + 0.3, fxm - 0.15],
      [fxm + 0.15, fx1 - 0.3],
    ]) {
      bar(out, [a, ya, z], [b, yb, z], 0.08, STEEL_RGB);
      bar(out, [a, yb, z], [b, ya, z], 0.08, STEEL_RGB);
    }
  }
  bar(out, [fx1 - 0.17, ya, z0 + 0.3], [fx1 - 0.17, yb, z1 - 0.3], 0.08, STEEL_RGB);
  bar(out, [fx1 - 0.17, yb, z0 + 0.3], [fx1 - 0.17, ya, z1 - 0.3], 0.08, STEEL_RGB);
};

/** The fans and the stacks on the genset's roof, the control panel on its end. */
const plantTop = (out: number[]) => {
  // The fans on the roof: a housing, the guard's dark disc, its hub.
  for (const [x, r] of FANS) {
    const fan: Vec3 = [x, y1 + 0.35, zm];
    block(
      out,
      [
        [x - r - 0.15, y1, zm - r - 0.15],
        [x + r + 0.15, fan[1], zm + r + 0.15],
      ],
      0.08,
      DARK_RGB,
    );
    turned(
      out,
      [
        [0, 0],
        [r, 0],
        [r, 0.03],
        [0, 0.03],
      ],
      fan,
      0,
      Math.PI / 2,
      [0.12, 0.13, 0.14],
      9,
    );
    ball(out, [x, fan[1] + 0.06, zm], 0.16, STEEL_RGB, false);
  }
  // The stacks: a silencer drum at the foot of each, the pipe, a white band, the rain cap.
  const top = STACKS[0][1][1];
  for (const [sx, sz] of STACK_AT) {
    turned(
      out,
      [
        [0, 0],
        [0.42, 0.04],
        [0.45, 0.2],
        [0.45, 1.3],
        [0.42, 1.46],
        [0, 1.5],
      ],
      [sx, y1, sz],
      0,
      Math.PI / 2,
      STEEL_RGB,
    );
    bar(out, [sx, y1 + 1.4, sz], [sx, top, sz], 0.25, STEEL_RGB);
    bar(out, [sx, top - 1.4, sz], [sx, top - 1.0, sz], 0.26, WHITE_RGB);
    turned(
      out,
      [
        [0, 0],
        [0.42, 0.12],
        [0.36, 0.2],
        [0, 0.12],
      ],
      [sx, top + 0.06, sz],
      0,
      Math.PI / 2,
      DARK_RGB,
    );
  }
  // The control panel on the face toward the point, its lamps.
  block(
    out,
    [
      [x0 - 0.05, DAIS + 0.9, zm - 0.7],
      [x0 + 0.06, DAIS + 1.9, zm + 0.7],
    ],
    0.03,
    [0.26, 0.28, 0.3],
  );
  [
    [0.2, 0.95, 0.35],
    [0.95, 0.6, 0.15],
    [0.2, 0.95, 0.35],
  ].forEach((rgb, i) => ball(out, [x0 - 0.06, DAIS + 1.7, zm - 0.35 + i * 0.35], 0.05, rgb));
};

/** The yard's transformers on the plaza and their conduits up into the genset's frame. */
const yard = (out: number[]) =>
  YARD.forEach((b, k) => {
    const s = k ? 1 : -1;
    transformer(out, b, s, 4);
    const [lo, hi] = b;
    const inner = k ? lo[2] : hi[2];
    const under = (k ? z1 : z0) + s * 0.3;
    duct(out, [
      [lo[0] + 0.5, hi[1] - 0.4, inner],
      [lo[0] + 0.5, PLAZA + 0.12, inner - s * 0.3],
      [lo[0] + 0.5, PLAZA + 0.12, under],
      [lo[0] + 0.5, DAIS - 0.5, under],
    ]);
  });

/** The switchgear on the mat, its conduits to the genset; with `site`, from the genset up a canopy post. */
const switchgear = (out: number[], site: boolean) =>
  TRANSFORMERS.forEach((b, k) => {
    const s = k ? 1 : -1;
    transformer(out, b, s, 0);
    const [lo, hi] = b;
    const inner = k ? lo[2] : hi[2];
    const z = zm + s * 1.4;
    duct(out, [
      [hi[0] - 0.3, hi[1] - 0.3, inner],
      [hi[0] - 0.3, MAT + 0.12, inner - s * 0.3],
      [hi[0] - 0.3, MAT + 0.12, z],
      [x0, MAT + 0.12, z],
    ]);
    if (!site) {
      return;
    }
    const [px, pz] = CANOPY_LAMPS[k ? 3 : 1];
    duct(out, [
      [x0 + 0.6, DAIS + 0.3, k ? z1 : z0],
      [x0 + 0.6, DAIS + 0.3, pz - s * 0.5],
      [px - 0.5, DAIS + 0.3, pz - s * 0.5],
      [px - 0.5, CANOPY_TOP - 0.45, pz - s * 0.5],
    ]);
  });

/**
 * The holder's colour, glowing: a band round the genset's roof and a beacon on each stack, seen
 * from 70 m up; a band round the canopy's roof and a lamp on each of its corners; a strip over the
 * genset's panel, seen under the canopy.
 */
export const plantOwner = (out: number[], rgb: number[], site = true) => {
  const [lo, hi] = [y1 - 0.42, y1 - 0.2];
  const bands: Box[] = [
    [
      [x0 + 0.04, lo, z0 + 0.02],
      [x1 - 0.04, hi, z0 + 0.2],
    ],
    [
      [x0 + 0.04, lo, z1 - 0.2],
      [x1 - 0.04, hi, z1 - 0.02],
    ],
    [
      [x1 - 0.2, lo, z0 + 0.2],
      [x1 - 0.02, hi, z1 - 0.2],
    ],
  ];
  for (const b of bands) {
    block(out, b, 0.02, rgb, true);
  }
  for (const [sx, sz] of STACK_AT) {
    ball(out, [sx, STACKS[0][1][1] + 0.65, sz], 0.4, rgb);
  }
  if (site) {
    canopyLights(out, rgb);
  }
  block(
    out,
    [
      [x0 - 0.06, DAIS + 2.2, z0 + 0.6],
      [x0 + 0.06, DAIS + 2.32, z1 - 0.6],
    ],
    0.02,
    rgb,
    true,
  );
};

/** The band round the canopy's roof and a lamp on each of its corners (Highline's alone). */
const canopyLights = (out: number[], rgb: number[]) => {
  const [cx0, cz0, cx1, cz1] = CANOPY;
  const [y, w] = [CANOPY_TOP + 0.01, 0.4];
  paint(out, cx0, cz0, cx1, cz0 + w, y, rgb);
  paint(out, cx0, cz1 - w, cx1, cz1, y, rgb);
  paint(out, cx0, cz0 + w, cx0 + w, cz1 - w, y, rgb);
  paint(out, cx1 - w, cz0 + w, cx1, cz1 - w, y, rgb);
  for (const [x, z] of CANOPY_LAMPS) {
    bar(out, [x, CANOPY_TOP, z], [x, CANOPY_TOP + 0.3, z], 0.06, DARK_RGB);
    ball(out, [x, CANOPY_TOP + 0.45, z], 0.25, rgb);
  }
};
