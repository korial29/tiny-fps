// The landing's seawall (docs/ASSAULT.md "The blockout"): a wave-return wall of concrete on its
// waving line (shared/beachhead/works.ts wallX()), its face curling out toward the sea under a
// rounded lip, broken by three gaps; each run ends in a round pier head at a gap, flush with the
// end of its collided boxes. A large surface: TEX.CONCRETE, darker where the sea wets its foot.
import { FRAME } from '../../shared/beachhead/frame';
import { WALL_RUNS, wallFoot, wallX } from '../../shared/beachhead/works';
import { basis, type Vec3 } from '../mesh';
import { lathe } from '../shape/lathe';
import { skin } from '../shape/sweep';
import { CONCRETE, PROFILE, WALL_END, WALL_RING } from './data';
import { concrete, repaint } from './paint';

/** A pier head's radius, past the wall's half thickness, and its profile up to its dome. */
const HEAD = 0.85;
const HEAD_PROFILE: [number, number][] = [
  [HEAD, -0.6],
  [HEAD, 2.7],
  [HEAD - 0.1, 2.95],
  [HEAD - 0.32, 3.1],
  [0.3, 3.17],
  [0, 3.19],
];

/** The seawall's runs and pier heads. */
export const seawall = (): number[] => {
  const o: number[] = [];
  const paint = concrete(CONCRETE.seawall, FRAME.sand + 0.2, 0.75, CONCRETE.wallPanel);
  const mid = (PROFILE[0][0] + PROFILE[PROFILE.length - 1][0]) / 2;
  for (const [z0, z1] of WALL_RUNS) {
    // A run's drawn ends a pier head's radius short of a gap, where the head stands.
    const [a, b] = [z0 > 0 ? z0 + HEAD : z0, z1 < FRAME.wide ? z1 - HEAD : z1];
    const n = Math.max(1, Math.round((b - a) / WALL_RING));
    const rings = Array.from({ length: n + 1 }, (_, k) => {
      const z = a + ((b - a) * k) / n;
      const [x, y] = [wallX(z), wallFoot(z)];
      return PROFILE.map(([px, py]): Vec3 => [x + px, y + py, z]);
    });
    skin(o, rings, paint, false);
    for (const z of [a, b]) {
      if (z > 0 && z < FRAME.wide && z !== z0 && z !== z1) {
        const from = o.length;
        lathe(
          o,
          HEAD_PROFILE,
          2,
          [wallX(z) + mid, wallFoot(z), z],
          [1, 1, 1],
          -1,
          basis(0, Math.PI / 2),
          1,
          WALL_END + 6,
        );
        repaint(o, from, paint);
      }
    }
  }
  return o;
};
