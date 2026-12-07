// Tranquility's layout (moon.ts builds the map from it): red's landing pads and masts, the flag's
// dais, the spawns, the racks, the packs, the rovers and the boulders, blue's their mirrors. The
// craters, mounds and stones of the ground are in sites.ts, the rift's cracks in cracks.ts.
// No DOM, no Node API.
import { STEP_H } from '../constants/core';
import type { Vec3 } from './boxes';

/**
 * The west long jump: the rille is 16 m wide, the spurs of the lip leave this much open. At half
 * gravity (GRAVITY 20 becomes 10) a jump of 7 m/s rises 2.45 m and hangs 1.4 s: a run flies 8.4 m,
 * a sprint 12.6 m, a dash adds about 1.2 m and more. At full gravity those are 4.2 and 6.3 m.
 */
export const WEST_GAP = 13.5;

/** The domes' centres, the landing pads (x, z, radius), the modules, the tubes and the masts (centres), red's then blue's: what the scenery draws on. */
/** Two a base (the user, 2026-11-20: a second ship a team), the second west of the first. */
export const PADS = [
  [40, 220, 13],
  [13.5, 220, 13],
];
/** By the tubes. The four at the pad's corners went (the user, 2026-11-14): a ship hit them for nothing. */
export const MASTS = [
  [106.2, 230.4],
  [103.2, 212.4],
];

/**
 * The flag's dais (the user, 2026-11-27, round on 2026-11-28): four round tiers of a step each
 * (STEP_H), their radii bottom first, round the flag at 2 m: the top takes the flag's whole reach,
 * the bottom leaves 1.1 m before the mezzanine's stairs. Each tier collides as crossed boxes (see
 * `tier()`); client/moonbase/dais.ts draws the true circles.
 */
export const DAIS = [4.3, 3.55, 2.8, 2.05];
export const DAIS_STEP = STEP_H;
/**
 * The crossed boxes of a tier, their half sides along x and z over its radius: corners every 10
 * degrees from 5 (45 among them, the box under the flag's reach), pushed out so the union is as
 * much out of the circle at a corner as it is in at the notch between two (4.7 % of the radius).
 * Written out, not computed: Math.cos is not the same on every engine and the room must agree.
 */
export const HALF = [
  [1.043, 0.091],
  [1.011, 0.271],
  [0.949, 0.442],
  [0.858, 0.6],
];
export const CORNERS = [...HALF, [0.74, 0.74], ...HALF.map(([h, d]) => [d, h]).reverse()];

/**
 * The sills under each mound's lip, their x from the mound's middle (each 2 m long, but the one
 * at -4, 8 m across the run-up): half a metre thick and as high as the ground behind it.
 */
export const SILLS = [-12, -10, -8, -6, -4, 4, 6, 8, 10];

/** Red's spawns behind the dome facing blue (yaw 0 looks toward -z): five in a row at z ROW[0], three in front at ROW[1]. */
export const FRONT = [56, 68, 80, 92, 104];
export const BACK = [62, 80, 98];
export const ROW = [271, 267];

/** Red's racks (blue's are their mirrors). */
export const RACKS: Record<'rack' | 'blade' | 'rifle' | 'rail' | 'flak' | 'rocket', Vec3> = {
  rack: [66, 0, 262],
  blade: [94, 0, 262],
  rifle: [145, 0, 191],
  rail: [43, 0, 158],
  // The flak shotgun's (the user, 2026-12-01) on the middle approach, before the bridge.
  flak: [80, 0, 156],
  // The rocket launcher's east of the bridge, across it from the rail gun's.
  rocket: [114, 0, 154],
};

/** Where the orbital station (station.ts) stands: over the rille, between the edge of space and the ceiling, x and its deck's height. */
export const STATION_AT = [80, 600];

/**
 * The few boulders left, red's (x, z, radius, height, seed): four in the arena's field, cover
 * between the base and the rille (the third stands where a sprint aslant would clear the rille by
 * the bridge's east end); two where the boulder field was; one by the west lane, one by the east.
 * None under 1.8 m: a low one would be walked over, and the pebbles do that.
 */
export const ROCKS = [
  [36, 156.5, 3.1, 3.45, 62],
  [72, 159.5, 1.86, 1.84, 63],
  [100, 167, 2.79, 2.99, 64],
  [128, 177.5, 3.41, 3.68, 65],
  [-50, 330, 3.6, 2.9, 100],
  [-64, 336, 2.4, 1.9, 101],
  [-14, 204, 2.4, 1.9, 110],
  [176, 212, 2.8, 2.3, 111],
];
