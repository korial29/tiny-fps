// The ambient tints of the fort's surfaces (Brush.tint), by night: shared by its brushes (layout.ts)
// and by what its chunk draws on textures (client/fort/).
import type { Vec3 } from './data';

export const TINT = {
  /** The curtain wall and the shelter: old concrete. */
  wall: [0.86, 0.88, 0.92] as Vec3,
  bunker: [0.66, 0.68, 0.7] as Vec3,
  /** The barracks' and the mess's brick, the officer's pale render. */
  brick: [0.98, 0.78, 0.66] as Vec3,
  render: [1.12, 1.06, 0.94] as Vec3,
  /** Sheet iron: the roofs, the radio building, the bridge. */
  iron: [0.62, 0.7, 0.72] as Vec3,
  /** The yard's worn ground, the earth outside, the rock. */
  yard: [0.8, 0.8, 0.82] as Vec3,
  earth: [0.6, 0.62, 0.52] as Vec3,
  rock: [0.8, 0.84, 0.92] as Vec3,
  /** Olive paint, a rust container, sacking, planks. */
  olive: [0.3, 0.36, 0.22] as Vec3,
  rust: [0.5, 0.24, 0.15] as Vec3,
  sack: [0.72, 0.62, 0.44] as Vec3,
  wood: [0.9, 0.8, 0.66] as Vec3,
  soot: [0.1, 0.11, 0.12] as Vec3,
  /** Rooms' floors. */
  room: [0.7, 0.62, 0.54] as Vec3,
};
