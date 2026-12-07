import { TAU } from '../../../shared/physics';
import type { Vec3 } from '../../mesh';
import { GREY, LIGHT, PALE, ROOF, topAt } from '../constants';
import { loft, pow, quad } from '../maths';
import {
  PANEL_BOTTOM,
  PANEL_OUT,
  PANEL_SLAT,
  PANEL_SLAT_OUT,
  PANEL_TOP,
  PANEL_W,
  ROOF_BACK,
  ROOF_BACK_DOWN,
  ROOF_FEET,
  ROOF_FRONT,
  ROOF_FULL,
  ROOF_MID,
  ROOF_OVER,
  ROOF_RINGS,
  ROOF_ROUND,
  ROOF_SINK,
  ROOF_UNDER,
} from '../data';

/** Builds the roof block on the crown and the panel on its front, `plate` points round, into `out`. */
export const roofPart = (plate: number, out: number[]) => {
  // The roof block: rings across it along z, each from its feet sunk in the shell to its flat top.
  const { w, h } = ROOF;
  const [za, zb] = ROOF.z;
  const zOf = (s: number) => za + (zb - za) * s;
  // From the middle back it sinks into the shell (the user: fading into the mass at the back):
  // its height falls under the surface and its top bends to the shell's curve.
  const fade = (s: number) =>
    s < ROOF_FULL ? 1 : (1 + Math.cos((Math.PI * (s - ROOF_FULL)) / ROOF_SINK)) / 2;
  const tall = (s: number) => h * (fade(s) * ROOF_OVER - ROOF_UNDER);
  const ring = (t: number, s: number): Vec3 => {
    const z = zOf(s);
    const th = t * TAU;
    const x = w * pow(Math.cos(th), 2 / ROOF_ROUND);
    const f = fade(s);
    const yb = topAt(x, z) - ROOF_FEET;
    const yt = topAt(0, z) * f + topAt(x, z) * (1 - f) + tall(s);
    return [x, yb + ((yt - yb) * (1 + pow(Math.sin(th), 2 / ROOF_ROUND))) / 2, z];
  };
  loft(
    ring,
    s => [0, topAt(0, zOf(s)) + tall(s) / 2 - ROOF_MID, zOf(s)],
    plate,
    Array.from({ length: ROOF_RINGS + 1 }, (_, i) => i / ROOF_RINGS),
    [
      [0, topAt(0, za) + h / 2, za - ROOF_FRONT],
      [0, topAt(0, zb) - ROOF_BACK_DOWN, zb + ROOF_BACK],
    ],
    PALE,
    out,
  );
  // The panel on its front face: a pale bar in a row of segments, a hair in front of it.
  const [y0, y1] = [topAt(0, za) + PANEL_TOP, topAt(0, za) + h - PANEL_BOTTOM];
  const bar = (x0: number, x1: number, z: number, col: number[]) =>
    quad(
      out,
      [
        [x0, y0, z],
        [x1, y0, z],
        [x1, y1, z],
        [x0, y1, z],
      ],
      [0, 0, -1],
      col,
    );
  bar(-w * PANEL_W, w * PANEL_W, za - PANEL_OUT, LIGHT);
  for (let k = 1; k <= ROOF.slats; k++) {
    const x = -w * PANEL_W + (k * 2 * PANEL_W * w) / (ROOF.slats + 1);
    bar(x - PANEL_SLAT, x + PANEL_SLAT, za - PANEL_SLAT_OUT, GREY);
  }
};
