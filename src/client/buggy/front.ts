// Landfall's buggy, its front (the user, 2026-11-28: an armoured buggy): the grille's upright bars
// under the nose, a raised scoop down the bonnet's middle painted in the team's colour, a hump in
// brushed steel over each front damper, and a rounded steel bumper across the nose that wraps
// back round its corners (the user, 2026-11-28: no spikes, a rounded metal bumper). In the body's
// frame (rover/mesh.ts P()): the team's colour in `t`, the rest in `o`.
import type { Vec3 } from '../mesh';
import { LINK, P, loft, panel, rod, section } from '../rover/mesh';
import { BRUSHED, BUMPER, DARK, IRON, PAINT, STEEL } from './constants';
import { top } from './hull';

/** A box on the bonnet from `a0` back to `a1`, `w` half wide, `h` over the bonnet. */
const hump = (
  to: number[],
  rgb: number[],
  x: number,
  w: number,
  h: number,
  a0: number,
  a1: number,
) => {
  const at = (a: number, lift: number): Vec3[] =>
    section(a, w * 0.8, top(a) + lift, w, top(a) - 0.04).map(([px, y, z]): Vec3 => [px + x, y, z]);
  loft(to, at(a0, h * 0.4), at(a1, h), [rgb], DARK, rgb);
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
  hump(t, PAINT, 0, 0.2, 0.1, 1.8, 1.12);
  for (const s of [-1, 1]) {
    hump(o, BRUSHED, s * 0.46, 0.12, 0.17, 1.55, 1.12);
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
    const x = -0.4 + (0.8 * k) / (n - 1);
    rod(o, LINK, P(x, -0.34, 2.035), P(x, -0.13, 2.035), 0.02, STEEL);
  }
  if (!near) {
    return;
  }
  // The scoop's vents, dark slats across its sloping top.
  for (const a of [1.7, 1.56, 1.42, 1.28]) {
    const y = top(a) + 0.04 + (0.06 * (1.8 - a)) / 0.68;
    panel(
      o,
      [
        P(-0.12, y + 0.005, a),
        P(0.12, y + 0.005, a),
        P(0.12, y + 0.01, a - 0.06),
        P(-0.12, y + 0.01, a - 0.06),
      ],
      DARK,
      [0, 1, 0],
    );
  }
};
