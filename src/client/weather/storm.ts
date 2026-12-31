// The landing's storm (the user, 2026-12-31: "rain and thunder, a storm, and undulation of the sea with raindrop
// impacts"), a chunk of its own that the landing's map alone loads (landfall/scenery.ts): what its Decor takes from it,
// in place of Landfall's sunny light, sky and sea.
import type { WorldDef } from '../../shared/world';
import { BEACH_SHADER } from '../landfall/shader';
import type { Decor } from '../render/scene';
import type { SceneryShader } from '../render/scenery/types';
import { AIR, SEA_RGB } from './data';
import { STORM_GLSL } from './glsl';
import { weatherOf } from './pass';
import { sheet } from './sheet';
import { SWELL_VERT } from './swell';

/** Landfall's shader with the storm's sky, sea and wet ground. */
export const STORM_SHADER: SceneryShader = {
  ...BEACH_SHADER,
  defines: (def, land) =>
    BEACH_SHADER.defines!({ ...def, cove: def.cove && { ...def.cove, sea: SEA_RGB } }, land),
  uniforms: ['Lg', 'Lh', 'Rd', 'Hm'],
  glsl: { ...BEACH_SHADER.glsl, ...STORM_GLSL },
};

/** What the storm brings to the Decor of the landing `def`. */
export const storm = (def: WorldDef) => {
  const air: NonNullable<Decor['air']> = {
    tints: def.tints,
    sky: AIR.sky,
    fog: AIR.fog,
    sun: { dir: def.sun.dir, color: AIR.sun },
  };
  return {
    air,
    sea: sheet(def),
    shader: STORM_SHADER,
    swell: SWELL_VERT,
    weather: weatherOf(def, air),
  };
};
