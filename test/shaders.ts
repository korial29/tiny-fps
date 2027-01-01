// The shader code each map's chunk brings (Decor.shader), for the tests that read a map's fragment
// shader without loading its whole chunk: what the map's decor() hands the renderer.
import type { WorldDef } from '../src/shared/world';
import { CAVES_SHADER } from '../src/client/caves/rock/glsl';
import { CITY_SHADER } from '../src/client/city/shader';
import { FORT_SHADER } from '../src/client/fort/search/glsl';
import { BEACH_SHADER } from '../src/client/landfall/shader';
import { MOON_SHADER } from '../src/client/moonscape/shader';
import { revoltShader } from '../src/client/revolt/shader';
import { REVOLT } from '../src/shared/revolt/level';
import { SERAPH_SHADER } from '../src/client/seraph-sky/shader';
import { BARE, fragOf } from '../src/client/render';
import type { Decor } from '../src/client/render';
import type { CityGlsl } from '../src/client/render/shader/variants';
import type { SceneryShader } from '../src/client/render/scenery/types';

const SHADERS: Record<NonNullable<WorldDef['scenery']>, SceneryShader | undefined> = {
  moon: MOON_SHADER,
  beach: BEACH_SHADER,
  seraph: SERAPH_SHADER,
  city: CITY_SHADER,
  // The palace brings no shader code of its own: the scene's default sky and fog.
  palace: undefined,
  // The night fort's searchlights.
  fort: FORT_SHADER,
  // The insurgent city's wet streets, without the signs its chunk lights.
  revolt: revoltShader([], REVOLT.brushes),
  // The caves' rock and water.
  caves: CAVES_SHADER,
};

/** No scenery but the shader code of the chunk that draws the map `def` (render/scenery/decor.ts). */
export const shaded = (def: Pick<WorldDef, 'scenery'>): Decor => ({
  ...BARE,
  shader: SHADERS[def.scenery ?? 'city'],
});

/** fragOf() for the map `def` with its chunk's shader code (shaded()). */
export const fragAs = (
  def: Parameters<typeof fragOf>[0],
  kind?: string,
  rock?: string,
  sight?: boolean,
  glaze?: string,
  forest?: string,
  fade?: string,
  matter?: string,
  city?: CityGlsl,
) => fragOf(def, kind, rock, sight, glaze, forest, fade, matter, city, shaded(def));
