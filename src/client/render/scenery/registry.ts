// The registered sceneries (maps/sceneries.ts) as the generic renderer reads them: which one
// draws a map; and what the map's chunk brings to the scene's shader (Decor.shader): its GLSL at
// each place, its defines and its capabilities. No map is named here: a new map registers itself
// in maps/sceneries.ts.
import type { WorldDef } from '../../../shared/world';
import { SCENERIES } from '../../maps/sceneries';
import type { Decor } from '../scene';
import type { FragFold, FragHook, MapScenery, ShaderDef } from './types';

/** The scenery that draws the map `def`. */
export const sceneryFor = (def: Pick<WorldDef, 'scenery'>): MapScenery => {
  const s = SCENERIES.find(k => k.of(def));
  if (!s) {
    throw new Error(`No scenery draws the map's ${def.scenery}`);
  }
  return s;
};

/** The GLSL of the map's chunk (Decor.shader of `d`) at the place `h` of the scene's shader. */
export const hook = (h: FragHook, d: Decor): string => d.shader?.glsl?.[h] ?? '';

/** The default GLSL `fallback` at the place `f`, wrapped by the map's chunk if it wraps it there (Decor.shader of `d`). */
export const fold = (f: FragFold, fallback: string, d: Decor): string =>
  d.shader?.folds?.[f]?.(fallback) ?? fallback;

/** The defines of the map's chunk (Decor.shader of `d`) for a program of the map `def`, before the program's others (`late`: after). */
export const definesOf = (def: ShaderDef, land: boolean, late: boolean, d: Decor): string =>
  (late ? d.shader?.late : d.shader?.defines)?.(def, land) ?? '';

/** A map with a globe in its sky, drawn by its own program (ORB). */
export const orbed = (def: ShaderDef, d: Decor): boolean => !!d.shader?.orb?.(def);

/** A map whose ground takes footprints (createPrints). */
export const printed = (def: ShaderDef, d: Decor): boolean => !!d.shader?.prints?.(def);

/** A map whose clear sky shows the stars. */
export const starry = (def: ShaderDef, d: Decor): boolean => !!d.shader?.stars?.(def);
