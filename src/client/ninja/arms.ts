// The ninja's own weapons (the user, 2026-11-30): the shuriken, the yumi and its arrow (the
// kusarigama is in kusarigama/, the bombs in bomb/). All of them are round: lathed profiles,
// capsules and rings, no box (the user: avoid squares and cubes). Each is built in its own frame,
// model space as place() takes it (x right, y up, -z forward), its grip at the origin, once per
// level of detail (0 far, 1 near, 2 in hand).
import { TAU } from '../../shared/physics';
import { SHINE, basis, place, solid } from '../mesh';
import { once } from '../shape/cache';
import type { Lod } from '../shape/cache';
import { layer } from '../shape/emit';
import { ring } from '../shape/lathe';
import { NINJA_IRON, NINJA_STEEL } from './parts';

export { BAMBOO, CORD, FEATHER, LACQUER, NINJA_IRON, NINJA_STEEL } from './parts';
export * from './bow';

/**
 * A shuriken lying flat (its face up, +y), 13 cm across: four leaf-shaped points swept a little
 * round a ring with a hole, in polished steel, the ring in dark iron.
 */
export const shuriken = (lod: Lod): number[] =>
  once(`shuriken ${lod}`, () => {
    const out: number[] = [];
    // The ring: its axis up.
    ring(out, 0.016, 0.006, lod, [0, 0, 0], basis(0, Math.PI / 2), NINJA_IRON, SHINE);
    for (let k = 0; k < 4; k++) {
      // Each point a flattened cone out from the ring, swept 12° off the radius.
      const yaw = (k * TAU) / 4;
      const from = out.length;
      place(
        out,
        solid(lod, 0.05, [0.017, 0.013, 0.006, 0], [1, 0]),
        [Math.sin(yaw) * -0.014, 0, Math.cos(yaw) * -0.014],
        basis(yaw + 0.21, 0),
        [0, 0, 0],
        [1, 0.16, 1],
        NINJA_STEEL,
      );
      layer(out, from, SHINE);
    }
    return out;
  });
