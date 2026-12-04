// The ninja's own weapons (the user, 2026-11-30): the shuriken, the yumi and its arrow, the
// kunai and the smoke bomb (the kusarigama is in kusarigama/). All of them are round: lathed profiles,
// capsules and rings, no box (the user: avoid squares and cubes). Each is built in its own frame,
// model space as place() takes it (x right, y up, -z forward), its grip at the origin, once per
// level of detail (0 far, 1 near, 2 in hand).
import { TAU } from '../../shared/physics';
import { GLOSS, SHINE, WEAVE, basis, place, solid } from '../mesh';
import { CORD, LACQUER, NINJA_IRON, NINJA_STEEL, lathe, layer, once, ring } from './parts';
import type { Lod } from './parts';

export { BAMBOO, CORD, FEATHER, LACQUER, NINJA_IRON, NINJA_STEEL } from './parts';
export type { Lod } from './parts';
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

/**
 * A kunai, 25 cm, pointing forward: a flat leaf of a blade, a bead of a guard, a cord-wrapped
 * grip with its turns, and a ring for a pommel.
 */
export const kunai = (lod: Lod): number[] =>
  once(`kunai ${lod}`, () => {
    const out: number[] = [];
    const level = basis(0, 0);
    // The blade, flat across: wide to its belly, to a point.
    lathe(
      out,
      [
        [0, -0.004],
        [0.009, 0],
        [0.019, 0.03],
        [0.021, 0.055],
        [0.013, 0.1],
        [0, 0.135],
      ],
      lod,
      [0, 0, -0.06],
      NINJA_STEEL,
      SHINE,
      level,
      [1, 0.22, 1],
    );
    // The guard: a round bead.
    lathe(
      out,
      [
        [0, 0],
        [0.012, 0.002],
        [0.014, 0.008],
        [0.012, 0.014],
        [0, 0.016],
      ],
      lod,
      [0, 0, -0.045],
      NINJA_IRON,
      SHINE,
    );
    // The grip, wrapped in cord: a turn every 1.2 cm at close detail.
    const turns = lod == 2 ? 8 : lod == 1 ? 4 : 0;
    const grip: [number, number][] = [[0, 0]];
    for (let i = 0; i <= turns; i++) {
      const z = (0.095 * i) / Math.max(turns, 1);
      grip.push(
        [0.0095, z],
        ...(i < turns ? [[0.011, z + 0.095 / turns / 2] as [number, number]] : []),
      );
    }
    grip.push([0, 0.095]);
    lathe(out, grip, lod, [0, 0, 0.05], CORD, WEAVE);
    // The pommel's ring, upright, behind the grip.
    ring(out, 0.016, 0.0035, lod, [0, 0, 0.07], basis(Math.PI / 2, 0), NINJA_IRON, SHINE);
    return out;
  });

/** A smoke bomb: a round shell of dark clay, a lacquered band and a short fuse. */
export const smokeBomb = (lod: Lod): number[] =>
  once(`smoke ${lod}`, () => {
    const out: number[] = [];
    // The shell: a sphere lathed about its upright axis, a little flattened, finer than the
    // level's own sides (the user: round, not faceted).
    const n = 4 + 3 * lod;
    const shell = Array.from({ length: n + 1 }, (_, i): [number, number] => {
      const a = (i * Math.PI) / n;
      return [0.04 * Math.sin(a), 0.037 * (1 - Math.cos(a))];
    });
    lathe(out, shell, lod, [0, -0.037, 0], NINJA_IRON, -1, basis(0, Math.PI / 2), 1, 2 + 3 * lod);
    // A lacquered band round its middle, and a collar where the fuse goes in.
    ring(out, 0.0395, 0.004, lod, [0, 0, 0], basis(0, Math.PI / 2), LACQUER, GLOSS);
    ring(out, 0.008, 0.004, lod, [0, 0.036, 0], basis(0, Math.PI / 2), LACQUER, GLOSS);
    // The fuse: a short cord, rounded at its end, leaning a little.
    const from = out.length;
    place(
      out,
      solid(lod, 0.028, [0.0035, 0.003], [0, 1]),
      [0, 0.036, 0],
      basis(0, 1.35),
      [0, 0, 0],
      1,
      CORD,
    );
    layer(out, from, WEAVE);
    return out;
  });
