// What the insurgent city brings to the scene's shaders, with its chunk: Highline's surfaces (CITY, its
// Decor.city brings their GLSL), Landfall's smoke and flames, its own wet streets and neon (wet/), under REVOLT.
import type { Brush } from '../../shared/world';
import { SMOKE } from '../landfall/data';
import { MIST } from '../landfall/glsl';
import { PLUME } from '../landfall/water';
import type { SceneryShader } from '../render/scenery/types';
import { wetGlsl } from './wet/glsl';
import { boxesSeen, glowsSeen } from './wet/seen';
import type { Sign } from './wet/signs';

/** The city's shader for the signs its chunk lit and the boxes of its map, written in as constants. */
export const revoltShader = (signs: readonly Sign[], brushes: readonly Brush[]): SceneryShader => ({
  late: (def, land) => (def.scenery === 'revolt' && land ? '#define CITY\n#define REVOLT\n' : ''),
  glsl: {
    ...wetGlsl({ signs, boxes: boxesSeen(brushes), glows: glowsSeen(signs) }),
    own: `#ifdef REVOLT
if(L<${SMOKE + 0.5})${PLUME(MIST)}
#endif
`,
  },
});
