// The programs of the light in the air (index.ts): the march, its blur, and its laying over the picture.
import { NOTHING } from '../render/constants';
import type { Well } from '../render/scene';
import { BEAMS, BEAMS_HEAD } from './beams';
import { f } from './number';
import { APART, CLEAR, EYE, FADE, FORWARD, STEPS, WELL } from './data';

/** How much a pixel at distance b counts for one at a. */
const NEAR = `float nr(float a,float b){float k=(a-b)/(${f(APART[0])}*min(a,b)+${f(APART[1])});return 1./(1.+k*k*k*k);}`;

/** Light next to shade counts, shade next to light takes back. */
const BESIDE = `v=v*(1.-r1)-${f(CLEAR)}*r1*(1.-v);`;
/** Light with shade on two opposite sides counts (Air.between): y is the place across the point from the first. */
const BETWEEN = `y=2.*w-y;v*=(1.-r1)*(1.-texture(D,vec4(y.xy*.5+.5,0,y.z*.5+.4996)))*smoothstep(${f(EYE[0])},${f(EYE[1])},t);`;

/**
 * The beam in a well, worked out from its cylinder, as its pool of sun and its painted beam are (caves/day/rays.ts): the shadow map
 * lets no sun down one. q: the place across it, k: how far out of its middle, its edge as uneven as the pool's. Not over the eye
 * itself: in the beam he sees no veil.
 */
const wellOf = ({ mouth: [x, y, z], r, foot, top, lean }: Well) => `
{vec2 n=vec2(${f(lean[0])},${f(lean[1])}),a=E.xz-vec2(${f(x)},${f(z)})-n*(E.y-${f(y)}),b=d.xz-n*d.y;float A=max(dot(b,b),1e-5),B=dot(a,b),C=B*B-A*(dot(a,a)-${f(+(r * r * 1.2).toFixed(3))});if(C>0.){C=sqrt(C);
float g=(${f(foot)}-E.y)/d.y,h=(${f(top)}-E.y)/d.y,s=max(max((-B-C)/A,min(g,h)),0.),e=min(min((C-B)/A,max(g,h)),far),l=(e-s)/${f(STEPS)},m=0.;if(e>s){
for(int i=0;i<${STEPS};i++){float t=s+l*(float(i)+(float(r)+.5)/16.);vec2 q=a+b*t;float w=atan(q.y,q.x),k=length(q)*(1.+.05*sin(w*3.+1.)+.035*sin(w*7.))/${f(r)};
m+=(1.-smoothstep(${f(WELL.core)},1.,k))*(1.+${f(WELL.strands)}*k*sin(w*5.+k*3.))*smoothstep(${f(EYE[0])},${f(EYE[1])},t)*(1.-smoothstep(${f(1 - FADE)},1.,t/Ar.y));}
o.x+=m*l*${f(WELL.gain)};}}}`;

/**
 * The march. G: the pixel mode's G-buffer (pixel/gbuffer.ts), its distance in z; D: the shadow maps, the sun's wide one on layer 0, seen
 * by W; Av: the view rays, right, up, forward; Lo, Hi: the air's box; Ar: the ring, the reach; Sz: the target's size.
 * Each point of the ray is set against another near it, or two (`between`), at its own height, where open ground does not shade itself. That place comes from the point's rank among the
 * square's 16 rays (the additive recurrence of the plastic number), so that the square covers the disc evenly.
 * x: metres of such air, toward the sun more; y: the distance, no further than the reach.
 */
export const marchOf = (
  between = false,
  wells: readonly Well[] = [],
  beams = false,
) => `#version 300 es
precision highp float;precision highp sampler2DArrayShadow;uniform sampler2D G;uniform sampler2DArrayShadow D;uniform mat4 W;
uniform vec3 E,O,Av[3],Lo,Hi;uniform vec2 Ar,Sz;out vec4 o;${beams ? BEAMS_HEAD : ''}
void main(){
vec2 u=gl_FragCoord.xy/Sz;vec4 g=abs(texelFetch(G,ivec2(u*vec2(textureSize(G,0))),0));float far=g.w<${f(NOTHING)}?Ar.y:min(g.z,Ar.y);
vec3 d=normalize(Av[2]+(u.x*2.-1.)*Av[0]+(u.y*2.-1.)*Av[1])+1e-6;
vec3 a=(Lo-E)/d,b=(Hi-E)/d,lo=min(a,b),hi=max(a,b);float s=max(max(lo.x,lo.y),max(lo.z,0.)),e=min(min(hi.x,hi.y),min(hi.z,far));
o=vec4(0,far,0,0);
ivec2 p=ivec2(gl_FragCoord.xy)&3;int r=((p.x^p.y)&1)*8+(p.y&1)*4+(((p.x^p.y)>>1)&1)*2+((p.y>>1)&1);
if(e>s){vec3 c=(W*vec4(E,1)).xyz,k=(W*vec4(d,0)).xyz;float l=(e-s)/${f(STEPS)},sum=0.;
for(int i=0;i<${STEPS};i++){float t=s+l*(float(i)+(float(r)+.5)/16.);vec3 w=c+k*t;
float v=texture(D,vec4(w.xy*.5+.5,0,w.z*.5+.4996));
vec2 h=fract(float(i*16+r)*vec2(.7548777,.5698403)+.5);h=vec2(cos(h.x*6.28319),sin(h.x*6.28319))*sqrt(.04+.96*h.y)*Ar.x;vec3 y=w+W[0].xyz*h.x+W[2].xyz*h.y;
float r1=texture(D,vec4(y.xy*.5+.5,0,y.z*.5+.4996));${between ? BETWEEN : BESIDE}
vec2 m=abs(w.xy);sum+=v*(1.-smoothstep(${f(1 - FADE)},1.,t/Ar.y))*(1.-smoothstep(.8,1.,max(m.x,m.y)));}
o.x=max(sum,0.)*l*(1.+${f(FORWARD.more)}*pow(max(dot(d,O),0.),${f(FORWARD.exp)}));}${wells.map(wellOf).join('')}${beams ? BEAMS : ''}}`;

/** One box blur of 4 x 4 pixels from Of, pixels unlike in distance left out: from -2, then -1, the two are centred. */
export const BLUR = `#version 300 es
precision highp float;uniform sampler2D S;uniform int Of;out vec4 o;
${NEAR}
void main(){ivec2 q=ivec2(gl_FragCoord.xy),z=textureSize(S,0)-1;float d=texelFetch(S,q,0).y,s=0.,n=0.;
for(int i=0;i<16;i++){vec2 b=texelFetch(S,clamp(q+ivec2(i&3,i>>2)+Of,ivec2(0),z),0).xy;float w=nr(d,b.y);s+=b.x*w;n+=w;}
o=vec4(s/max(n,1e-4),d,0,0);}`;

/** The beams' light, added to the picture: S taken between its four nearest pixels, by distance too. X: the sun's colour; Ar: the power, the most, the reach. */
export const LAY = `#version 300 es
precision highp float;uniform sampler2D S,G;uniform vec3 X,Ar;uniform vec2 Sz;out vec4 o;
${NEAR}
void main(){vec4 g=abs(texelFetch(G,ivec2(gl_FragCoord.xy),0));float d=g.w<${f(NOTHING)}?Ar.z:min(g.z,Ar.z),s=0.,n=0.;
ivec2 z=textureSize(S,0);vec2 u=gl_FragCoord.xy/Sz*vec2(z)-.5,t=fract(u);ivec2 q=ivec2(floor(u));
for(int i=0;i<4;i++){ivec2 c=ivec2(i&1,i>>1);vec2 b=texelFetch(S,clamp(q+c,ivec2(0),z-1),0).xy,m=mix(1.-t,t,vec2(c));float w=m.x*m.y*nr(d,b.y)+1e-5;s+=b.x*w;n+=w;}
o=vec4(X*Ar.y*(1.-exp(-s/n*Ar.x/Ar.y)),0);}`;
