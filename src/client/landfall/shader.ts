// What Landfall brings to the scene's shaders (render/scenery/types.ts SceneryShader), with its
// chunk (landfall.ts, Decor.shader): its define, its footprints, and its GLSL at each place of
// frag.ts (glsl.ts).
import type { SceneryShader } from '../render/scenery/types';
import {
  BEACH_HEAD,
  BEACH_NOISE,
  BEACH_OWN,
  BEACH_REFLECT,
  BEACH_ROCK,
  BEACH_SKY,
  BEACH_SPEC,
  BEACH_SURFACE,
} from './glsl';

export const BEACH_SHADER: SceneryShader = {
  defines: (def, land) => (def.scenery === 'beach' && land ? '#define BEACH\n' : ''),
  prints: def => !!def.relief && def.scenery === 'beach',
  glsl: {
    head: BEACH_HEAD,
    sky: BEACH_SKY,
    noise: BEACH_NOISE,
    own: BEACH_OWN,
    rock: BEACH_ROCK,
    surface: BEACH_SURFACE,
    spec: BEACH_SPEC,
    reflect: BEACH_REFLECT,
  },
};
