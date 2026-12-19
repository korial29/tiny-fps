// Landfall's buggy, its front (the user, 2026-11-28: an armoured buggy): the grille's upright bars
// under the nose, a raised scoop down the bonnet's middle painted in the team's colour, a hump in
// brushed steel over each front damper, and a rounded steel bumper across the nose that wraps
// back round its corners (the user, 2026-11-28: no spikes, a rounded metal bumper). In the body's
// frame (rover/mesh.ts P()): the team's colour in `t`, the rest in `o`.
import type { Vec3 } from '../mesh';
import { LINK, P, loft, panel, rod } from '../rover/mesh';
import { skin } from '../shape/sweep';
import { pow } from '../shape/vec';
import { ARCH, ARCH_E, ARCH_TAPER, BRUSHED, BUMPER, DARK, IRON, PAINT, STEEL } from './constants';
import { surface } from './hull';

/** A hump's lift over the bonnet at `a` ahead, between its front `a0` and its back `a1`: `h` at the back, 0.4 h at the front. */
const lift = (h: number, a0: number, a1: number, a: number) =>
  h * (0.4 + (0.6 * (a0 - a)) / (a0 - a1));

/**
 * A rounded hump on the bonnet from its front `a0` back to `a1`, `w` half wide at its feet, `x`
 * right of the middle, rising to `h` over the bonnet: arched sections (ARCH), their feet sunk in
 * the bonnet, its front rolled down onto the bonnet and its back rolled in.
 */
const hump = (
  to: number[],
  rgb: number[],
  x: number,
  w: number,
  h: number,
  a0: number,
  a1: number,
  level: number,
) => {
  const n = ARCH[level];
  // An arch at `a`, `k` of the width and `j` of the height, from the right foot over to the left.
  const arch = (a: number, k: number, j: number): Vec3[] => {
    const base = surface(a, x) - 0.03;
    const up = surface(a, x) + lift(h, a0, a1, a) * j - base;
    return Array.from({ length: n }, (_, i) => {
      const q = (i * Math.PI) / (n - 1);
      const s = pow(Math.sin(q), ARCH_E);
      return P(x + w * k * pow(Math.cos(q), ARCH_E) * (1 - ARCH_TAPER * s), base + up * s, a);
    });
  };
  const peak = (a: number): Vec3 => P(x, surface(a, x), a);
  const front = a0 + 0.06;
  // From the back (its rolled end, closed to a point) to the front's roll down to the bonnet.
  const rs = [
    [peak(a1 - 0.005)],
    ...(level ? [arch(a1 - 0.005, 0.78, 0.8)] : []),
    arch(a1 + 0.03, 1, 1),
    arch(a0, 1, 1),
    ...(level > 1 ? [arch(a0 + 0.035, 0.92, 0.7)] : []),
    ...(level ? [arch(front, 0.78, 0.25)] : []),
    [peak(front + 0.02)],
  ];
  skin(to, rs, () => [rgb[0], rgb[1], -1, rgb[2]], false);
};

/** The bumper's middle height, its half height and its depth, and how far ahead its face stands. */
const [BUMP_Y, BUMP_H, BUMP_D, BUMP_A] = [-0.36, 0.11, 0.08, 2.14];
/** Its straight span's half width, the radius its corners turn on, and where its ends stop, ahead. */
const [SPAN, TURN, END] = [0.42, 0.28, 1.74];

/** The bumper's line in plan, [right, ahead], from the left end round to the right one. */
const path = (corner: number): [number, number][] => {
  const arc = Array.from({ length: corner + 1 }, (_, k): [number, number] => {
    const q = (k * Math.PI) / (2 * corner);
    return [-SPAN - TURN * Math.cos(q), BUMP_A - TURN + TURN * Math.sin(q)];
  });
  const left: [number, number][] = [[-SPAN - TURN, END], ...arc];
  return [...left, ...left.map(([x, a]): [number, number] => [-x, a]).reverse()];
};

/** Appends the front at a level of detail (0 far, 1 mid, 2 near). */
export const front = (o: number[], t: number[], level: number): void => {
  const near = level > 1;
  // The scoop and the humps over the dampers (their towers, rover/draw.ts, stand in them).
  hump(t, PAINT, 0, 0.2, 0.1, 1.8, 1.12, level);
  for (const s of [-1, 1]) {
    hump(o, BRUSHED, s * 0.46, 0.12, 0.17, 1.55, 1.12, level);
  }
  // The bumper: a rounded section swept along its line, brushed steel, capped dark at its ends.
  const line = path([1, 2, 3][level]);
  const sides = [4, 6, 6][level];
  const rings = line.map(([x, a], i) => {
    const [p, q] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]];
    // Outward in plan, square to the line (it runs left to right, round the front).
    const [dx, da] = [q[0] - p[0], q[1] - p[1]];
    const l = Math.hypot(dx, da);
    const [nx, na] = [-da / l, dx / l];
    return Array.from({ length: sides }, (_, k): Vec3 => {
      const u = ((k + 0.5) * 2 * Math.PI) / sides;
      const out = BUMP_D * Math.cos(u);
      return P(x + nx * out, BUMP_Y + BUMP_H * Math.sin(u), a + na * out);
    });
  });
  for (let k = 0; k + 1 < rings.length; k++) {
    const last = k + 2 === rings.length;
    loft(o, rings[k], rings[k + 1], [BUMPER], k ? undefined : IRON, last ? IRON : undefined);
  }
  if (!level) {
    return;
  }
  // Its brackets back to the hull, under the grille.
  for (const s of [-1, 1]) {
    rod(o, LINK, P(s * 0.3, BUMP_Y, 1.98), P(s * 0.3, BUMP_Y, BUMP_A - BUMP_D), 0.04, IRON);
  }
  // The grille's bars, upright, before the dark under the nose.
  const n = near ? 7 : 3;
  for (let k = 0; k < n; k++) {
    const x = -0.34 + (0.68 * k) / (n - 1);
    rod(o, LINK, P(x, -0.34, 2.035), P(x, -0.13, 2.035), 0.02, STEEL);
  }
  if (!near) {
    return;
  }
  // The scoop's vents, dark slats across its sloping top.
  for (const a of [1.7, 1.56, 1.42, 1.28]) {
    const y = surface(a, 0) + lift(0.1, 1.8, 1.12, a) + 0.002;
    panel(
      o,
      [
        P(-0.08, y + 0.004, a),
        P(0.08, y + 0.004, a),
        P(0.08, y + 0.01, a - 0.06),
        P(-0.08, y + 0.01, a - 0.06),
      ],
      DARK,
      [0, 1, 0],
    );
  }
};
