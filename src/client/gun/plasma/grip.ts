// The plasma pistol's grip and its trigger (the user, 2026-12-06: the same gun, its grip and its
// details finer). Model space as sidearm.ts: the middle of the grip at the origin, x right, y up,
// the muzzle toward -z.
import type { Vec3 } from '../../mesh';
import type { Out } from '../../verts';
import { sgn, tube } from '../loft';
import type { Paint } from '../loft';
import { GLOW, shade } from '../paint';
import { chromed, gunmetal } from './paint';
import { face, prism } from './prism';
import {
  COLLAR,
  FACET,
  GRIP,
  GRIP_FAR,
  GRIP_FRONT,
  GRIP_SIDES,
  GRIP_UP,
  PANEL_LINE,
  PANEL_S,
  PANEL_U,
  POMMEL,
  POMMEL_CUT,
  STRIP_GLOW,
  TRIGGER,
} from './data';

// The names importers take from here.
export { GRIP, GRIP_FAR, GRIP_FRONT, GRIP_UP, TRIGGER } from './data';

/**
 * A ring of the grip: how far up it from the origin, its half width, how far its front stands
 * forward of the line up the grip and how far its back stands behind it.
 */
export type GripRing = [s: number, a: number, front: number, back: number];

/**
 * Point `k` of `n` round the grip's ring `r`, on the superellipse its numbers draw, FACET times
 * out: the facets' flats then lie about where the round grip was, for the hand that closes on it.
 */
const gripPoint = ([s, a, front, back]: GripRing, k: number, n: number): Vec3 => {
  const t = (k * Math.PI * 2) / n;
  const [c, w] = [sgn(Math.cos(t)) * FACET, sgn(Math.sin(t)) * FACET];
  const d = w * (w > 0 ? front : back);
  return [a * c, s * GRIP_UP[1] + d * GRIP_FRONT[1], -(s * GRIP_UP[0] + d * GRIP_FRONT[0])];
};
/** The ring `r` as the octagon of the grip's facets: flat front, back and flanks, chamfered between (the body's look). */
const octagon = (r: GripRing) =>
  Array.from({ length: GRIP_SIDES }, (_, k) => gripPoint(r, k + 0.5, GRIP_SIDES));
/** The point of the grip's line `s` up it. */
const spine = (s: number): Vec3 => [0, s * GRIP_UP[1], -s * GRIP_UP[0]];

/**
 * The grip at a level of detail (0 far, 1 near), faceted as the body (the user, 2026-12-15): flat
 * faces, chamfered edges, its foot chamfered round the battery's mouth, its top sunk in the body;
 * near, an inset panel on each flank with a cyan line down it, and a chamfered collar where it
 * meets the body.
 */
export const grip = (out: number[], lod: number) => {
  const rings = lod ? GRIP : GRIP_FAR;
  const [s0, a0, f0, b0] = rings[0];
  const k = 1 - POMMEL_CUT;
  const all: GripRing[] = [[s0 - POMMEL, a0 * k, f0 * k, b0 * k], ...rings];
  prism(out, all.map(octagon), i => spine(all[i][0]), gunmetal(0.1), [true, false]);
  if (lod) {
    panels(out);
    const [s, a, f, b] = COLLAR.at;
    const ring = (d: number, g: number): GripRing => [s + d, a * g, f * g, b * g];
    prism(
      out,
      [
        ring(-COLLAR.h, 1),
        ring(-COLLAR.h + COLLAR.bevel, COLLAR.out),
        ring(COLLAR.h, COLLAR.out),
      ].map(octagon),
      () => spine(s),
      chromed(0.1),
      [true, false],
    );
  }
};

/** The flanks' inset panels and the cyan line down their middle, near: on the grip's flat flanks. */
const panels = (out: number[]) => {
  const rings = GRIP.filter(r => r[0] >= PANEL_S[0] && r[0] <= PANEL_S[1]);
  // The flank's flat between the octagon's corners round its side, `u` of the way from its back.
  const flankAt = (r: GripRing, x: number, u: number, d: number): Vec3 => {
    const o = octagon(r);
    const [p, q] = x > 0 ? [o[GRIP_SIDES - 1], o[0]] : [o[GRIP_SIDES / 2 - 1], o[GRIP_SIDES / 2]];
    const [back, front] = x > 0 ? [p, q] : [q, p];
    return [0, 1, 2].map(i => back[i] + (front[i] - back[i]) * u + (i ? 0 : x * d)) as Vec3;
  };
  for (const x of [-1, 1]) {
    rings.slice(1).forEach((r1, i) => {
      const r0 = rings[i];
      const band = (u0: number, u1: number, d: number, paint: Paint) =>
        face(
          out,
          [
            flankAt(r0, x, u0, d),
            flankAt(r0, x, u1, d),
            flankAt(r1, x, u1, d),
            flankAt(r1, x, u0, d),
          ],
          [x, 0, 0],
          paint,
        );
      band(PANEL_U[0], PANEL_U[1], 0.00015, inset);
      band(0.5 - PANEL_LINE, 0.5 + PANEL_LINE, 0.0003, line);
    });
  }
};

/** The dark violet of the grip's inset panels, and the cyan of its line, under the emitter's. */
const inset = shade([0.03, 0.01, 0.07], [0.09, 0.03, 0.18]);
const line: Paint = () => [GLOW[0] * STRIP_GLOW, GLOW[1] * STRIP_GLOW, -2, GLOW[2] * STRIP_GLOW];

/** Appends the trigger (TRIGGER), closed at its tip, in dark violet. */
export const trigger = (out: Out, lod: number) => {
  const [f, y] = TRIGGER[TRIGGER.length - 1];
  tube(out, [...TRIGGER, [f - 0.0015, y - 0.0006, 0, 0]], lod ? 6 : 4, gunmetal(0.3));
};
