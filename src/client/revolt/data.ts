// The insurgent city's lights (client/revolt/), drawn only: what stands is in shared/revolt/data.ts.
import { RELAYS } from '../../shared/revolt/data';
import type { LampAt } from '../fort/data';
import type { Vec3 } from '../mesh';

const [N, S, W, E] = [0, Math.PI, Math.PI / 2, -Math.PI / 2];

/** The lamps: along the streets to each relay, one over each; the rebels' dens and the back lanes stay dark. */
export const LAMPS: LampAt[] = [
  // The garrison's gate, outside and in.
  { at: [4, 4.9, 28.6], yaw: N },
  { at: [-6, 3.7, 30.8], yaw: S },
  // The south street's corners and the square.
  { at: [-5, 3.6, 20], yaw: S },
  { at: [8, 3.6, 13.5], yaw: N },
  { at: [-12, 4.6, -3], yaw: E },
  { at: [12, 4.6, -3], yaw: W },
  { at: [-4.5, 4.6, -6], yaw: S },
  { at: [4.5, 4.6, -6], yaw: S },
  // West: the lane, the stairs, the court.
  { at: [-25, 4.8, -2], yaw: W },
  { at: [-28, 5, 9], yaw: E },
  { at: [-36, 5.6, 7], yaw: N },
  { at: [-35, 5.6, -5], yaw: S },
  { at: [-26, 4.6, -19.5], yaw: S },
  // North: the market's street, its aisles and its nave.
  { at: [-10, 7.2, -20], yaw: N },
  { at: [7, 5.4, -20], yaw: N },
  { at: [-9.5, 4.5, -32], room: true },
  { at: [9.5, 4.5, -34], room: true },
  { at: [-3.7, 5.9, -37.5], room: true },
  { at: [3.7, 5.9, -28], room: true },
  // The skylight's two sides, over the relay; the stalls' row by the street.
  { at: [-2.5, 5.9, -31.6], yaw: E },
  { at: [2.5, 5.9, -33.6], yaw: W },
  { at: [-9.5, 4.5, -27], room: true },
  { at: [9.5, 4.5, -28], room: true },
  // East: the site's two floors, its yard, the lanes.
  { at: [29, 6.9, -8], room: true },
  { at: [33, 3.3, -6], room: true },
  { at: [28, 3.3, 4], room: true },
  { at: [31, 6.9, -3], yaw: S },
  { at: [38, 6, 7.7], yaw: E },
  { at: [28, 4.6, 16], yaw: E },
  { at: [18.5, 5, -2], yaw: E },
  { at: [24, 5, -19.5], yaw: S },
];

/** The masts' red lights: over 1, the bloom picks them up. Half a side, and a bar down each mast's face. */
export const BEACON = { rgb: [3.2, 0.16, 0.1] as Vec3, half: 0.5, high: 0.9 };
export const BEACONS = RELAYS.map(({ mast: [x0, x1, , top, z0, z1] }): Vec3 => [
  (x0 + x1) / 2,
  top,
  (z0 + z1) / 2,
]);

/** A lit window on the houses round the city: its size, one in `of` lit, the metres between two and its light. */
export const WINDOW = { w: 0.9, h: 1.3, every: 3, of: 4, rgb: [0.9, 0.55, 0.2] as Vec3 };
