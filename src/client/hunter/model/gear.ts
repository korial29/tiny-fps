import { SHINE, TWILL, aim, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { bronze, graphite, silver } from '../constants';
import { drawHarpoon } from '../harpoon/draw';
import { DISC_BLADE, alloy, rim } from './constants';
import type { Model } from './types';
import { limb, panel, part } from './surface';

export function harpoonHarness(m: Model) {
  part(m, 'Harpoon harness');
  // The single docking shoe remains on the back when the rifle is drawn.
  limb(m, [0, 1.34, 0.115], [0, 1.34, 0.211], [0.058, 0.05], graphite, 0.75, TWILL);
}

export function harpoon(m: Model) {
  const { lod } = m;
  part(m, 'Harpoon');
  drawHarpoon(m.out, lod, [-0.03, 1.12, 0.19], aim(unit([0.5, 0.866, 0]), [0, 0, 1]), 0.72, 0);
}

export function flyingDisc(m: Model) {
  const { lod } = m;
  part(m, 'Flying disc');
  // The throwing disc sits face out on the hip. Six swept blades grow
  // from separate bronze collars around a recessed steel boss.
  const discPoint = (r: number, angle: number, height: number): Vec3 => {
    const x = r * Math.cos(angle);
    return [
      -0.176 + 0.89 * x - 0.456 * height,
      0.988 + r * Math.sin(angle),
      -0.222 - 0.456 * x - 0.89 * height,
    ];
  };
  // The belt clip holds the hub clear of the hanging strips.
  limb(m, [-0.15, 0.995, -0.143], discPoint(0, 0, -0.008), [0.022, 0.025], graphite, 1, TWILL);
  const discSides = [12, 24, 36][lod];
  function discRing(inner: number, outer: number, low: number, high: number, tint: Vec3) {
    panel(
      m,
      (u, v) => discPoint(inner + (outer - inner) * v, 2 * Math.PI * u, low + (high - low) * v),
      discSides,
      1,
      tint,
      outer > inner,
      TWILL,
    );
  }
  discRing(0.047, 0.049, -0.009, 0.003, graphite);
  discRing(0.049, 0.039, 0.003, 0.011, alloy);
  discRing(0.039, 0.031, 0.011, 0.01, bronze);
  discRing(0.031, 0.025, 0.01, 0.004, graphite);
  discRing(0.025, 0.001, 0.004, 0.012, alloy);
  for (let j = 0; j < 6; j++) {
    const spoke = (j * Math.PI) / 3;
    function blade(u: number, across: number, height: number): Vec3 {
      const r = DISC_BLADE.root + DISC_BLADE.reach * u;
      const width = 0.015 * (1 - u) ** 0.85 + 0.00035;
      const a = spoke + 0.12 + DISC_BLADE.sweep * u ** DISC_BLADE.bend + (width * across) / r;
      return discPoint(r, a, height * (1 - u) + 0.003 * Math.sin(Math.PI * u));
    }
    const steps = DISC_BLADE.steps[lod];
    panel(m, (u, v) => blade(u, -1 + 1.38 * v, 0.001 + 0.008 * v), steps, 1, alloy, false, TWILL);
    panel(
      m,
      (u, v) => blade(u, 0.38 + 0.62 * v, 0.009 - 0.009 * v),
      steps,
      1,
      silver,
      false,
      SHINE,
    );
    panel(m, (u, v) => blade(u, 1 - 2 * v, -0.002), steps, 1, rim, false, TWILL);
    panel(
      m,
      (u, v) =>
        discPoint(
          0.043 + 0.014 * u,
          spoke + 0.12 + (v - 0.5) * 0.62,
          0.009 + 0.004 * Math.sin(Math.PI * u),
        ),
      2,
      2,
      bronze,
      false,
      TWILL,
    );
  }
}
