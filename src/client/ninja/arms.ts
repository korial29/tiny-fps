// The ninja's own weapons (the user, 2026-11-30): the shuriken, the yumi and its arrow, the
// bo-shuriken, the kunai and the smoke bomb. All of them are round: lathed profiles,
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

/** A bo-shuriken's length (m): its grip, where the fingers hold it, at the origin. */
export const SPIKE_LONG = 0.18;

/**
 * A bo-shuriken (the user, 2026-12-01, in place of a blowgun): an 18 cm spike of steel, round,
 * thickest past its middle and drawn to a needle point forward, its back third bound in cord with
 * a short red tuft.
 */
export const spike = (lod: Lod): number[] =>
  once(`spike ${lod}`, () => {
    const out: number[] = [];
    const back = 0.06;
    lathe(
      out,
      [
        [0, 0],
        [0.0032, 0.003],
        [0.0038, 0.06],
        [0.0046, 0.115],
        [0.0034, 0.15],
        [0, SPIKE_LONG],
      ],
      lod,
      [0, 0, back],
      NINJA_STEEL,
      SHINE,
      basis(0, 0),
      1,
      0,
    );
    lathe(
      out,
      [
        [0.0042, 0],
        [0.0052, 0.004],
        [0.0052, 0.046],
        [0.0042, 0.05],
      ],
      lod,
      [0, 0, back - 0.004],
      CORD,
      WEAVE,
      basis(0, 0),
      1,
      0,
    );
    lathe(
      out,
      [
        [0, -0.016],
        [0.0055, -0.003],
        [0.0025, 0.002],
      ],
      lod,
      [0, 0, back],
      LACQUER,
      -1,
      basis(0, 0),
      1,
      0,
    );
    return out;
  });

/** How far apart (rad) the bo-shuriken of a volley fan out in the hand. */
export const SPIKE_FAN = 0.2;

/** `n` bo-shuriken fanned in the hand plane from their grips, the middle one forward. */
export const spikes = (lod: Lod, n: number): number[] =>
  once(`spikes ${lod} ${n}`, () => {
    const out: number[] = [];
    for (let i = 0; i < n; i++) {
      const a = (i - (n - 1) / 2) * SPIKE_FAN;
      place(out, spike(lod), [0.006 * (i - (n - 1) / 2), 0.004 * i, 0], basis(a, 0), [0, 0, 0], 1);
    }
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
