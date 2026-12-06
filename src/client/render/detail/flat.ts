// The simple program of a level's small scenery detail (detail.ts, Programs.flat): louvres, rivets,
// railings, steel, plant. Built only for a level that hands the module its detail.
import { MAX_TINTS } from '../constants';
import {
  CLEAR_SKY,
  EASE,
  FOG_AT,
  FY_LAND,
  GLOW,
  HAZE,
  HEAD,
  LIGHT,
  SHADE,
  SPECS,
  SPEC_OF,
  SUN,
  VISION_HEAD,
  VISION_PIXEL,
} from '../shader/pieces';
import { TEX } from '../../../shared/types';
import { DULL } from '../../hulk/paint';
import { MIRROR_NEAR } from '../shader/frag';

/**
 * A level's own code in the simple program, GLSL: its defines, its declarations (after the shared
 * ones), the statement that declares the texel `t` of the layer `L` (PLAIN's: the top of the shared
 * layers' mipmap; a level's own surfaces' instead), and what it does to the highlight's row `R`.
 */
export interface FlatMaterial {
  defines: string;
  head: string;
  texel: string;
  spec: string;
}

/** No code of a level's own: the shared layers only. */
export const PLAIN: FlatMaterial = {
  defines: '',
  head: '',
  texel: 'vec4 t=textureLod(S,vec3(.5,.5,max(L,0.)),16.);',
  spec: '',
};

/**
 * What the land's shader computes for the detail's layers, flat: each material in its average tone,
 * the top level of its texture's mipmap (a texel, whatever the distance: no filtering, no
 * anisotropy), tinted by the brush (the vertex's colour), under the sky's ambient and the sun with
 * its shadow and highlight, the sky in the steel and the glass as FRAG has it (MIRROR; up close,
 * where FRAG mirrors the boxes round it, the pixel's own lit colour instead), in the haze, with the
 * vision's and the power-ups' colours. No relief, no surface work, no point lights, as the palms'
 * (palms/leaves.ts). Small detail covers a large share of the screen in thin slivers: on the land's
 * whole program Highline's cost some 3 ms of the GPU at the centre (docs/PERFORMANCE.md rule 16).
 */
export const flatFrag = (k: FlatMaterial = PLAIN) => `#version 300 es
${k.defines}${HEAD}${EASE}${FY_LAND}
${SPECS}${k.head}#ifdef VISION
${VISION_HEAD}#endif
vec3 K1(vec3 d){float px=0.;
${CLEAR_SKY}}
void main(){
float L=C.z,s=1.,g=0.,kb=0.,I=floor(C.w*.5);${k.texel}
vec3 c=t.rgb,n=normalize(N),m=n,w=n,y=G[int(min(I,${MAX_TINTS - 1}.))]*(C.w-2.*I),sw=y,V=normalize(E-P);
${SUN}
${SHADE}
${SPEC_OF}${k.spec}
${LIGHT}
c=c*e(l)+e(sp*R.x*(.4+.6*t.a));
vec3 r=reflect(-V,m),k=K1(r);float fr=pow(clamp(1.-dot(m,V),0.,1.),4.),dm=step(abs(L-${TEX.STEEL + DULL}),.01);
#ifdef MIRROR
c+=mix(k,c,1.-smoothstep(${MIRROR_NEAR[0]}.,${MIRROR_NEAR[1]}.,length(P-E)))*(step(abs(L-${TEX.GLASS}.),.5)*(.3+.7*fr)+step(abs(L-${TEX.STEEL}.),.5)*(1.-.75*dm)*(.2+.5*fr));
#else
c+=step(abs(L-${TEX.GLASS}.),.5)*k*(.1+.9*fr);
#endif
${FOG_AT},ht=0.;float xr=0.;vec3 fc=F.rgb;
${VISION_PIXEL}${GLOW}o=vec4(${HAZE},1);
}`;

/** The simple program's fragment source for a level's code `k`: with the vision's (`sight`), and the sky mirrored (`mirror`, as the land's MIRROR). */
export const flatSource = (k: FlatMaterial, sight: boolean, mirror: boolean) =>
  flatFrag(k).replace(
    '\n',
    `\n${sight ? '#define VISION\n' : ''}${mirror ? '#define MIRROR\n' : ''}`,
  );
