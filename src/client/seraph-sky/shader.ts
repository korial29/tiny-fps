// What Seraphfall brings to the scene's shaders (render/scenery/types.ts SceneryShader), with its
// chunk (seraph/seraphfall.ts, Decor.shader): its define, and its GLSL at each place of frag.ts and
// around the land's fog layer and sky (glsl.ts).
import type { SceneryShader } from '../render/scenery/types';
import { SERAPH_HAZE, SERAPH_HEAD, SERAPH_SKY, SERAPH_TONE, SERAPH_UNDER } from './glsl';
import { ABYSS_LAYER } from './data';

export const SERAPH_SHADER: SceneryShader = {
  defines: def => (def.scenery === 'seraph' ? '#define SERAPH\n' : ''),
  glsl: {
    skyGlow: '#ifdef SERAPH\ns+=dn();\n#endif\n',
    lit: `#ifdef SERAPH\n${SERAPH_UNDER}\n#endif\n`,
    fog: `#ifdef SERAPH\n${SERAPH_TONE}\n${SERAPH_HAZE}\n#endif\n`,
    glow: '#ifdef SERAPH\no.rgb+=dn();\n#endif\n',
  },
  folds: {
    // Its own fog layer and sky, the land's otherwise.
    fy: f => `#ifdef SERAPH\n${SERAPH_HEAD}#define FY ${ABYSS_LAYER}.\n#else\n${f}#endif\n`,
    clearSky: f => `#ifdef SERAPH\n${SERAPH_SKY}\n#else\n${f}#endif\n`,
  },
};
