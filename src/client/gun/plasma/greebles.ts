// The plasma pistol's small details, near only (the user, 2026-12-15: little glowing buttons and
// the like): lit pills on the closed deck behind the screen, a pair of status lights under it, vent
// slots on its housing's sides, screws at the deck panel's corners and seams round the front block.
// Plain lit (layer -1) or glowing (layer -2, red with the battery low, low.ts). In the AXIS frame of
// body.ts (x right, y up, z back).
import { TAU } from '../../../shared/physics';
import type { Vec3 } from '../../mesh';
import type { Paint } from '../loft';
import { glow } from '../paint';
import { face, prism } from './prism';
import { BLOCK, HOUSING_W, LEDS, PANEL, PILLS, RECEIVER, SCREW, SEAMS, VENTS } from './data';

/** Dark violet, plain lit: the slots, the seams, the pills' collars; and the screws' grey (on the chrome, 2026-12-15). */
const dark: Paint = () => [0.025, 0.012, -1, 0.05];
const screw: Paint = (_, n) => [0.3 + 0.2 * n[1], 0.31 + 0.2 * n[1], -1, 0.33 + 0.2 * n[1]];

/** An outline of `n` points round (x, z) on the level `y`: `a` across, `b` along; a pill (its ends round, `b` their radius) when `a` > `b`. */
const round = (x: number, y: number, z: number, a: number, b: number, n: number) =>
  Array.from({ length: n }, (_, k): Vec3 => {
    const t = ((k + 0.5) * TAU) / n;
    const [c, s] = [Math.cos(t), Math.sin(t)];
    return [x + Math.sign(c) * (a - b) + b * c, y, z + b * s];
  });

/**
 * Appends the details. `screen(a, b, d)` is the point `a` across and `b` up the screen's face from
 * its middle, `d` out of it; `half` the screen's half height.
 */
export const greebles = (
  out: number[],
  screen: (a: number, b: number, d: number) => Vec3,
  half: number,
) => {
  const deck = RECEIVER[0][1];
  // The pills: a dark collar, a lit cap on it.
  for (const x of PILLS.xs) {
    const { f, l, w, h } = PILLS;
    const [c, e] = [0.0005, 0.0002];
    prism(
      out,
      [round(x, deck - c, -f, l + c, w + c, 8), round(x, deck + h, -f, l + c, w + c, 8)],
      () => [x, deck, -f],
      dark,
      [false, true],
    );
    const cap = round(x, deck + h + e, -f, l, w, 8);
    const m: Vec3 = [x, deck + h + e, -f];
    cap.forEach((p, k) => face(out, [m, p, cap[(k + 1) % 8]], [0, 1, 0], glow));
  }
  // The status lights under the screen, a hair out of its face.
  const n = screen(0, 0, 1).map((v, i) => v - screen(0, 0, 0)[i]) as Vec3;
  for (const x of LEDS.xs) {
    const b = -half - LEDS.under;
    const pts = Array.from({ length: 8 }, (_, k) =>
      screen(x + LEDS.r * Math.cos((k * TAU) / 8), b + LEDS.r * Math.sin((k * TAU) / 8), 0.0003),
    );
    const m = screen(x, b, 0.0003);
    pts.forEach((p, k) => face(out, [m, p, pts[(k + 1) % 8]], n, glow));
  }
  for (const s of [-1, 1]) {
    // The vent slots on the housing's sides.
    for (const f of VENTS.fs) {
      const [y0, y1] = VENTS.y;
      const x = s * (HOUSING_W + 0.0002);
      face(
        out,
        [
          [x, y0, -(f - VENTS.w)],
          [x, y0, -(f + VENTS.w)],
          [x, y1, -(f + VENTS.w)],
          [x, y1, -(f - VENTS.w)],
        ],
        [s, 0, 0],
        dark,
      );
    }
    // The screws at the panel's corners, on its rim.
    for (const f of [PANEL.from + PANEL.rim * 0.6, PANEL.to - PANEL.rim * 0.6]) {
      const [x, y] = [s * (PANEL.w - PANEL.rim * 0.6), deck + PANEL.lift];
      prism(
        out,
        [
          round(x, y - 0.0002, -f, SCREW.r, SCREW.r, 6),
          round(x, y + SCREW.h, -f, SCREW.r * 0.8, SCREW.r * 0.8, 6),
        ],
        () => [x, y, -f],
        screw,
        [false, true],
      );
    }
  }
  // The seams round the front block, a hair out of its faces.
  const half2 = BLOCK.slice(0, -1);
  const ring = [
    ...BLOCK,
    ...half2
      .slice(1)
      .reverse()
      .map(([x, y]): [number, number] => [-x, y]),
  ];
  for (const f of SEAMS.fs) {
    ring.forEach(([x, y], k) => {
      const [x2, y2] = ring[(k + 1) % ring.length];
      const [ox, oy] = [x * 1.004, y * 1.004];
      const [ox2, oy2] = [x2 * 1.004, y2 * 1.004];
      const toward: Vec3 = [(x + x2) / 2, (y + y2) / 2, 0];
      face(
        out,
        [
          [ox, oy, -(f - SEAMS.w)],
          [ox2, oy2, -(f - SEAMS.w)],
          [ox2, oy2, -(f + SEAMS.w)],
          [ox, oy, -(f + SEAMS.w)],
        ],
        toward,
        dark,
      );
    });
  }
};
