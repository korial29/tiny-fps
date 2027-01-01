// The sheets strung across the west court's street in capture the flag, as a town under snipers hides its crossings:
// household cloth, each its own, sewn together and tied by the corners to a rope between two lamps. What stops a body
// and a shot: shared/revolt/bases.ts.
import { ROPE, SHEETS, ropeX } from '../../../shared/revolt/bases';
import type { Vec3 } from '../../mesh';
import { tube } from '../../shape/rounded';
import { rod } from '../../yard/kit';
import { blend, clamp01, mottle, paint, scale } from '../kit';
import type { Rgb, Site } from '../kit';
import { drape } from '../props';
import { LINEN } from './data';

/** How far the rope hangs at `z` under its ends, and the cloth's top between two of its ties. */
const sag = (z: number) => {
  const t = (z - ROPE.a[1]) / (ROPE.b[1] - ROPE.a[1]);
  return 0.26 * 4 * t * (1 - t);
};

export const sheets = (s: Site) => {
  const line = (z: number): Vec3 => [ropeX(z), ROPE.y + 0.14 - sag(z), z];
  const n = s.coarse ? 6 : 24;
  const [z0, z1] = [ROPE.a[1], ROPE.b[1]];
  tube(
    paint(s.out, [0.2, 0.17, 0.12]),
    Array.from({ length: n + 1 }, (_, i) => line(z0 + ((z1 - z0) * i) / n)),
    0.014,
    s.coarse ? 3 : 6,
  );
  SHEETS.forEach(([a, b, foot], k) => {
    const { rgb, stripe, per } = LINEN[k];
    const ties = 4;
    const p = (u: number, v: number): Vec3 => {
      const z = a + (b - a) * u;
      const top = line(z)[1] - 0.02 - 0.06 * Math.sin(Math.PI * ((u * ties) % 1)) ** 2;
      // Its foot uneven, its folds deeper the lower, the whole of it blown a little to the street.
      const low = foot + 0.04 + 0.05 * Math.sin(u * 5.3 + k * 2.1);
      const fold = 0.032 * Math.sin(u * 21 + k * 1.7 + v) + 0.014 * Math.sin(u * 47 + k);
      return [
        ropeX(z) + (0.25 + 0.75 * v) * fold + 0.03 * Math.sin(Math.PI * v),
        top + (low - top) * v,
        z + 0.02 * v * Math.sin(k * 3 + v * 4),
      ];
    };
    const dye = ([x, y, z]: Vec3): Rgb => {
      const t = (z - a) / (b - a);
      const on = stripe && Math.abs((((z - a) / per) % 1) - 0.5) < 0.17;
      const base = on ? stripe : rgb;
      // Grey with smoke from the foot up, and stained.
      const soot = clamp01(0.55 - (y - foot) * 0.5) * 0.5 + 0.35 * mottle([x, y, z], 0.5, 90 + k);
      const hem = t < 0.025 || t > 0.975 || y < foot + 0.1 ? 0.8 : 1;
      return scale(blend(base, [0.1, 0.095, 0.085], clamp01(soot)), hem);
    };
    drape(paint(s.out, dye), s.coarse ? 6 : 22, s.coarse ? 2 : 6, p);
    if (!s.coarse) {
      // Its ties: a turn of cord round the rope.
      for (let i = 0; i <= ties; i++) {
        const [x, y, z] = line(a + ((b - a) * (i + (i ? (i === ties ? -0.06 : 0) : 0.06))) / ties);
        rod(
          paint(s.out, [0.26, 0.23, 0.17]),
          [x - 0.01, y - 0.05, z - 0.01],
          [x + 0.01, y + 0.024, z + 0.01],
          0.022,
          5,
        );
      }
    }
  });
};
