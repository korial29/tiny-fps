// The alien sidearm's numbers (sidearm.ts builds it from them): its marks, its body, its back,
// its strips, its emitter and its printed circuit.
import { SHINE } from '../../mesh';
import type { Vec3 } from '../../mesh';
import type { Station } from '../loft';

/**
 * The back of the body and the muzzle, the tip of the nose, in model space (the tail and the front of
 * the emitter): the line through them is the gun's long axis, the way it points and the way the
 * beam leaves. The grip's tilt: its lower end goes back by TILT[0] for each TILT[1] down.
 */
export const REAR: Vec3 = [0, 0.095, 0.06];
export const MUZZLE: Vec3 = [0, 0.075, -0.21];
/**
 * The Hunter's pistol's muzzle (pistol.ts): its barrel raised level with the screen on its back
 * (the user, 2026-11-28), as far forward. Its shots are seen to leave there.
 */
export const HUNTER_MUZZLE: Vec3 = [0, 0.105, -0.21];
export const TILT_RAKE = 0.4;
export const TILT = [Math.sin(TILT_RAKE), Math.cos(TILT_RAKE)];

// The side view, forward then up, in metres from the middle of the grip. The hand sits in the gap
// between the upper body and the lower shell, round the grip that joins them (plasma/grip.ts).
// The upper body: a smooth bulb widest at the back and top, tapering to the muzzle. Its top climbs
// all the way back to the counter, the highest of the gun (the user, 2026-11-09: no dip before it).
export const BULB: Station[] = [
  [-0.063, 0.1, 0, 0],
  [-0.062, 0.098, 0.026, 0.016],
  [-0.055, 0.1, 0.04, 0.02],
  [-0.035, 0.103, 0.046, 0.038],
  [-0.005, 0.10175, 0.048, 0.03775],
  [0.035, 0.09775, 0.044, 0.03575],
  [0.08, 0.093, 0.036, 0.033],
  [0.12, 0.088, 0.028, 0.028],
  [0.16, 0.082, 0.021, 0.021],
  [0.19, 0.078, 0.015, 0.015],
  [0.205, 0.076, 0.01, 0.01],
  [0.208, 0.0755, 0, 0],
];
/**
 * The pistol's back (the user, 2026-11-09: like the rifle's counter, the top of the gun in one
 * piece, cut by a straight leaning face): the face through BACK, facing BACK_N (sidearm.ts), back and up toward
 * the player. The counter's support, a glossy black rounded trapezoid, sits on it (readout()).
 */
export const BACK: Vec3 = [0, 0.125, 0.04];
/** Glossy black, the cut face and the screen's support on it: [r, g, layer, b]. */
export const GLOSS = [0.012, 0.012, SHINE, 0.018];
/** The smooth outline over the cut: its middle up the face from BACK, its half width and half height, holding the cut's polygon. */
export const FACE = [-0.0145, 0.044, 0.0334];
/** Sides round the body and the hull, and round the small tubes (the emitter), far and near. */
export const SIDES_FAR = 8;
export const SMALL_FAR = 5;
export const SIDES_NEAR = 12;
export const SMALL_NEAR = 8;
/** Near, the body's sides round, so the cut of its back has a round edge; and the hull's. */
export const BULB_NEAR = 16;
export const HULL_SIDES_NEAR = 10;
/** The light strips' step along, far and near. */
export const STEP_FAR = 0.045;
export const STEP_NEAR = 0.025;
/** The bulb's strip: forward from and to, its height round the side, its widths. */
export const BULB_FROM = -0.052;
export const BULB_TO = 0.155;
export const BULB_AT = -0.06;
export const BULB_WIDE = 0.0078;
export const BULB_THIN = 0.003;
/**
 * The hull's strip along its curve, as the bulb's, narrowing to its tips with it: the line shows,
 * the slim dark crescent stays discreet (the user, 2026-12-06).
 */
export const HULL_FROM = -0.044;
export const HULL_TO = 0.205;
export const HULL_AT = 0.2;
export const HULL_WIDE = 0.0052;
export const HULL_THIN = 0.0022;
export const HULL_TAPER = 0.008;
/** The outline over the cut: how far out of it, and its points round. */
export const FACE_LIFT = 0.0002;
export const FACE_SIDES = 32;

/**
 * The pistol's printed circuit on each flank of its body, mirrored: runs of [forward, up round from
 * the side's middle] points (metres along the surface), a pad at each end. Above and under the
 * light strip, clear of the cut back.
 */
export const CIRCUIT = [
  [
    [0.0, 0.012],
    [0.05, 0.012],
    [0.058, 0.02],
    [0.11, 0.02],
  ],
  [
    [0.0, 0.02],
    [0.03, 0.02],
    [0.04, 0.03],
    [0.085, 0.03],
  ],
  [
    [0.0, 0.03],
    [0.02, 0.03],
    [0.03, 0.04],
    [0.06, 0.04],
  ],
  [
    [0.065, 0.011],
    [0.12, 0.011],
    [0.128, 0.017],
    [0.155, 0.017],
  ],
  [
    [0.095, 0.027],
    [0.125, 0.027],
  ],
  [
    [0.01, -0.012],
    [0.07, -0.012],
    [0.078, -0.02],
    [0.12, -0.02],
  ],
  [
    [0.03, -0.024],
    [0.062, -0.024],
  ],
  // Over the top, toward the middle line (which is some 6 cm round at the widest).
  [
    [0.0, 0.048],
    [0.035, 0.048],
    [0.042, 0.04],
    [0.075, 0.04],
  ],
  [
    [0.005, 0.057],
    [0.05, 0.057],
  ],
  [
    [0.06, 0.05],
    [0.09, 0.05],
    [0.095, 0.044],
  ],
];

/** How far the circuit stands out of the body, its runs' width, their pads' half size, and the longest piece along the surface. */
export const TRACE_LIFT = 0.0004;
export const TRACE_W = 0.0007;
export const PAD = 0.0014;
export const TRACE_PIECE = 0.03;
