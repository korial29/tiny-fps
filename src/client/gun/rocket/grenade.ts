// The launcher's grenade: a stubby steel can with rounded ends, two grooves and a lit red band.
import { section, skin } from '../../shape/sweep';
import type { Vec3 } from '../../mesh';
import type { Paint } from '../loft';
import { gunmetal, steel } from './paint';
import { GRENADE } from './data';

// The names importers take from here.
export { GRENADE } from './data';

const { r: R, long } = GRENADE;
const H = long / 2;
const lamp: Paint = () => [2.2, 0.16, -2, 0.06];
/** Its outline from the back forward: how far from the middle, the radius. */
const ROWS: [number, number, Paint][] = [
  [-H, 0, gunmetal],
  [-H, R * 0.62, gunmetal],
  [-H * 0.8, R, steel],
  [-H * 0.3, R, steel],
  [-H * 0.26, R * 0.9, lamp],
  [H * 0.02, R * 0.9, lamp],
  [H * 0.06, R, steel],
  [H * 0.75, R, gunmetal],
  [H, R * 0.6, gunmetal],
  [H, 0, gunmetal],
];
const [X, Y]: Vec3[] = [
  [1, 0, 0],
  [0, 1, 0],
];
const made: number[][] = [];
/** A grenade about its middle, its long axis along z. `lod` 1 near, 2 close. Made once a level. */
export const grenade = (lod: number): number[] => {
  if (!made[lod]) {
    const out: number[] = [];
    const n = lod > 1 ? 10 : 6;
    for (let i = 1; i < ROWS.length; i++) {
      const [a, b] = [ROWS[i - 1], ROWS[i]];
      skin(
        out,
        [b, a].map(([z, r]) => section([0, 0, z], X, Y, r, r, n)),
        a[2],
      );
    }
    made[lod] = out;
  }
  return made[lod];
};
