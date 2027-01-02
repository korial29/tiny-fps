// The ground's own materials in the landing's fragment shader, after the sand's surface (weather/glsl.ts): the trenches' mud,
// the hill's dug earth and its grass (hill/ground.ts). The share of mud or earth, mk, rides under the sand's layer, the grass's
// over it (landfall/data.ts). The vertex's tone is the mud's colour and says how soaked it is. Up to ROUGH.share it is
// earth: another layer, dragged down the slope. Water fills the texture's height up to a level that rises with that: mq, which
// the storm mirrors the sky in and rings with its drops. The edges give way by the textures' height: no smooth gradient. Cheaper
// a pixel than the sand's grain, which they replace, on the hill's bare sand too: three reads at most.
import { FRAME } from '../../../shared/beachhead/frame';
import { MUD_BAND, SAND, TURF_BAND } from '../../landfall/data';
import { glf } from '../../landfall/water';
import { SIZE } from '../../render/textures';
import { EARTHEN, ROUGH, TURF_TEX } from '../hill/data';
import { MUD_TEX } from './data';

const { layer, tile, broad, gain, high, soaked, pool } = MUD_TEX;
const list = (v: number[]) => v.map(glf).join(',');
/** The slant that lays it on a wall's foot too, with no seam where the floor turns up. */
const SLANT = 'vec2(.8,.6)';
/** The layer `l` at `mp`, turned by `m` and `k` times a metre. */
const read = (m: string, k: string, l: string, at = '') =>
  `textureGrad(S,vec3(${m}*mp*${k}${at},${l}),${m}*mx*${k},${m}*my*${k})`;
/** A runnel's turn: down a slope along x, along z. */
const DOWN = [
  [0.2 * ROUGH.long, 0.98 * ROUGH.long, 0.98, -0.2],
  [0.98, 0.2, -0.2 * ROUGH.long, 0.98 * ROUGH.long],
].map(m => `mat2(${list(m)})`);

/** Where the hill's own ground is, up to the headlands: the sand's grain is the beach's alone, and the far shore's. */
export const HILL = `P.x>${glf(EARTHEN.grit)}&&abs(P.z-${glf(FRAME.wide / 2)})<${glf(FRAME.wide / 2 + EARTHEN.beside)}`;

export const MUD_GLSL = `float mk=bs?clamp((${glf(SAND)}-L)*${glf(1 / MUD_BAND)},0.,1.):0.,mq=0.,gm=0.;
if(mk>.01||bs&&(L>${glf(SAND + 0.01 * TURF_BAND)}||${HILL})){if(mk>.98)mk=1.;float er=smoothstep(.97,.83,mk),tg=clamp((L-(${glf(SAND)}))*${glf(1 / TURF_BAND)},0.,1.);
mat2 ma=mat2(.87,.5,-.5,.87),mb=mat2(-.42,.91,-.91,-.42);const mat2 mc=mat2(.34,.94,-.94,.34);
vec2 mp=P.xz+P.y*${SLANT},mx=dx.xz+dx.y*${SLANT},my=dy.xz+dy.y*${SLANT};
vec4 md=${read('mc', glf(1 / broad), `${layer}.`)},mt;float mw=smoothstep(.4,.56,md.a),mz=${glf(1 / tile)},mr=0.,ly=${layer}.,te=tg+1.1*(md.a-.48)-.4*(1.-smoothstep(0.,.3,tg));
if(te>.1&&tg>0.){mz=${glf(1 / TURF_TEX.tile)};ly=${TURF_TEX.layer}.;}
else if(mk<.9+.2*(md.a-.48)){mr=1.;mp=P.xz;mx=dx.xz;my=dy.xz;mz=${glf(1 / ROUGH.tile)};ly=${ROUGH.layer}.;ma=${DOWN[0]};mb=${DOWN[1]};
vec2 sl=abs(N.xz);mw=smoothstep(.35,.65,mix(.5,sl.y/(sl.x+sl.y+1e-4),smoothstep(.05,.2,sl.x+sl.y))+1.6*(md.a-.48));}
if(mw<1.)mt=${read('ma', 'mz', 'ly')};
if(mw>0.){vec4 me=${read('mb', 'mz', 'ly', '+.37')};mt=mw<1.?mix(mt,me,mw):me;}
float mf=1.-smoothstep(.6,2.5,pw*mz*${SIZE}.);vec3 sd=c*vec3(${list(ROUGH.sand)})*(.5+1.05*md.a);
if(ly==${TURF_TEX.layer}.){te+=.5*(mt.a-.45);gm=smoothstep(.4,.56,te);
c=mix(sd,vec3(${list(TURF_TEX.soil)})*(.5+1.1*md.a),smoothstep(.1,.36,te));
c=mix(c,mt.rgb*mix(vec3(${list(TURF_TEX.lush)}),vec3(${list(TURF_TEX.dry)}),smoothstep(.35,.8,vn(P.xz*.19+2.)*.7+.6*(md.a-.2)))*(.6+.6*md.a),gm);
h+=mf*${glf(TURF_TEX.high)}*mt.a*gm;}
else{float mh=mt.a+.5*(md.a-.48),up=smoothstep(.6,.9,n.y),ms=1.-smoothstep(${list(soaked)},C.x),ml=mix(.06,.4,ms)+.45*(1.-smoothstep(${list(pool)},C.x)),mm=smoothstep(ml+.3,ml,mh);
vec3 mo=c*mt.rgb*${glf(gain)}*(.76+.5*md.a)*(1.-.4*mm);if(er>0.)mo*=mix(vec3(1),vec3(${list(ROUGH.wet)}),er);mk=min(mk*${glf(1 / ROUGH.share)},1.);
if(mk<1.){sd*=mix(vec3(1),vec3(${list(ROUGH.under)})/max(vec3(C.xy,C.w),.02),smoothstep(0.,.3,mk))*mix(vec3(1),mt.rgb*${glf(gain)},${glf(ROUGH.grit)});
mk=smoothstep(-.15,.15,mk*1.3-.15-clamp(1.-mh-.5*(md.a-.48),0.,1.));mo=mix(sd,mo,mk);h+=(1.-mk)*mf*${glf(ROUGH.grit * high)}*mt.a;}
mq=mk*up*smoothstep(ml+.04,ml-.04,mh);
c=mo*(1.-.35*mq);
h+=mk*mf*${glf(high)}*(1.+${glf(ROUGH.high - 1)}*mr)*max(mh,ml*up);bw=max(bw,mk*up*(.28+.35*mm)*(1.-.4*mr));}}
`;
