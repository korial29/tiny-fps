import { TAU } from '../../../shared/physics';
import type { Vec3 } from '../../mesh';
import { GREY, LIGHT, PALE, ROOF, topAt } from '../constants';
import { loft, pow, quad } from '../maths';

/** Builds the roof block on the crown and the panel on its front, `plate` points round, into `out`. */
export const roofPart = (plate: number, out: number[]) => {
  // The roof block: rings across it along z, each from its feet sunk in the shell to its flat top.
  const { w, h } = ROOF;
  const [za, zb] = ROOF.z;
  const zOf = (s: number) => za + (zb - za) * s;
  // From the middle back it sinks into the shell (the user: fading into the mass at the back):
  // its height falls under the surface and its top bends to the shell's curve.
  const fade = (s: number) => (s < 0.4 ? 1 : (1 + Math.cos((Math.PI * (s - 0.4)) / 0.6)) / 2);
  const tall = (s: number) => h * (fade(s) * 1.15 - 0.15);
  const ring = (t: number, s: number): Vec3 => {
    const z = zOf(s);
    const th = t * TAU;
    const x = w * pow(Math.cos(th), 2 / 6);
    const f = fade(s);
    const yb = topAt(x, z) - 0.01;
    const yt = topAt(0, z) * f + topAt(x, z) * (1 - f) + tall(s);
    return [x, yb + ((yt - yb) * (1 + pow(Math.sin(th), 2 / 6))) / 2, z];
  };
  loft(
    ring,
    s => [0, topAt(0, zOf(s)) + tall(s) / 2 - 0.005, zOf(s)],
    plate,
    Array.from({ length: 25 }, (_, i) => i / 24),
    [
      [0, topAt(0, za) + h / 2, za - 0.002],
      [0, topAt(0, zb) - 0.006, zb + 0.001],
    ],
    PALE,
    out,
  );
  // The panel on its front face: a pale bar in a row of segments, a hair in front of it.
  const [y0, y1] = [topAt(0, za) + 0.003, topAt(0, za) + h - 0.004];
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
  bar(-w * 0.8, w * 0.8, za - 0.0035, LIGHT);
  for (let k = 1; k <= ROOF.slats; k++) {
    const x = -w * 0.8 + (k * 1.6 * w) / (ROOF.slats + 1);
    bar(x - 0.0012, x + 0.0012, za - 0.0042, GREY);
  }
};
