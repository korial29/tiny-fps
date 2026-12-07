// Tranquility's scenery as the renderer reads it (maps/sceneries.ts): its chunk, its vertices and
// layers, and what it brings to the shaders.
import type { WorldDef } from '../../shared/world';
import { landOf } from '../render/scenery/land';
import type { MapScenery, ShaderDef } from '../render/scenery/types';
import { drive } from '../render/tasks';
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

export const MOON_SCENERY: MapScenery = {
  of: def => def.scenery === 'moon',
  load: (def: WorldDef) => import('./tranquility').then(m => drive(m.default(def))),
  // The Earth (Decor.sky) goes with the eye: the ground's last vertices.
  scenery: (world, d) => landOf(world, [d.land], [{ role: 'heavens', v: d.sky }]),
  shader: {
    defines: def => (moonly(def) ? '#define MOON\n' : ''),
    orb: moonly,
    prints: def => !!def.relief && def.scenery === 'moon',
    stars: def => def.scenery === 'moon',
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
  },
};
