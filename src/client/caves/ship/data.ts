// The evacuation ships' numbers (docs/CAVES.md, The way out; the user, 2026-12-29): a ship a faction, all three on
// the tactics' transport's place on the ground (shared/tactics/dropship/data.ts): its ramp, its bay's mouth, its
// footprint and height within a tenth. Metres; x right, y up, the nose toward -z, the soles on y = 0.
import { BAY_H, RAMP_L, RAMP_W, RAMP_Y, RAMP_Z } from '../../../shared/tactics/dropship/data';
import type { Coat } from './kit';

/** The ramp all three share: its hinge (y, z), its width, its length, and how steep it lies, radians. */
export const RAMP = {
  y: RAMP_Y,
  z: RAMP_Z,
  w: RAMP_W,
  l: RAMP_L,
  slope: Math.asin(RAMP_Y / RAMP_L),
} as const;
/** The bay's mouth: half its width, its top. */
export const MOUTH = [RAMP_W / 2, RAMP_Y + BAY_H] as const;

/** The inside: half its width, its floor, where its walls lean in, its ceiling and half its width, a bay's length. */
export const CABIN = { x: 1.23, y: 1.04, lean: 2.5, top: 2.96, in: 0.85, bay: 0.92 } as const;

export const TERRAN = {
  floor: { rgb: [0.24, 0.25, 0.26] },
  wall: { rgb: [0.38, 0.4, 0.42] },
  rib: { rgb: [0.52, 0.54, 0.56] },
  seat: { rgb: [0.2, 0.25, 0.17] },
  strap: { rgb: [0.62, 0.3, 0.08] },
  frame: { rgb: [0.62, 0.63, 0.65] },
  dark: { rgb: [0.06, 0.06, 0.065] },
} as const satisfies Record<string, Coat>;

/** The Krigare's bay: black iron, worn where they pass, seats of cracked rubber, red harnesses. */
export const KRIGARE = {
  floor: { rgb: [0.15, 0.145, 0.142] },
  wall: { rgb: [0.21, 0.203, 0.2] },
  rib: { rgb: [0.4, 0.385, 0.365] },
  seat: { rgb: [0.1, 0.092, 0.088] },
  strap: { rgb: [0.44, 0.07, 0.045] },
  frame: { rgb: [0.42, 0.405, 0.385] },
  door: { rgb: [0.24, 0.232, 0.228] },
} as const satisfies Record<string, Coat>;

/** The Hyoko's bay: cold white walls on a dark deck, slate seats, vermilion harnesses. */
export const HYOKO = {
  floor: { rgb: [0.12, 0.14, 0.2] },
  wall: { rgb: [0.36, 0.41, 0.5] },
  rib: { rgb: [0.6, 0.66, 0.76] },
  seat: { rgb: [0.07, 0.085, 0.135] },
  strap: { rgb: [0.6, 0.09, 0.045] },
  frame: { rgb: [0.62, 0.68, 0.78] },
  door: { rgb: [0.12, 0.145, 0.21] },
} as const satisfies Record<string, Coat>;
