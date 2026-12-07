// Seraphfall's scenery as the renderer reads it (maps/sceneries.ts): its chunk, its vertices and
// layers, and what it brings to the shaders (docs/SERAPH.md).
import { landOf } from '../render/scenery/land';
import type { MapScenery } from '../render/scenery/types';
import { drive } from '../render/tasks';
import { SERAPH_HAZE, SERAPH_HEAD, SERAPH_SKY, SERAPH_TONE, SERAPH_UNDER } from './glsl';
import { ABYSS_LAYER } from './data';

export const SERAPH_SCENERY: MapScenery = {
  of: def => def.scenery === 'seraph',
  load: () => import('../seraph/seraphfall').then(m => drive(m.default())),
  // Its brushes are ghosts, the angel drawn over them is its chunk's (seraph/); last the feathers
  // nobody stands on, drawn see-through.
  scenery: (world, d) => landOf(world, [d.land], [{ role: 'veil', v: d.veil ?? [] }]),
  shader: {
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
  },
};
