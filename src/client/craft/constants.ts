import { SHIP, WING } from '../../shared/ship/constants';
import { SHINE } from '../mesh';
import type { Vec3 } from '../mesh';

export const WHITE = [0.8, 0.81, 0.84];
export const PALE = [0.66, 0.67, 0.71];
export const GREY = [0.46, 0.48, 0.52];
export const LINE = [0.3, 0.31, 0.34];
export const DARK = [0.08, 0.085, 0.1];
export const FRAME = [0.17, 0.18, 0.2];
export const GUNMETAL = [0.2, 0.21, 0.24, SHINE];
export const COPPER = [0.55, 0.33, 0.18, SHINE];
/** The circuits' tracks: grey, discreet on the white hull and the pale wings. */
export const TRACK = [0.52, 0.53, 0.57];
export const FLAME = [1, 0.55, 0.2];
export const CORE = [0.55, 0.8, 1];
export const TEAM = [1, 1, 1];
/** The canopy's panes near by: see-through (the smoke's layer: a grey, its opacity, the layer, its blue), the pilot behind them. */
export const PANE = [0.05, 0.95, 0.13];
/** Far away: dark polished glass, nothing behind it. */
export const GLASS = [0.05, 0.09, 0.14, SHINE];

/**
 * The ship's lines, metres ahead of the centre: the nose's tip and where its sensor starts, the
 * foot of the windscreen (the nose ends there), the canopy's two arches, where the spine ends, and
 * the tail.
 */
export const HULL = {
  TIP: 7.7,
  SENSOR: 7.15,
  SCREEN: 1.5,
  ARCH: [0.35, -1.3],
  SPINE: -3.3,
  TAIL: -6.5,
};
/** The canopy's roof at its two arches: half its width and its height. */
export const ROOF = [
  [0.3, 1.2],
  [0.34, 1.25],
];
/** The hull across, from the tail to the tip: metres ahead, half the width, the top and the keel. */
export const STATIONS = [
  [HULL.TAIL, 0.5, 0.36, -0.34],
  [-5.2, 1, 0.62, -0.74],
  [HULL.ARCH[1], 1.1, 0.62, -0.9],
  [HULL.SCREEN, 0.95, 0.6, -0.86],
  [HULL.SENSOR, 0.3, 0.12, -0.42],
  [HULL.TIP, 0.2, 0.04, -0.35],
];
/** The top's flat is this share of the width: the cockpit opens in it. */
export const FLAT = 0.6;

/** An engine against each flank of the hull: right of the centre, above it, and its intake's lip and its nozzle ahead of it. */
export const ENGINE = { X: 1.55, Y: 0.3, R: 0.56, LIP: -1.3, NOZZLE: -6.3 };
/** The engines' nozzles: right of the centre, above it, ahead of it. */
export const NOZZLES: Vec3[] = [-1, 1].map(s => [s * ENGINE.X, ENGINE.Y, ENGINE.NOZZLE]);
/** A wing's sections (ship.ts's: the wings collide as they are drawn). */
export { WING };
/** The feet of the three legs it stands on: right of the centre, under it, ahead of it. */
export const FEET: Vec3[] = [
  [0, -SHIP.DROP, 3.4],
  [-1.9, -SHIP.DROP, -3.7],
  [1.9, -SHIP.DROP, -3.7],
];
/** Where each leg hangs from, and where its foot lies folded. */
export const HIPS: Vec3[] = [
  [0, -0.55, 3.1],
  [-1.6, -0.08, -3.5],
  [1.6, -0.08, -3.5],
];
export const STOWED: Vec3[] = [
  [0, -0.5, 2.1],
  [-1.6, -0.06, -4.6],
  [1.6, -0.06, -4.6],
];
/** The navigation lights: red on the port tip, green on the starboard one, a strobe on the spine. */
export const LIGHTS: Vec3[] = [
  [-6.4, -0.74, -5.5],
  [6.4, -0.74, -5.5],
  [0, 0.82, -3.1],
];
/** The vertices a ship takes at most, legs down and everything aboard, by level of detail (0 far to 2 near). */
export const BUDGET = [1400, 2400, 5000];

/** The ship's own frame for place(): model space as it is. */
export const SELF: Vec3[] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, -1],
];
export const O: Vec3 = [0, 0, 0];
