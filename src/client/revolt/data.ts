// The insurgent city's lights (client/revolt/), drawn only: what stands is in shared/revolt/data.ts.
import type { LampAt } from '../fort/data';
import type { Vec3 } from '../mesh';

const [N, S, W, E] = [0, Math.PI, Math.PI / 2, -Math.PI / 2];

/** A street lamp's light: over the whole width of its street. */
const STREET = { range: 13, color: [1.75, 1.16, 0.6] as Vec3 };
/** What a fire throws round it, a car's beams on the road, and the strength of a sign's own colour and of a lit window's. */
export const GLOW = {
  fire: { range: 8.5, color: [2.3, 0.9, 0.2] as Vec3, up: 1.5 },
  beam: { range: 6.5, color: [1, 1.05, 1.2] as Vec3, out: 1.5, up: 0.7 },
  sign: { range: 5.5, k: 0.55, out: 0.95, up: 2.7 },
  room: { range: 5.5, color: [0.95, 0.62, 0.3] as Vec3, out: 0.9, up: 1.9 },
};

/** The shopping street's lamps, whose lanterns are drawn with what holds them (street/). */
export const HELD: LampAt[] = [
  // West: the avenue's lamp posts (street/data.ts POSTS), the cinema's canopy, the shop, the relay's court.
  { at: [-34.8, 5.3, -16.6], low: 0.3, ...STREET },
  { at: [-34.8, 5.3, 3.2], low: 0.3, ...STREET },
  { at: [-27.7, 5.3, -8.9], low: 0.3, ...STREET },
  { at: [-28.2, 5.3, 12.4], low: 0.3, ...STREET },
  { at: [-17.2, 5.3, 24.3], low: 0.3, ...STREET },
  { at: [9.2, 5.3, 24.5], low: 0.3, ...STREET },
  { at: [-35.4, 5.3, -6.5], low: 0.3, ...STREET },
  { at: [-28.6, 5.3, 24.4], low: 0.3, ...STREET },
  { at: [21.4, 5.3, 24.4], low: 0.3, ...STREET },
  { at: [33.4, 5.3, 24.4], low: 0.3, ...STREET },
  // The square's two.
  { at: [-5.2, 5.3, 8.1], low: 0.3, ...STREET },
  { at: [5, 5.3, 1.3], low: 0.3, ...STREET },
  { at: [-36.9, 3.5, -12.2], low: 0.3 },
  { at: [-22.2, 3, -3], low: 0.5 },
  { at: [-15, 3, -2.8], low: 0.5 },
  // The leader's hall: its torchères and the lamp on its desk.
  { at: [-4.2, 2.9, -12.9], low: 0.3, range: 8, color: [1.5, 0.98, 0.45] },
  { at: [4.2, 2.9, -9.4], low: 0.3, range: 8, color: [1.5, 0.98, 0.45] },
  { at: [-4.2, 2.9, -16.4], low: 0.3, range: 7.5, color: [1.5, 0.98, 0.45] },
  { at: [4.2, 2.9, -12.9], low: 0.3, range: 8, color: [1.5, 0.98, 0.45] },
  { at: [1, 2.3, -16.9], low: 0.3, range: 6, color: [0.5, 1, 0.6] },
  { at: [-40.4, 4.6, 5.8], yaw: N },
];
/** The lamps: along the streets to each relay, one over each; the rebels' dens and the back lanes stay dark. */
export const LAMPS: LampAt[] = [
  // The garrison's gate, outside and in.
  { at: [5, 4.9, 28.6], yaw: N },
  { at: [-9, 3.9, 30.8], yaw: S },
  { at: [9.8, 3, 32], low: 0.5 },
  { at: [6, 4.4, 30.8], yaw: S },
  { at: [-9, 2.7, 38], yaw: E },
  { at: [1.5, 4.2, 43.8], yaw: N },
  // The south street's corners and the square.
  { at: [-5, 3.6, 20], yaw: S },
  { at: [11.6, 3.6, 13.5], yaw: N },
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
  // The builders' bulbs under the first floor, the digger's lamp, the hut's over the container.
  { at: [30.9, 3.2, 1.6], low: 0.7 },
  { at: [35.6, 3.2, -9.3], low: 0.7 },
  { at: [27.5, 3.2, -9.3], low: 0.7 },
  { at: [39.9, 2.08, 2.2], low: 0.01, range: 7, color: [1.5, 1.3, 0.95] },
  { at: [37, 2.9, 17], yaw: W, range: 7.5, color: [0.95, 0.66, 0.36] },
];

/**
 * The dressing's tiles (render/detail/steps.ts): metres a tile spans; whole within `reach` of the eye, in few
 * pieces past it. `end` is past the city: its `rough` shapes are in the shadow maps alone.
 */
export const STEPS = { tile: 12, reach: 17, end: 400 };
/** What is laid in one run: metres a block spans up to `low`, and the towers' over it; how far a run may reach. */
export const BLOCKS = { tile: 12, low: 8, high: 24, run: 30 };
/** How far in what hides is drawn: a house's trims and a tower's corners, each with the eye's `step` between two reckonings. */
export const SIGHT = { step: 0.3, house: 0.65, tower: 1.6 };
/** How many of its boxes its glass and steel mirror, the largest: 256 stand round every street. */
export const MIRRORS = 64;
