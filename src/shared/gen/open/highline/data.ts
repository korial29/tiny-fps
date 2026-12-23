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
/** The conquest's palettes an open map takes, the night's twice: Highline's light first; no smog, which hides the map from above. */
export const LOOKS: Palette[] = ['night', 'dusk', 'night', 'noon', 'dawn', 'overcast'].flatMap(n =>
  PALETTES.filter(p => p.name === n),
);

/** How much of a palette's haze is kept: the view from 45 m up looks across the whole map. */
export const HAZE = 0.5;
/** The raised decks' paint: the palette's high route's, so much of it over its trim. */
export const DECK_PAINT = 0.5;

/** How light the bare roof and the plazas are, of the palette's facades: under white the wide floors glare at night. */
export const [ROOF_TONE, PLAZA_TONE] = [0.72, 0.84];
/** The avenues' tint and the lawns'. */
export const ASPHALT: Vec3 = [0.34, 0.36, 0.41];
export const LAWN: Vec3 = [0.3, 0.42, 0.2];
