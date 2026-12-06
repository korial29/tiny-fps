// Highline's code in the simple program of its small detail (render/detail/flat.ts, FLAT_PARTS in
// highline/index.ts): the texel and the highlight of its own surfaces (ids.ts) where a layer names
// one, from their array Ha.
import type { FlatMaterial } from '../../render/detail/flat';
import { CITY_HEAD } from './glsl';

/** Each of Highline's surfaces in the top level of its mipmap, and its own highlight. */
export const FLAT_CITY: FlatMaterial = {
  defines: '#define CITY\n',
  head: CITY_HEAD,
  texel:
    'int ak=surf(L);\nvec4 t=ak>=0?textureLod(Ha,vec3(.5,.5,float(ak)),16.):textureLod(S,vec3(.5,.5,max(L,0.)),16.);',
  spec: 'if(ak>=0)R=HR[ak];',
};
