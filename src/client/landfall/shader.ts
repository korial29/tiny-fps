// What Landfall brings to the scene's shaders (render/scenery/types.ts SceneryShader), with its
// chunk (landfall.ts, Decor.shader): its define, its footprints, and its GLSL at each place of
// frag.ts (glsl.ts).
import type { Cove } from '../../shared/beach/cove';

import type { SceneryShader, ShaderDef } from '../render/scenery/types';
import { glf } from './water';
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

const vec = (c: number[]) => `vec3(${c.map(v => glf(v)).join(',')})`;
/** A generated beach's (WorldDef.cove): its palette's sea, and no charred track, as it has no wreck. */
const coveDefines = ({ sea: [near, deep, take], turf }: Cove) =>
  `#define NOCHAR\n#define SEA_NEAR ${vec(near)}\n#define SEA_DEEP ${vec(deep)}\n#define SEA_TAKE ${vec(take)}\n` +
  // Its grass on the sand, if it has some (turf.ts): the landing's dune.
  (turf ? `#define TURF\n#define TURF_RGB ${vec(turf.rgb)}\n` : '');

/** An open tactics map's (WorldDef.open): its ground stands over its water (gen/open/beach/data.ts), and its jungle's litter is its sand's own paint. */
const openDefines = (def: ShaderDef) =>
  def.open?.water === undefined
    ? ''
    : `#define WATERLINE ${glf(def.open.water)}\n#define LITTER_X 1e5\n#define PAVED\n`;

export const BEACH_SHADER: SceneryShader = {
  defines: (def, land) =>
    def.scenery === 'beach' && land
      ? '#define BEACH\n' + openDefines(def) + (def.cove ? coveDefines(def.cove) : '')
      : '',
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
