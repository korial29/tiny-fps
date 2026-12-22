// The rocket launcher's sight (the user, 2026-12-22): an optic raised out to the collar's upper left
// on a bracket clamped to a short rail, where the right eye is when the tube is on the shoulder.
import type { Vec3 } from '../../mesh';
import type { Out } from '../../verts';
import { section, skin } from '../../shape/sweep';
import { P } from './constants';
import { SIGHT } from './data';
import { black, gunmetal, hollow } from './paint';
import { bar } from './shape';
import type { Spot } from './shape';

/** The slope of the collar's upper left the rail lies on: its way up the slope, and out of it. */
const SLANT = Math.atan2(0.043, 0.054);
const [ALONG, OUT]: Spot[] = [
  [Math.cos(SLANT), Math.sin(SLANT)],
  [-Math.sin(SLANT), Math.cos(SLANT)],
];
/** A box on the slope: `u` along it and `h` out of it from (x, z), its half sizes. */
const onSlope = (x: number, z: number, u: number, h0: number, h1: number): Spot[] =>
  [
    [-u, h0],
    [u, h0],
    [u, h1],
    [-u, h1],
  ].map(([a, b]) => [x + ALONG[0] * a + OUT[0] * b, z + ALONG[1] * a + OUT[1] * b]);

/**
 * The sight and its mount, for the others to see. `lod` 0 far, 1 near; the close level is the
 * player's own view, where the launcher is held low on the right and not shouldered: there the
 * optic stood up into the crosshair over the foe, so it is not drawn (2026-12-22).
 */
export const sight = (out: Out, lod: number) => {
  if (lod > 1) {
    return;
  }
  const [x, z] = SIGHT.at;
  const n = lod ? 8 : 4;
  const round = (a: number, r: number): Vec3[] =>
    r ? section(P(x, a, z), [1, 0, 0], [0, 1, 0], r, r, n) : [P(x, a, z)];
  const rings = lod
    ? SIGHT.rings
    : [SIGHT.rings[0], SIGHT.rings[2], SIGHT.rings[7], [SIGHT.rings[7][0], 0]];
  skin(
    out,
    rings.map(([a, r]) => round(a, r)),
    black,
  );
  // Its lens, set a little into the bell.
  const [front, r] = rings[rings.length - 1];
  if (lod) {
    skin(out, [round(front, r), round(front - 0.003, 0)], hollow);
  }
  const [rx, rz, ru, rh, a0, a1] = SIGHT.rail;
  const [m0, m1] = SIGHT.arm;
  if (lod) {
    // The rail, sunk a little into the collar's slope.
    bar(out, onSlope(rx, rz, ru, -0.004, rh), a0, a1, gunmetal);
  }
  // The bracket from the rail out and up to the optic's foot, deep at the rail, wrapped round
  // the optic's tube there by a clamp.
  const top = rz + rh * OUT[1];
  const plate: Spot[] = [
    [x - 0.004, z - 0.026],
    [rx + 0.008, top - 0.016],
    [rx + 0.004, top + 0.002],
    [x + 0.008, z - 0.006],
  ];
  bar(out, plate, m0, m1, gunmetal);
  if (!lod) {
    return;
  }
  skin(
    out,
    [
      round(m0 + 0.004, 0),
      round(m0 + 0.004, 0.0175),
      round(m1 - 0.004, 0.0175),
      round(m1 - 0.004, 0),
    ],
    gunmetal,
  );
};
