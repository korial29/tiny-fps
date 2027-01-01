// What the insurgent city brings to the scene's shaders, with its chunk: Highline's surfaces (CITY, its
// Decor.city brings their GLSL) and Landfall's smoke and flames, under REVOLT.
import { SMOKE } from '../landfall/data';
import { MIST } from '../landfall/glsl';
import { PLUME } from '../landfall/water';
import type { SceneryShader } from '../render/scenery/types';

export const REVOLT_SHADER: SceneryShader = {
  late: (def, land) => (def.scenery === 'revolt' && land ? '#define CITY\n#define REVOLT\n' : ''),
  glsl: {
    own: `#ifdef REVOLT
if(L<${SMOKE + 0.5})${PLUME(MIST)}
#endif
`,
  },
};
