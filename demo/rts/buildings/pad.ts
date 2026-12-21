// C, the landing pad (data.ts): a concrete deck on a steel skirt and its posts, steps at both ends
// with yellow nosings, the pad's marks (the edge stripe, the touchdown circle, the H), the crates on
// the deck, the fuel tank on its saddles beside it. The edge lights and the windsock take the
// holder's colour.
import { ring } from '../../../src/client/flag/flag';
import { TEX } from '../../../src/shared/types';
import { steps } from '../../../src/shared/tactics/buildings/brushes';
import {
  CRATE_RGB,
  CRATES,
  DARK_RGB,
  DECK,
  PAD_MARK,
  ROOF,
  SOCK,
  STEEL_RGB,
  TANK,
  WHITE_RGB,
  YELLOW_RGB,
} from '../../../src/shared/tactics/buildings/data';
import { bar, block, paint, texBlock, turned } from './parts';

const [[x0, , z0], [x1, top, z1]] = DECK;
/** The deck's slab, the skirt's inset under it, the paint's lift over the slab. */
const [SLAB, INSET, LIFT] = [0.22, 0.18, 0.006];
/** The edge lights: the corners and every 2.5 m along the sides, 0.2 m in from the edge. */
const LIGHTS: [number, number][] = (() => {
  const out: [number, number][] = [];
  const e = 0.2;
  for (let x = x0 + e; x <= x1 - e + 1e-6; x += (x1 - x0 - 2 * e) / 4) {
    out.push([x, z0 + e], [x, z1 - e]);
  }
  for (let z = z0 + e + 2.4; z < z1 - e - 1; z += 2.4) {
    out.push([x0 + e, z], [x1 - e, z]);
  }
  return out;
})();

/** `tank`: the fuel tank beside the deck, left out where a generated Highline's roof has no room for it (site/data.ts FORMS). */
export const pad = (out: number[], tank = true) => {
  // The skirt and its posts under the slab.
  block(
    out,
    [
      [x0 + INSET, ROOF, z0 + INSET],
      [x1 - INSET, top - SLAB, z1 - INSET],
    ],
    0.03,
    DARK_RGB,
  );
  for (const x of [x0 + 0.05, x1 - 0.35]) {
    for (let z = z0 + 0.05; z < z1; z += (z1 - z0 - 0.4) / 4) {
      block(
        out,
        [
          [x, ROOF, z],
          [x + 0.3, top - SLAB, z + 0.3],
        ],
        0.04,
        STEEL_RGB,
      );
    }
  }
  texBlock(
    out,
    [
      [x0, top - SLAB, z0],
      [x1, top, z1],
    ],
    0.07,
    TEX.METAL,
  );
  // The steps, each with a yellow nosing along its front edge.
  for (const [lo, hi] of steps()) {
    texBlock(out, [lo, hi], 0.04, TEX.STEEL);
    const front = lo[2] < z0 ? lo[2] : hi[2];
    block(
      out,
      [
        [lo[0] + 0.05, hi[1] - 0.06, front - 0.02],
        [hi[0] - 0.05, hi[1] + 0.004, front + 0.02],
      ],
      0.005,
      YELLOW_RGB,
    );
  }
  // The marks: the yellow touchdown circle, the white H (its legs along z, upright to the tactics
  // camera's first facing); the edge stripe is the holder's (padOwner()).
  const y = top + LIFT;
  ring(out, [PAD_MARK[0], y, PAD_MARK[2]], 3.0, 3.35, YELLOW_RGB);
  const [hx, hz] = [PAD_MARK[0], PAD_MARK[2]];
  paint(out, hx - 1, hz - 1.5, hx - 0.55, hz + 1.5, y, WHITE_RGB);
  paint(out, hx + 0.55, hz - 1.5, hx + 1, hz + 1.5, y, WHITE_RGB);
  paint(out, hx - 0.55, hz - 0.22, hx + 0.55, hz + 0.22, y, WHITE_RGB);
  // The crates: a lid's rim a shade darker on each.
  for (const [lo, hi] of CRATES) {
    block(out, [lo, hi], 0.06, CRATE_RGB);
    block(
      out,
      [
        [lo[0] - 0.015, hi[1] - 0.12, lo[2] - 0.015],
        [hi[0] + 0.015, hi[1] - 0.06, hi[2] + 0.015],
      ],
      0.01,
      CRATE_RGB.map(c => c * 0.7),
    );
  }
  if (tank) {
    fuel(out);
  }
  // The windsock's pole.
  bar(out, [SOCK[0], top, SOCK[1]], [SOCK[0], top + SOCK[2], SOCK[1]], 0.07, STEEL_RGB);
};

/** The fuel tank on two saddles, a band round it, and its hose to the deck. */
const fuel = (out: number[]) => {
  const [[tx0, , tz0], [tx1, ty1, tz1]] = TANK;
  const r = (tx1 - tx0) / 2 - 0.1;
  const [cx, cy] = [(tx0 + tx1) / 2, ty1 - r];
  for (const z of [tz0 + 0.6, tz1 - 0.9]) {
    block(
      out,
      [
        [tx0 + 0.15, ROOF, z],
        [tx1 - 0.15, cy - 0.3, z + 0.3],
      ],
      0.03,
      DARK_RGB,
    );
  }
  const len = tz1 - tz0;
  turned(
    out,
    [
      [0, 0],
      [0.55 * r, 0.06],
      [0.88 * r, 0.2],
      [r, 0.42],
      [r, len - 0.42],
      [0.88 * r, len - 0.2],
      [0.55 * r, len - 0.06],
      [0, len],
    ],
    [cx, cy, tz1],
    0,
    0,
    [0.86, 0.86, 0.82],
    9,
  );
  bar(out, [cx, cy, tz0 + 1.6], [cx, cy, tz0 + 1.9], r + 0.02, YELLOW_RGB);
  bar(out, [cx, ty1 - 0.05, tz0 + 1.2], [cx, ty1 + 0.25, tz0 + 1.2], 0.1, DARK_RGB);
  bar(out, [tx0 + 0.05, cy - 0.3, tz0 + 2.6], [x1 + 0.02, top - 0.3, tz0 + 2.6], 0.06, DARK_RGB);
};

/** The holder's colour: the edge stripe, the edge lights, and the windsock's stripes (white between). */
export const padOwner = (out: number[], rgb: number[]) => {
  const y = top + LIFT;
  const [e, w] = [0.4, 0.35];
  paint(out, x0 + e, z0 + e, x1 - e, z0 + e + w, y, rgb);
  paint(out, x0 + e, z1 - e - w, x1 - e, z1 - e, y, rgb);
  paint(out, x0 + e, z0 + e + w, x0 + e + w, z1 - e - w, y, rgb);
  paint(out, x1 - e - w, z0 + e + w, x1 - e, z1 - e - w, y, rgb);
  for (const [x, z] of LIGHTS) {
    // A flush lens: a low bevelled block, glowing (a sphere's 300 vertices each would be wasted).
    block(
      out,
      [
        [x - 0.13, top, z - 0.13],
        [x + 0.13, top + 0.09, z + 0.13],
      ],
      0.06,
      rgb,
      true,
    );
  }
  const [sx, sh, sz] = [SOCK[0], top + SOCK[2] - 0.2, SOCK[1]];
  // Three stripes, blown toward +x, each narrower than the last.
  for (let i = 0; i < 3; i++) {
    const [a, b] = [0.32 - i * 0.06, 0.26 - i * 0.06];
    turned(
      out,
      [
        [0, 0],
        [a, 0],
        [b, 0.42],
        [0, 0.42],
      ],
      [sx + 0.08 + i * 0.42, sh - i * 0.04, sz],
      -Math.PI / 2,
      -0.1,
      i % 2 ? WHITE_RGB : rgb,
      3,
    );
  }
};
