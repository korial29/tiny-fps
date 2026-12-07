import { TAU } from '../../../shared/physics';
import type { Vec3 } from '../../mesh';
import { COVER, SHELL, VISOR, WHITE } from '../constants';
import { band, inside, normal, pow, sheet, shellAt, uOf } from '../maths';
import type { Spot } from '../maths';
import type { Detail } from './types';
import { BEHIND_VISOR } from '../data';

/** Builds the shell with the triangles under the visor left out. */
export const shellPart = (D: Detail): number[] => {
  const [lon, lat] = D.shell;
  // The shell from its rim up to the crown, less what the visor hides.
  const a0 = Math.asin(pow((SHELL.rim - SHELL.c[1]) / SHELL.r[1], SHELL.e[1] / 2));
  const rows: Spot[][] = Array.from({ length: lat }, (_, r) => {
    const a = a0 + ((TAU / 4 - a0) * r) / lat;
    return Array.from({ length: lon }, (_, i) => {
      const p = shellAt(a, i / lon);
      return [p, normal(p)] as Spot;
    });
  });
  const crown: Spot = [
    [SHELL.c[0], SHELL.c[1] + SHELL.r[1], SHELL.c[2]],
    [0, 1, 0],
  ];
  const whole = sheet([...rows, [crown]], WHITE, -1);
  const shell: number[] = [];
  for (let i = 0; i < whole.length; i += 30) {
    // The triangles the visor and its rim cover all of: the others show round it, and none is
    // left just behind the visor to flicker through it.
    const hidden = [0, 10, 20].every(j => {
      const y = whole[i + j + 1];
      const u = uOf(whole.slice(i + j, i + j + 3) as Vec3);
      const m = band(u)[0];
      const near = (v: number, c: number) => v - Math.max(-COVER, Math.min(COVER, v - c));
      return whole[i + j + 2] < BEHIND_VISOR && inside(near(u, VISOR.c[0]), near(y, m), 1);
    });
    if (!hidden) {
      shell.push(...whole.slice(i, i + 30));
    }
  }
  return shell;
};
