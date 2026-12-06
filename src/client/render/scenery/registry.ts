// The registered sceneries (maps/sceneries.ts) as the generic renderer reads them: which one
// draws a map, the GLSL they bring to each place of the scene's shader, their defines and their
// capabilities. No map is named here: a new map registers itself in maps/sceneries.ts.
import type { WorldDef } from '../../../shared/world';
import { SCENERIES } from '../../maps/sceneries';
import type { FragFold, FragHook, MapScenery, ShaderDef } from './types';

/** The scenery that draws the map `def`. */
export const sceneryFor = (def: Pick<WorldDef, 'scenery'>): MapScenery => {
  const s = SCENERIES.find(k => k.of(def));
  if (!s) {
    throw new Error(`No scenery draws the map's ${def.scenery}`);
  }
  return s;
};

/** Every scenery's GLSL at the place `h` of the scene's shader, in the registry's order. */
export const hook = (h: FragHook): string => SCENERIES.map(s => s.shader?.glsl?.[h] ?? '').join('');

/** The default GLSL `fallback` at the place `f`, wrapped by each scenery that wraps it there. */
export const fold = (f: FragFold, fallback: string): string =>
  SCENERIES.reduce((t, s) => s.shader?.folds?.[f]?.(t) ?? t, fallback);

/** The sceneries' defines for a program of the map `def`, before the program's others (`late`: after). */
export const definesOf = (def: ShaderDef, land: boolean, late = false): string =>
  SCENERIES.map(s => (late ? s.shader?.late : s.shader?.defines)?.(def, land) ?? '').join('');

/** A map with a globe in its sky, drawn by its own program (ORB). */
export const orbed = (def: ShaderDef): boolean => SCENERIES.some(s => !!s.shader?.orb?.(def));

/** A map whose ground takes footprints (createPrints). */
export const printed = (def: ShaderDef): boolean => SCENERIES.some(s => !!s.shader?.prints?.(def));

/** A map whose clear sky shows the stars. */
export const starry = (def: ShaderDef): boolean => SCENERIES.some(s => !!s.shader?.stars?.(def));
