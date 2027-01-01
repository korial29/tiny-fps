// The insurgent city's lights (client/revolt/), drawn only: what stands is in shared/revolt/data.ts.
import type { LampAt } from '../fort/data';

const [N, S, W, E] = [0, Math.PI, Math.PI / 2, -Math.PI / 2];

/** The shopping street's lamps, whose lanterns are drawn with what holds them (street/). */
export const HELD: LampAt[] = [
  // West: the avenue's lamp posts (street/data.ts POSTS), the cinema's canopy, the shop, the relay's court.
  { at: [-34.8, 5.3, -16.6], low: 0.3 },
  { at: [-34.8, 5.3, 3.2], low: 0.3 },
  { at: [-27.7, 5.3, -8.9], low: 0.3 },
  { at: [-28.2, 5.3, 12.4], low: 0.3 },
  { at: [-17.2, 5.3, 24.3], low: 0.3 },
  { at: [-36.9, 3.5, -12.2], low: 0.3 },
  { at: [-22.2, 3, -3], low: 0.5 },
  { at: [-15, 3, -2.8], low: 0.5 },
  { at: [-40.4, 4.6, 5.8], yaw: N },
  // What the burning carcasses light round them (street/data.ts FIRES).
  { at: [-29.6, 2.6, -14.6], low: 0.3 },
  { at: [-33.9, 2.6, 20.4], low: 0.3 },
  { at: [-32.4, 2.1, 15.2], low: 0.3 },
];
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
  // North: the market's street, its aisles and its nave.
  { at: [-10, 7.2, -20], yaw: N },
  { at: [7, 5.4, -20], yaw: N },
  // Bare bulbs hung low, which light the canopy over them too; two at the skylight's sides, by the relay.
  { at: [-9.5, 4.5, -36], low: 1.2 },
  { at: [9.5, 4.5, -36], low: 1.2 },
  { at: [-9.5, 4.5, -28], low: 1.2 },
  { at: [9.5, 4.5, -28], low: 1.2 },
  { at: [-3, 5.9, -36.5], low: 2.2 },
  { at: [3, 5.9, -33], low: 2.2 },
  // East: the site's two floors, its yard, the lanes.
  { at: [29, 6.9, -8], room: true },
  { at: [33, 3.3, -6], room: true },
  { at: [28, 3.3, 4], room: true },
  { at: [33, 6.9, -3], yaw: S },
  { at: [38, 6, 7.7], yaw: E },
  { at: [28, 4.6, 16], yaw: E },
  { at: [18.5, 5, -2], yaw: E },
  { at: [24, 5, -19.5], yaw: S },
];

/** The dressing's tiles (render/detail/steps.ts): metres a tile spans, whole within `reach` of the eye, its bodies alone past it, at `end` at once. */
export const STEPS = { tile: 12, reach: 34, end: 34 };
