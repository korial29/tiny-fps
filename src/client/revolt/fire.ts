// The city's fires (street/data.ts FIRES): columns of smoke and the flames at their feet, in the balls of
// Landfall's plume (landfall/smoke.ts, water.ts PLUME), drawn blended after the sky. Built once; the shader
// makes them move.
import { clamp } from '../../shared/maths/clamp';
import { LEAN } from '../landfall/data';
import { ball } from '../landfall/smoke';
import { FIRES } from './street/data';

/** The least metres between two balls of a column, and a fire's flames. */
const GAP = 0.45;
const FLAMES = 9;

export const fires = (): number[] => {
  const o: number[] = [];
  FIRES.forEach(([x, y, z, tall, r0, r1, k], id) => {
    for (let h = 0.5 * k; h < tall;) {
      const t = h / tall;
      const r = r0 + (r1 - r0) * t ** 0.8;
      const [dx, dz] = [Math.sin(id + h * 1.7), Math.cos(id * 2 + h * 2.3)];
      ball(
        o,
        [x + LEAN * 0.5 * tall * t ** 1.6 + 0.25 * r * dx, y + h, z + 0.25 * r * dz],
        r,
        r,
        v => clamp((v - y) / tall),
        id,
        0,
      );
      h += Math.max(0.8 * r, GAP);
    }
    for (let j = 0; j < FLAMES; j++) {
      // Tongues of every height, the tallest in the middle.
      const [a, far] = [id + j * 2.4, Math.sqrt(j / FLAMES)];
      const tip = (1.9 - 1.1 * far + 0.35 * Math.sin(j * 5 + id)) * k;
      ball(
        o,
        [x + 1.15 * k * far * Math.cos(a), y + 0.35 * tip, z + 1.15 * k * far * Math.sin(a)],
        0.25 * k,
        0.5 * tip,
        v => (v - y) / tip + 0.1,
        id + j,
        1,
      );
    }
  });
  return o;
};
