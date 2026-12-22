// Highline's own numbers on the open maps: its palettes, the height of its ground, its slabs and
// the places round a flag. No DOM, no Node API.
import { PALETTES } from '../../highline/data';
import type { Palette } from '../../highline/data';
import type { Vec3 } from '../types';

/** The ground level: Highline's lower roofs', above the towers near it. */
export const GROUND = 12;
/** A bridge's deck, thick, nothing under it. */
export const DECK = 0.9;
/** The solid under a ramp stops this far under the ground's level, no face of it in the slope's. */
export const UNDER = 0.03;
/** The parapets' foot under the floor, hidden in the slab. */
export const FOOT = 0.4;

/** The conquest's palettes an open map takes, the night's twice: Highline's light first; no smog, which hides the map from above. */
export const LOOKS: Palette[] = ['night', 'dusk', 'night', 'noon', 'dawn', 'overcast'].flatMap(n =>
  PALETTES.filter(p => p.name === n),
);

/** How much of a palette's haze is kept: the view from 45 m up looks across the whole map. */
export const HAZE = 0.5;
/** The raised decks' paint: the palette's high route's, so much of it over its trim. */
export const DECK_PAINT = 0.5;

/** Round a flag, for red (its back toward +z): the spawns' rows (z), their places across, the racks' row and places. */
export const SPAWN_ROWS = [9.5, 13];
export const SPAWN_X = [-12.25, -8.75, -5.25, -1.75, 1.75, 5.25, 8.75, 12.25];
export const RACK_Z = 5;
export const RACK_X = { rack: -3, blade: 3, rail: -7, rifle: 7, flak: -11, rocket: 11 } as const;
/** The wall in the team's colour behind its spawns: half its width, its height, thick. */
export const [BANNER, BANNER_H, BANNER_T] = [13, 3.2, 0.6];

/** Pick-ups a side, metres between any two, and the clear floor round one. */
export const [PACKS, AMMO, CELLS, VESTS] = [5, 4, 1, 1];
export const [ITEM_GAP, ITEM_CLEAR] = [14, 2];

/** How light the bare roof and the plazas are, of the palette's facades: under white the wide floors glare at night. */
export const [ROOF_TONE, PLAZA_TONE] = [0.72, 0.84];
/** The avenues' tint and the lawns'. */
export const ASPHALT: Vec3 = [0.34, 0.36, 0.41];
export const LAWN: Vec3 = [0.3, 0.42, 0.2];
