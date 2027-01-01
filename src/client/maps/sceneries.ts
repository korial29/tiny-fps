// Every kind of scenery the renderer draws, the one place a new map registers its own
// (render/scenery/types.ts MapScenery): the generic renderer reads them in this order, which is
// also the order of their GLSL at each place of the scene's shader and of their defines.
import { CAVES_SCENERY } from '../caves/scenery';
import { CITY_SCENERY } from '../city/scenery';
import { FORT_SCENERY } from '../fort/scenery';
import { BEACH_SCENERY } from '../landfall/scenery';
import { MOON_SCENERY } from '../moonscape/scenery';
import { PALACE_SCENERY } from '../palace/scenery';
import type { MapScenery } from '../render/scenery/types';
import { REVOLT_SCENERY } from '../revolt/scenery';
import { SERAPH_SCENERY } from '../seraph-sky/scenery';

export const SCENERIES: readonly MapScenery[] = [
  MOON_SCENERY,
  SERAPH_SCENERY,
  BEACH_SCENERY,
  PALACE_SCENERY,
  FORT_SCENERY,
  CAVES_SCENERY,
  REVOLT_SCENERY,
  CITY_SCENERY,
];
