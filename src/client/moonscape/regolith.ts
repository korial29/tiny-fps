// The moon ground's texture in the scene's fragment shader, in place of the default one (frag.ts
// REGOLITH, the FragFold `regolith`): the stone's tile laid two ways (data.ts REGOLITH), which a slow
// noise leads from one to the other. Shifted only, both kept the same 2 m squares along x and z, and
// their relief showed them 140 m off.
import { PIXEL_TILE } from '../render/shader/pieces';
import { RELIEF } from '../render/shader/tuning';
import { TILE } from '../render/constants';
import { SIZE } from '../render/textures';
import { REGOLITH } from './data';

const f = (v: number) => v.toFixed(4);

/** The turn and the scale, from metres, of a way the tile is laid. */
const laid = ({ turn, side }: { turn: number; side: number }) => {
  const a = (turn * Math.PI) / 180;
  const [c, s] = [Math.cos(a) / side, Math.sin(a) / side];
  return `mat2(${f(c)},${f(s)},${f(-s)},${f(c)})`;
};

const [TONE, WIDE] = REGOLITH.swell;
/** The slow tones' factor, from the noises n1 and n2. */
export const SWELL = `(1.+${f(TONE)}*n1+${f(WIDE)}*n2)`;

/**
 * The index iq of the noise's step picks the way (odd or even) and the shift, so what the second
 * sample shows in a step the first shows in the next: no seam. Their slopes are turned and scaled as
 * they are. Past the fade neither is read, nor the noises that only serve them: `me`, the tile's mean,
 * and the slow tones are left, whose lattice is turned off the axes too (r).
 */
export const regolith = () => `vec2 uv=C.xy,gx=dFdx(uv),gy=dFdy(uv),r=mat2(.8,-.6,.6,.8)*uv;
${PIXEL_TILE}float fd=smoothstep(${f(REGOLITH.fade[0])},${f(REGOLITH.fade[1])},length(P-E)),n1=(vn(r*.09)+.5*vn(r*.23+7.)+.25*vn(r*.61+3.))/1.75-.5,n2=vn(r*.013+11.)-.5;
vec3 me=textureLod(S,vec3(0,0,L),9.).rgb;
if(fd<1.){
float q=vn(r*.11)*8.,iq=floor(q),px=max(length(gx),length(gy)),mg=1.-smoothstep(.6,1.,${f(SIZE / TILE)}*px);
mat2 wa=${laid(REGOLITH.tiles[0])},wb=${laid(REGOLITH.tiles[1])};
if(mod(iq,2.)>.5){mat2 w=wa;wa=wb;wb=w;}
vec2 ua=wa*uv+sin(vec2(3,7)*iq),ub=wb*uv+sin(vec2(3,7)*(iq+1.));vec4 ta=vec4(0),tb=vec4(0);
if(mg<1.){ta=textureGrad(S,vec3(ua,L),wa*gx,wa*gy);tb=textureGrad(S,vec3(ub,L),wb*gx,wb*gy);}
if(mg>0.){ta=mix(ta,bc(S,ua,L,${SIZE}.),mg);tb=mix(tb,bc(S,ub,L,${SIZE}.),mg);}
t=mix(ta,tb,smoothstep(.2,.8,q-iq-.1*dot(ta.rgb-tb.rgb,vec3(1))));
if(mg>0.){vec2 v=uv;mat2 m=mat2(.8,-.6,.6,.8);
float d0=(vn(v*37.)-.5)*smoothstep(3.,6.,.027/px);v=m*v;float d1=(vn(v*83.+3.)-.5)*smoothstep(3.,6.,.012/px);v=m*v;float d2=(vn(v*181.+7.)-.5)*smoothstep(3.,6.,.0055/px);
t.a+=mg*(.027*d0+.012*d1+.0055*d2)*${(0.25 / RELIEF).toFixed(3)};t.rgb*=1.+mg*(.16*d0+.12*d1+.1*d2);}
}
t.rgb=mix(t.rgb,me,.2+.8*fd)*${SWELL};
t.a=mix(t.a,.5,fd);
t.rgb*=mix(.6,1.,smoothstep(.72,.97,normalize(N).y));
`;
