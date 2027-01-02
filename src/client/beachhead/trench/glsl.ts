// The trenches' mud in the landing's fragment shader, after the sand's surface (weather/glsl.ts). Its share mk
// rides under the sand's layer (landfall/data.ts MUD_BAND), so it runs out into the sand smoothly; the vertex's tone is its colour
// and says how soaked it is. Water fills the texture's height up to a level that rises with that: mq, which the storm
// mirrors the sky in and rings with its drops. Cheaper a pixel than the sand's grain, which it replaces: three reads at most.
import { MUD_BAND, SAND } from '../../landfall/data';
import { glf } from '../../landfall/water';
import { SIZE } from '../../render/textures';
import { MUD_TEX } from './data';

const { layer, tile, broad, gain, high, soaked, pool } = MUD_TEX;
/** The slant that lays it on a wall's foot too, with no seam where the floor turns up. */
const SLANT = 'vec2(.8,.6)';
/** The layer at `q`, turned by `m` and every `size` m. */
const read = (m: string, size: number, at = '') =>
  `textureGrad(S,vec3(${m}*mp*${glf(1 / size)}${at},${layer}.),${m}*mx*${glf(1 / size)},${m}*my*${glf(1 / size)})`;

export const MUD_GLSL = `float mk=bs?clamp((${glf(SAND)}-L)*${glf(1 / MUD_BAND)},0.,1.):0.,mq=0.;
if(mk>.01){if(mk>.98)mk=1.;const mat2 ma=mat2(.87,.5,-.5,.87),mb=mat2(-.42,.91,-.91,-.42),mc=mat2(.34,.94,-.94,.34);
vec2 mp=P.xz+P.y*${SLANT},mx=dx.xz+dx.y*${SLANT},my=dy.xz+dy.y*${SLANT};
vec4 md=${read('mc', broad)},mt;float mw=smoothstep(.4,.56,md.a);
if(mw<1.)mt=${read('ma', tile)};
if(mw>0.){vec4 me=${read('mb', tile, '+.37')};mt=mw<1.?mix(mt,me,mw):me;}
float mh=mt.a+.5*(md.a-.48),up=smoothstep(.6,.9,n.y),ms=1.-smoothstep(${soaked.map(glf).join(',')},c.r),ml=mix(.06,.4,ms)+.45*(1.-smoothstep(${pool.map(glf).join(',')},c.r)),mf=1.-smoothstep(.6,2.5,pw*${glf(SIZE / tile)}),mm=smoothstep(ml+.3,ml,mh);
mq=mk*up*smoothstep(ml+.04,ml-.04,mh);
c*=mix(vec3(1),mt.rgb*${glf(gain)}*(.76+.5*md.a)*(1.-.4*mm)*(1.-.35*mq),mk);
h+=mk*mf*${glf(high)}*max(mh,ml*up);bw=max(bw,mk*up*(.28+.35*mm));}
`;
