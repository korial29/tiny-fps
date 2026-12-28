// The evacuation ships' numbers (docs/CAVES.md, The way out; the user, 2026-12-29): a ship a faction, all three on
// the tactics' transport's place on the ground (shared/tactics/dropship/data.ts): its ramp, its bay's mouth, its
// footprint and height within a tenth. Metres; x right, y up, the nose toward -z, the soles on y = 0.
import { BAY_H, RAMP_L, RAMP_W, RAMP_Y, RAMP_Z } from '../../../shared/tactics/dropship/data';
import { GILT, MOTTLED, SHINE } from '../../mesh';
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

export const KRIGARE = {
  timber: { rgb: [0.33, 0.215, 0.135] },
  oak: { rgb: [0.205, 0.13, 0.085] },
  iron: { rgb: [0.215, 0.21, 0.21] },
  /** The bands, the rims and the rivets, worn bright. */
  steel: { rgb: [0.36, 0.35, 0.34] },
  soot: { rgb: [0.055, 0.05, 0.05] },
  red: { rgb: [0.46, 0.09, 0.06] },
  hide: { rgb: [0.5, 0.39, 0.27] },
  horn: { rgb: [0.72, 0.64, 0.5] },
  ember: { rgb: [2, 0.62, 0.14], l: -2 },
  eye: { rgb: [2.2, 0.16, 0.08], l: -2 },
} as const satisfies Record<string, Coat>;

export const HYOKO = {
  lacquer: { rgb: [0.075, 0.08, 0.115], l: MOTTLED },
  /** The walls over the waist, oiled wood: under the sun a lacquer this flat is one white glare. */
  ebony: { rgb: [0.085, 0.085, 0.11] },
  /** The roof's tiles, a tone over the lacquer. */
  tile: { rgb: [0.13, 0.15, 0.2], l: MOTTLED },
  red: { rgb: [0.56, 0.1, 0.055] },
  gold: { rgb: [0.5, 0.33, 0.1], l: GILT },
  timber: { rgb: [0.24, 0.15, 0.1] },
  paper: { rgb: [0.52, 0.37, 0.2], l: -2 },
  straw: { rgb: [0.56, 0.5, 0.32] },
  ivory: { rgb: [0.8, 0.77, 0.7] },
  glass: { rgb: [0.06, 0.09, 0.12], l: SHINE },
  dark: { rgb: [0.04, 0.04, 0.05] },
} as const satisfies Record<string, Coat>;
