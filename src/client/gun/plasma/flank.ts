// The plasma pistol's flanks (the user, 2026-12-15: after a reference picture): on each side the
// cyan line along the receiver, the slanted fins of the front block with the glow between them, the
// ribbed wheel on the lower face in front of the grip and the row of small lights under it. In the
// AXIS frame of body.ts (x right, y up, z back), mirrored on both sides.
import { TAU } from '../../../shared/physics';
import { unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import type { Paint } from '../loft';
import { GLOW, glow } from '../paint';
import { chromed } from './paint';

import { face, prism } from './prism';
import { BLOCK, FINS, FLANK_LINE, LIGHTS, RECEIVER, STRIP_GLOW, WHEEL } from './data';

/** The cyan of the lines, under the emitter's. */
const line: Paint = () => [GLOW[0] * STRIP_GLOW, GLOW[1] * STRIP_GLOW, -2, GLOW[2] * STRIP_GLOW];
/** The receiver's lower face (RECEIVER[6] to RECEIVER[7]): its way up and its normal, right side. */
const [LOW, FOOT] = [RECEIVER[6], RECEIVER[7]];
const UP = unit([LOW[0] - FOOT[0], LOW[1] - FOOT[1], 0]);
const OUT: Vec3 = [UP[1], -UP[0], 0];
/** A point on side `s`'s lower face, `up` high, `f` forward, `d` out of it. */
const onLow = (s: number, up: number, f: number, d: number): Vec3 => {
  const t = (up - FOOT[1]) / UP[1];
  return [s * (FOOT[0] + UP[0] * t + OUT[0] * d), up + OUT[1] * d, -f];
};

/** A flat rectangle on side `s`'s face at x `x` (forward f0 to f1, up y0 to y1, the rear end raised `rise`). */
const strip = (
  out: number[],
  s: number,
  x: number,
  [f0, f1]: number[],
  [y0, y1]: number[],
  paint: Paint,
  rise = 0,
) =>
  face(
    out,
    [
      [s * x, y0, -f0],
      [s * x, y0 + rise, -f1],
      [s * x, y1 + rise, -f1],
      [s * x, y1, -f0],
    ],
    [s, 0, 0],
    paint,
  );

/** The ribbed wheel on side `s`'s lower face: a toothed disc and its hub. */
const wheel = (out: number[], s: number, lod: number) => {
  const { f, y, r, t, ribs, rib } = WHEEL;
  const n = ribs[lod ? 1 : 0];
  const o = onLow(s, y, f, 0);
  const [e1, e2, e3]: Vec3[] = [
    [0, 0, -1],
    [s * UP[0], UP[1], 0],
    [s * OUT[0], OUT[1], 0],
  ];
  const at = (a: number, b: number, d: number): Vec3 =>
    [0, 1, 2].map(i => o[i] + e1[i] * a + e2[i] * b + e3[i] * d) as Vec3;
  /** The disc's outline `R` round, ribbed `k` deep, `d` out of the face. */
  const outline = (R: number, k: number, d: number) =>
    Array.from({ length: 2 * n }, (_, j) => {
      const [a, q] = [(j * TAU) / (2 * n), j % 2 ? R - k : R];
      return at(q * Math.cos(a), q * Math.sin(a), d);
    });
  // Its foot is in the lower face; far, a plain disc without its hub.
  prism(
    out,
    [outline(r, lod ? rib : 0, -0.002), outline(r, lod ? rib : 0, t)],
    () => at(0, 0, 0),
    chromed(),
    [false, true],
  );
  if (!lod) {
    return;
  }
  const hub = (R: number, d: number) =>
    Array.from({ length: 8 }, (_, j) =>
      at(R * Math.cos((j * TAU) / 8), R * Math.sin((j * TAU) / 8), d),
    );
  prism(out, [hub(r * 0.45, t), hub(r * 0.4, t + 0.0018)], () => at(0, 0, t), chromed(0.1), [
    false,
    true,
  ]);
};

/** Appends both flanks' details at a level of detail (0 far, 1 near). */
export const flanks = (out: number[], lod: number) => {
  const side = RECEIVER[5][0];
  const block = BLOCK[3][0];
  for (const s of [-1, 1]) {
    // The line along the receiver's flank.
    const { y, h, from, to } = FLANK_LINE;
    strip(out, s, side + 0.0002, [from, to], [y - h, y + h], line);
    // The fins: the glow behind, the slats over it, leaning forward.
    const { ups, h: fh, rise, out: proud, from: g0, to: g1 } = FINS;
    strip(
      out,
      s,
      block + 0.0002,
      [g0 + 0.001, g1 - 0.001],
      [ups[0], ups[ups.length - 1] + fh],
      line,
      rise,
    );
    if (lod) {
      for (const u of ups) {
        const slat = [
          [g0, u],
          [g1, u + rise],
          [g1, u + rise + fh],
          [g0, u + fh],
        ];
        prism(
          out,
          [block - 0.0005, block + proud].map(x => slat.map(([f, b]): Vec3 => [s * x, b, -f])),
          () => [s * (block + proud / 2), u + (rise + fh) / 2, -(g0 + g1) / 2],
          chromed(0.3),
        );
      }
    }
    wheel(out, s, lod);
    // The small lights along the lower face, near its foot.
    for (let i = 0; lod && i < LIGHTS.n; i++) {
      const f = LIGHTS.f + i * LIGHTS.step;
      const q = [
        onLow(s, LIGHTS.y, f, 0.0002),
        onLow(s, LIGHTS.y, f + LIGHTS.l, 0.0002),
        onLow(s, LIGHTS.y + LIGHTS.h, f + LIGHTS.l, 0.0002),
        onLow(s, LIGHTS.y + LIGHTS.h, f, 0.0002),
      ];
      face(out, q, [s * OUT[0], OUT[1], 0], glow);
    }
  }
};
