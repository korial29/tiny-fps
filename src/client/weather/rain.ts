// The rain's own programs (pass.ts): its drops as streaks in the world, and the splashes they make. No vertex of
// theirs is stored: each is worked out from its number and the clock.
import { LIFT } from '../landfall/data';
import { glf } from '../landfall/water';
import { RAIN, SPLASH } from './data';
import { ROOF_GLSL } from './glsl';
import { SWELL_GLSL } from './swell';

const fall = Math.hypot(...RAIN);
const DOWN = `vec3(${RAIN.map(v => glf(v / fall)).join(',')})`;

/** r3(): three numbers in [0, 1) of a drop's own. */
const RANDOM = `vec3 r3(uint i){uvec3 u=uvec3(i*1597334673u+7u,i*3812015801u+13u,i*2798796415u+29u);u^=u>>15;u*=2246822519u;u^=u>>13;u*=3266489917u;u^=u>>16;return vec3(u)*2.3283064e-10;}
`;

/**
 * The streaks. Bx: the box round the eye, its side, its height, a streak's length and width; Of: how far the rain has
 * come, within a box; Px: a pixel's angle; Al: the opacity. A drop is at its own place of the box, which repeats
 * through the world: the eye goes through it, and turning drags nothing. Under a roof, or in the sea, it is nowhere.
 */
export const RAIN_VERT = `#version 300 es
uniform mat4 m;uniform vec3 E,Of;uniform vec4 Bx;uniform float Px,Al;out float a;out vec2 U;
${ROOF_GLSL}${RANDOM}void main(){vec3 r=r3(uint(gl_InstanceID)),B=Bx.xyx,p=E+mod(r*B+Of-E+B*.5,B)-B*.5;
int k=gl_VertexID;U=vec2(k==1||k==2||k==4?1.:-1.,k>1&&k!=3?1.:0.);
vec3 q=p-E;float l=length(q),w=max(Bx.w,Px*l*.55),g=fract(r.x*91.7);
a=Al*(.55+.45*g)*max(Bx.w/w,.38)*smoothstep(.04,.14,l/Bx.x)*smoothstep(.5,.4,max(abs(q.x),abs(q.z))/Bx.x);
gl_Position=vec4(2,2,2,1);if(p.y<max(rf(p.xz),0.)||a<=.01)return;
vec3 s=normalize(cross(${DOWN},q));gl_Position=m*vec4(p+s*U.x*w-${DOWN}*U.y*Bx.z*(.7+.6*g),1);}`;

/** Lc: the sky's light on it. Brightest along its middle, thin at its two ends. */
export const RAIN_FRAG = `#version 300 es
precision highp float;in float a;in vec2 U;uniform vec3 Lc;layout(location=0)out vec4 o;
void main(){float k=a*(1.-.6*abs(U.x))*smoothstep(0.,.2,U.y)*smoothstep(1.,.6,U.y);o=vec4(Lc*k,k);}`;

/**
 * The splashes: each in turn at a new place of the box round the eye, on what stands highest there, or on the sea as it
 * swells: a square facing the eye, its foot on the ground.
 */
export const SPLASH_VERT = `#version 300 es
uniform mat4 m;uniform vec3 E;uniform float T,Px;out vec3 U;out float a;
${ROOF_GLSL}${SWELL_GLSL}${RANDOM}void main(){uint i=uint(gl_InstanceID);vec3 r=r3(i);float u=T/${glf(SPLASH.life)}+r.x*37.,t=fract(u);
vec2 b=r3(i*131u+uint(mod(floor(u),4096.))).xy*${glf(SPLASH.side)},e=E.xz,p=e+mod(b-e+${glf(SPLASH.side / 2)},${glf(SPLASH.side)})-${glf(SPLASH.side / 2)};
float y=rf(p),H,s=${glf(SPLASH.land)};vec2 g;if(y<${glf(LIFT)}){y=${glf(LIFT)}+sw(p,${glf(LIFT)}-y,H,g);s=${glf(SPLASH.sea)};}
s*=.7+.6*r.y;vec3 c=vec3(p.x,y,p.y);float l=length(c-E);s=max(s,Px*l*1.6);
int k=gl_VertexID;U=vec3(k==1||k==2||k==4?1.:-1.,k>1&&k!=3?1.:0.,t);
a=smoothstep(.5,.3,length(p-e)/${glf(SPLASH.side)})*smoothstep(.3,1.,l);
vec3 x=normalize(vec3(E.z-c.z,0,c.x-E.x)+1e-5);gl_Position=m*vec4(c+(x*U.x+vec3(0,U.y*1.2+.06,0))*s,1);}`;

/** A crown: its two sides open and sink as thin strokes over a ring that opens on the ground. */
export const SPLASH_FRAG = `#version 300 es
precision highp float;in vec3 U;in float a;uniform vec3 Lc;layout(location=0)out vec4 o;
void main(){float t=U.z,x=abs(U.x),y=U.y,h=.85*sin(min(t*1.5+.25,1.)*3.1416);
float k=smoothstep(.12,.03,abs(x-.12-.45*t-.4*y))*step(y,h)*smoothstep(0.,.1,y);
float r=length(U.xy*vec2(1.,3.8)-vec2(0,.25));k=max(k,.6*smoothstep(.14,.03,abs(r-.2-.7*t)));
k*=a*.6*(1.-t*t);if(k<.01)discard;o=vec4(Lc*k,k);}`;

