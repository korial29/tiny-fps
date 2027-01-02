// What Tranquility brings to the scene's shaders (render/scenery/types.ts SceneryShader), with its
// chunk (tranquility.ts, Decor.shader): its define, its globe, footprints and stars, and its GLSL
// at each place of frag.ts (glsl.ts).
import { marked } from './mark';
import { regolith } from './regolith';
import type { SceneryShader, ShaderDef } from '../render/scenery/types';
import {
  MOON_HEAD,
  MOON_HEIGHT,
  MOON_ORB,
  MOON_OVER,
  MOON_REFLECT,
  MOON_SKY,
  MOON_SKY_FADE,
  MOON_STARS,
  MOON_STONE,
} from './glsl';

/** A map with the moon's sky: its globe, stars and craters. Not the beach, whose sand is a relief too. */
const moonly = (def: ShaderDef) =>
  def.scenery === 'moon' || def.seam !== undefined || (!!def.relief && def.scenery !== 'beach');

export const MOON_SHADER: SceneryShader = {
  defines: def => (moonly(def) ? `#define MOON\n${marked(def)}` : ''),
  orb: moonly,
  prints: def => !!def.relief && def.scenery === 'moon',
  stars: def => def.scenery === 'moon',
  bareGround: true,
  folds: { regolith },
  glsl: {
    head: MOON_HEAD,
    sky: MOON_SKY,
    stars: MOON_STARS,
    orb: MOON_ORB,
    skyFade: MOON_SKY_FADE,
    stone: MOON_STONE,
    height: MOON_HEIGHT,
    reflect: MOON_REFLECT,
    over: MOON_OVER,
  },
};
