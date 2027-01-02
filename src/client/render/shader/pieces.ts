// GLSL pieces of the scene's fragment shaders: FRAG (frag.ts) is assembled from them, and so is
// the palms' own (palms/leaves.ts), so the two cannot drift apart.

import { TRUE_IN, TRUE_OUT } from '../prey/data';
import { FOLIAGE_SHADOW } from '../../foliage/layers';
import { MAX_LIGHTS, MAX_SHADOWS } from '../lights';
import { LAYERS } from '../textures';
import { FOG_CLIMB, FOG_FAR, FOG_LAYER, FOG_RISE, MAX_TINTS, SHADOW } from '../constants';
import { SPEC } from './vert';
import { GOLD } from './tuning';

/** A GLSL float literal. */
const f = (x: number) => x.toFixed(3);
/** A GLSL vec3 literal. */
const v3 = (c: readonly number[]) => `vec3(${c.map(f).join(',')})`;

/** The scene's fragment declarations: precisions, what VERT hands on, the scene's uniforms and the output. */
export const HEAD = `precision highp float;precision highp sampler2DArray;precision highp sampler2DArrayShadow;
in vec3 P,N,Rp;in vec4 C;in float Wa;uniform vec3 E;uniform float T,Z,Y,Ss;uniform int Q;
uniform vec4 A[${MAX_LIGHTS}],B[${MAX_LIGHTS}],K[${MAX_LIGHTS}],F,Ob,Cb;uniform float U;uniform float Sn;uniform vec3 G[${MAX_TINTS}],H[5],O,X;uniform mat4 M[${MAX_SHADOWS}],W;
uniform sampler2DArray S;uniform sampler2DArrayShadow D;uniform highp sampler3D Pl;uniform vec4 Ve[16];uniform float Vk[16];uniform int Vn;uniform int Hv;uniform float Gp;uniform float Fu;uniform float Au;uniform sampler2D Og;out vec4 o;
`;

/** The light eased toward 2 (e), and a normalisation that survives a zero vector (nz). */
export const EASE = `vec3 e(vec3 x){return 2.*(1.-exp(-.5*x));}
vec3 nz(vec3 v){return v*inversesqrt(max(dot(v,v),1e-12));}
`;

/** Value noises: vh a 2D hash, h3 a 3D one, vn3 and vn smooth noise over them. */
export const NOISE = `float vh(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
float h3(vec3 q){uvec3 u=uvec3(ivec3(floor(q)));uint h=u.x*1597334673u^u.y*3812015801u^u.z*2798796415u;h^=h>>15;h*=2246822519u;h^=h>>13;return float(h)*2.3283064e-10;}
float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(vh(i),vh(i+vec2(1,0)),f.x),mix(vh(i+vec2(0,1)),vh(i+vec2(1,1)),f.x),f.y);}
`;

/** Blinn-Phong strength and exponent by layer (SPEC), as SP. */
export const SPECS = `const vec2 SP[${SPEC.length}]=vec2[](${SPEC.map(([a, b]) => `vec2(${a},${b})`)});
`;

/** A pixel's Blinn-Phong row R, given s (a texture) and its layer L. */
export const SPEC_OF = `vec2 R=SP[int(s>0.?L+.5:L<-1.2?${LAYERS + 1}.:L<-1.1?${LAYERS + 2}.:${LAYERS}.)];`;

/** The sun's diffuse sd on the bumped normal m, cut at the true one n's terminator; sv its shadow, 1 until read. */
export const SUN = `float sd=max(dot(m,O),0.)*smoothstep(0.,.1,dot(n,O)),sv=1.;`;

/** The sun's shadow sv at P, given sd, g (a glow: none), n and L: one tap on foliage (FOLIAGE_SHADOW, under BEACH), four elsewhere, none past the map's edge. */
export const SHADE = `if(sd>0.&&g<1.){
vec4 q=W*vec4(P+n*.08,1);q.xyz=q.xyz*.5+.5;
float v=0.;${FOLIAGE_SHADOW}
for(int j=0;j<4;j++)v+=texture(D,vec4(q.xy+(vec2(j&1,j>>1)*2.-1.)*${0.75 / SHADOW},0,q.z-.0004));
sv=mix(v/4.,1.,smoothstep(.8,1.,max(max(abs(q.x-.5),abs(q.y-.5)),abs(q.z-.5))*2.));}`;

/** The sun's shadow sv on a map's sea, one tap at `sq` (Landfall's, landfall/water.ts). */
export const SEA_SHADE = `float sv=mix(texture(D,vec4(sq.xy,0,sq.z-.0004)),1.,smoothstep(.8,1.,max(max(abs(sq.x-.5),abs(sq.y-.5)),abs(sq.z-.5))*2.));`;

/** The daylight l (sky ambient along w, the sun in y's tint, sw on skin by kb) and the sun's highlight sp, given R, m, V and sv. */
export const LIGHT = `vec3 l=y*(mix(mix(H[1],H[0],max(w.y,0.)),H[2],max(-w.y,0.))+X*mix(vec3(sd),sw,kb)*sv),sp=X*sv*sd*pow(max(dot(m,nz(O+V)),0.),R.y);`;

/** The height fog's layer (FY) on a map other than Seraphfall's. */
export const FY_LAND = `#define FY ${FOG_LAYER}`;

/** The haze's distance D and climb x (FOG_RISE times the height between eye and P), both bounded. */
export const FOG_AT = `float D=min(length(P-E),${FOG_FAR}.),x=clamp(${FOG_RISE}*(P.y-E.y),-${FOG_CLIMB}.,${FOG_CLIMB}.)`;

/** How much of the haze fc the pixel takes (HAZE), 0 to 1, over D and x (FOG_AT): less in a vision and none on a glowing enemy (ht, xr). */
export const HAZE_K = `1.-exp(-F.a*(1.-.6*step(1.,float(Vn)))*(1.-max(ht,xr))*D*(1.+FY*exp(${FOG_RISE}*(U-E.y))*(abs(x)<1e-3?1.-x*.5:(1.-exp(-x))/x)))`;
/** The colour c in the haze fc (HAZE_K). */
export const HAZE = `mix(c,fc,${HAZE_K})`;

/** The vision's colour maps (VISION): xv the xeno's grey-blue, tv and av the Hunter's two modes, hv the one of Hv, hpal the heat palette. */
export const VISION_HEAD = `vec3 xv(vec3 c){return dot(c,vec3(.3,.59,.11))*vec3(.55,.8,1.2);}
vec3 tv(vec3 c){float l=dot(c,vec3(.3,.59,.11));return vec3(.02,.06,.22)+min(l,1.5)*vec3(.06,.2,.5);}
vec3 av(vec3 c){float l=dot(c,vec3(.3,.59,.11));return vec3(.25,.08,.01)+min(l,1.5)*vec3(1.1,.5,.12);}
vec3 hv(vec3 c){return Hv==1?tv(c):Hv==2?av(c):xv(c);}
vec3 hpal(float t){return t<.33?mix(vec3(.1,1.3,.25),vec3(1.8,1.7,.15),t*3.):t<.66?mix(vec3(1.8,1.7,.15),vec3(2.1,.75,.06),t*3.-1.):mix(vec3(2.1,.75,.06),vec3(2.3,.12,.06),t*3.-2.);}
`;

/** The vision's pixel (VISION), given c, n, V, P and fc: the enemies' glow (ht, hc), of which each keeps its share Vk (hg: all of it but on a xeno's prey up close, prey/data.ts, whose own colours show instead on what moves, FLESH, and on what is round it: its arms, its gun, its blood; under 0, one who fell there: his colours alone, by 1 + Vk), the glow through what hides them (xr), the world in the vision's colours. The loop is bounded by Ve's size, with a break at Vn: bounded by the uniform itself, it cost an M2 up to 28 ms a frame. */
export const VISION_PIXEL = `#ifdef VISION
if(Vn>0){
vec3 xd=P-E;float xa=max(dot(xd.xz,xd.xz),1e-4);
float hh=0.,hc=0.,hg=0.;for(int i=0;i<16;i++){if(i>=Vn-1)break;vec4 e=Ve[i];float cw=step(50.,abs(e.w)),eh=abs(e.w)-100.*cw;vec2 dq=P.xz-e.xz;float reach=Hv==2||cw>.5?1.4:.5;float hi=step(dot(dq,dq),reach)*step(e.y+.03,P.y)*step(P.y,e.y+eh);hc=max(hc,hi*cw);hi*=1.-cw;ht=max(ht,hi*step(0.,Vk[i]));hg=max(hg,hi*max(Vk[i],0.));
#ifdef FLESH
if(Vk[i]<1.){vec3 dv=vec3(dq.x,P.y-clamp(P.y,e.y,e.y+eh),dq.y);ht=max(ht,(1.-abs(Vk[i]))*(1.-smoothstep(${TRUE_IN.toFixed(1)},${TRUE_OUT.toFixed(1)},length(dv))));}
#endif
float hf=(P.y-e.y)/eh;float rd=length(dq),vo=exp(-(hf-.56)*(hf-.56)*25.)*(1.-smoothstep(.24,.44,rd)),hbd=max(1.-abs(hf-.68)*1.6+1.1*vo,step(.85,hf)*mix(.8,.45,smoothstep(.9,1.,hf)));float hb=mix(mix(hbd,.42,smoothstep(.76,.85,hf)),mix(.15,.45,smoothstep(.45,.75,hf)),smoothstep(.19,.26,rd));hh=max(hh,hi*clamp(hb*(.7+.3*abs(dot(n,V))),0.,1.));
if(e.w>0.||cw>.5)continue;float xs=max(dot(e.xz-E.xz,xd.xz)/xa,0.);vec3 xp=E+xd*xs;float xh=eh*.5;float halo=Hv==2?.9:.34;xr=max(xr,(1.-smoothstep(halo*.35,halo,length(xp.xz-e.xz)))*(1.-smoothstep(.8,1.,abs(xp.y-e.y-xh)/xh)));}
#ifdef FLESH
vec3 cv=mix(hv(c),c,ht);
#else
vec3 cv=hv(c);ht=hg;
#endif
c=mix(cv,Hv==2?vec3(.15,2.,1.8)*(.7+.5*abs(dot(n,V))):Hv==1?hpal(hh):vec3(2.4,1.,.3)*(.45+.55*abs(dot(n,V))),hg);c=mix(c,Hv==2?vec3(.1,1.8,2.):Hv==1?vec3(2.,.75,.06):vec3(2.,.75,.2),xr*(.6+.15*sin(T*7.)));c=mix(c,vec3(.03,.1,.55)*(.6+.4*abs(dot(n,V))),hc);fc=hv(fc);}
#endif
`;

/**
 * The pixel-art mode's places in each scene shader (FRAG, the simple program's flatFrag(), the
 * palms' LEAVES): PIXEL_LIGHT where the lit colour c is final, before the haze and the vision;
 * PIXEL_OUT where o is written for good. GLSL comments on their own line, harmless as they stand;
 * the mode's twins (Programs.twinOf with PIXEL) put their code there, by these same constants.
 * The globe's early return is not covered. PIXEL_SKY, in FRAG alone: where the sky's colour gk
 * along the view (kd) is known, before the sky's and the faded brushes' early returns use it.
 */
export const PIXEL_LIGHT = '//PIXEL_LIGHT\n';
export const PIXEL_OUT = '//PIXEL_OUT\n';
/** In a scenery's GLSL whose loose ground takes no ink (SceneryShader.bareGround): the G-buffer's twin marks it. */
export const PIXEL_GROUND = '//PIXEL_GROUND\n';
/** What the layer of such ground adds to its texture's: under a half, so the same texture is read. */
export const LOOSE = 0.25;
export const PIXEL_SKY = '//PIXEL_SKY\n';
/**
 * Where FRAG knows how far a pixel spans, before what fades with it reads it: PIXEL_RAY, a sky
 * pixel's angle kp; PIXEL_TILE, the slopes gx and gy of the regolith's tile; PIXEL_RELIEF, the
 * texels fs under a pixel, which the bump fades with.
 */
export const PIXEL_RAY = '//PIXEL_RAY\n';
export const PIXEL_TILE = '//PIXEL_TILE\n';
export const PIXEL_RELIEF = '//PIXEL_RELIEF\n';
/**
 * PIXEL_SEA, in Landfall's sea (landfall/water.ts), which returns before the others: where its
 * fresnel fr and its haze fz are known, before both of its passes (Z) read them.
 */
export const PIXEL_SEA = '//PIXEL_SEA\n';
/** PIXEL_DEPTH, in the sea: where its foam is known, before the depth d tints what it lets through and its own colour. */
export const PIXEL_DEPTH = '//PIXEL_DEPTH\n';

/**
 * PIXEL_PLUME, in Landfall's flames (landfall/water.ts PLUME), where their f is final;
 * PIXEL_SMOKE, in its smoke, where its opacity a and its colour c are. Both return before the others.
 */
export const PIXEL_PLUME = '//PIXEL_PLUME\n';
export const PIXEL_SMOKE = '//PIXEL_SMOKE\n';

/**
 * The pixel mode's ordered dither (pxd()): the threshold of the pixel's place in a 4 x 4 Bayer
 * matrix, 1/32 to 31/32, so a share cut into steps (floor(x * n + pxd()) / n) keeps its mean and
 * its steps' edges break into a fixed, even pattern rather than a smooth ramp. The smoke's look
 * (the user, 2026-12-15: a solid cloud, a thin dithered fringe): pxs(), whole where its opacity a
 * passes 1 / k and nothing under, a fringe two pixels wide (fwidth()) dithered round that edge;
 * pxg(), a colour's brightness rounded to half an octave, so a cloud's lit top, middle and
 * shadowed underside are two or three flat greys. Anchored to the
 * screen's pixels, the pattern does not crawl from frame to frame.
 */
export const DITHER = `float pxd(){uvec2 q=uvec2(gl_FragCoord.xy)&3u;uint x=q.x^q.y;return(float(((x&1u)<<3)|((q.y&1u)<<2)|(x&2u)|((q.y&2u)>>1))+.5)/16.;}
float pxs(float a,float k){return step(pxd(),clamp((a-1./k)/max(fwidth(a)*2.,1e-4)+.5,0.,1.));}
vec3 pxg(vec3 c){float l=max(dot(c,vec3(.3,.59,.11)),1e-4);return c*exp2(floor(log2(l)*2.+.5)/2.)/l;}
`;

/**
 * The champion's gold (Au, GOLD): his lit brightness in the metal's colour, the sky it mirrors along
 * r (k), more at grazing (fr), and the sun's glint (his suit is the skin's layer too, which left
 * him half black); only on his pixels (rule 13), only in the program of what moves (FLESH, rule
 * 14). Au is set on his armour's draws alone (Draw.g, fill.ts; the user, 2026-12-19).
 */
const GILD = `#ifdef FLESH
if(Au>0.){float y=dot(c,vec3(.3,.59,.11)),ks=dot(k,vec3(.3,.4,.3));c=mix(c,${v3(GOLD.rgb)}*(${f(GOLD.lift)}+${f(GOLD.gain)}*y+ks*(${f(GOLD.sky[0])}+${f(GOLD.sky[1])}*fr))+${v3(GOLD.glint)}*X*sv*sd*${f(GOLD.shine)}*pow(max(dot(r,O),0.),${f(GOLD.sharp)}),Au);}
#endif
`;

/** The power-up's and the fury's tints over the colour c, given n and V, and the champion's gold. */
export const GLOW = `c=mix(c,vec3(2.,.45,.03),Gp*(.55+.45*sin(T*14.)));c=mix(c,vec3(1.5,.22,.16)*(.3+dot(c,vec3(.3,.5,.2))),Fu*.22)+Fu*(.75+.25*sin(T*4.))*vec3(1.6,.12,.06)*pow(max(1.-abs(dot(n,V)),0.),2.);
${GILD}`;

/** The clear sky's gradient c at the height h of the direction (clearSky()): the horizon H[4] to the zenith H[3], and the haze band over the horizon. */
export const SKY_RAMP = `vec3 c=mix(H[4],H[3],pow(clamp(h,0.,1.),.5));
c=mix(c,H[4]*1.08,exp(-abs(h)*7.));
`;

/** The sky's colour toward d (K1's default body), with `stars`, the GLSL of a scenery that shows them (hook('stars'), px). */
export const clearSky = (stars: string) => `float h=d.y,k=max(dot(d,O),0.);
${SKY_RAMP}${stars}return c+X*((.1+.9*clamp(H[4].g*1.2,0.,1.))*(.2*pow(k,24.)+.05*pow(k,4.))+2.*smoothstep(.9993,.9997,k));
`;

/** The sky's colour toward d (clearSky()) with no scenery's stars: the simple program's (shader/flat.ts). */
export const CLEAR_SKY = clearSky('');
