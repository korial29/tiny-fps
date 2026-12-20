import { FADE_FRAG_HEAD } from '../instances/glsl';
import { CUT_HEAD, CUT_PIXEL } from '../render/cut/glsl';
import {
  EASE,
  FOG_AT,
  FY_LAND,
  HAZE,
  HEAD,
  LIGHT,
  NOISE,
  PIXEL_LIGHT,
  PIXEL_OUT,
  SHADE,
  SPECS,
  SPEC_OF,
  SUN,
  VISION_HEAD,
  VISION_PIXEL,
} from '../render/shader/pieces';

/**
 * The palms' own fragment shader (Decor.leaves, the renderer's Programs.leaves), brought by
 * Landfall's chunk: what the land's shader (FRAG) computes for their layers (leaves, bark and
 * coconuts, plain paint) and nothing else, from the same pieces (render/shader/pieces.ts). Their
 * colour as painted, the dither that fades a copy from one mesh to the other (dz()), the sky's
 * ambient, the sun with its shadow (one tap on foliage: FOLIAGE_SHADOW, under BEACH) and its
 * highlight, the haze, and the vision's colours (VISION, defined by the renderer for its twin).
 * The names the pieces read are set to what FRAG has on these layers: no texture (s), no glow
 * (g), no skin (kb), no bump (m, w are n), no tint (y). No texture, relief, point lights or
 * reflected sky (2026-12-03: the palms ran the whole ground's program, 4.8 ms of a frame in the
 * forest). The bark's rings and fibres come from the map's own code (//FOREST, Decor.forest,
 * under FADE) as colour only: its relief is not computed here.
 */
export const LEAVES = `#version 300 es
#define FADE
#define BEACH
${HEAD}${FADE_FRAG_HEAD}${EASE}${NOISE}${FY_LAND}
${SPECS}#ifdef VISION
${VISION_HEAD}#endif
${CUT_HEAD}void main(){
${CUT_PIXEL}if(dz())discard;
float L=C.z,s=0.,g=0.,kb=0.,h=0.,pw=max(length(dFdx(P)),length(dFdy(P)));vec3 c=C.xyw,n=normalize(N),m=n,w=n,y=vec3(1),sw=y,V=normalize(E-P);
//FOREST
${SUN}
${SHADE}
${SPEC_OF}
${LIGHT}
c=c*e(l)+e(sp*R.x);
${PIXEL_LIGHT}${FOG_AT},ht=0.;float xr=0.;vec3 fc=F.rgb;
${VISION_PIXEL}o=vec4(${HAZE},1);
${PIXEL_OUT}}`;
