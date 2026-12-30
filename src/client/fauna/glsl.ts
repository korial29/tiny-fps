// The fauna's own programs: one vertex shader for the three kinds, which poses each copy from sixteen numbers
// (pose.ts), and a fragment shader of the simple program's pieces (render/shader/flat.ts, rule 16 of
// docs/PERFORMANCE.md): the vertex's colour, the light with its shadow, the haze, the visions.
import type { FlatPieces } from '../render/shader/flat';
import { CRAB } from './data';
import { SHOULDER, WRIST } from './shape/gull';
import { PART } from './shape/tube';

const f = (v: number) => v.toFixed(4);

/**
 * Ia: the copy's place, its size. Ib: its yaw, pitch, bank, and how bright its colours are, under zero past
 * the reach of pixel art's ink (INKED). Then by kind:
 * the gull's Ic: shoulder, wrist, how far the wings are folded, the legs down; Id: the head's turn and nod,
 * the hand swept back, how much more one wing beats. The crab's Ic: where it is in a step, how much of the
 * gait shows, its left and right claw raised. The butterfly's Ic.x: its wings' angle; Id: their colour.
 */
/** Where the leg t of a crab is in its step: s along it, l how far lifted. */
const GAIT = `int i=t-${PART.STEP};float g=fract(Ic.x+.5*float((i+i/4)&1)+.07*float(i)),s=g<.5?.5-2.*g:2.*g-1.5,l=g<.5?0.:sin((g-.5)*6.2832);`;
const TURN = `mat2 r2(float a){float s=sin(a),c=cos(a);return mat2(c,s,-s,c);}`;

export const FAUNA_VERT = `#version 300 es
layout(location=0)in vec4 p;layout(location=1)in vec4 n;layout(location=2)in vec3 q;layout(location=3)in vec3 qn;layout(location=4)in vec3 k;
layout(location=5)in vec4 Ia;layout(location=6)in vec4 Ib;layout(location=7)in vec4 Ic;layout(location=8)in vec4 Id;
uniform mat4 m;out vec3 P,N,Rp;out vec4 C;out float Wa;
${TURN}
void main(){
vec3 x=p.xyz,y=n.xyz,c=k*abs(Ib.w);int t=int(p.w+.5);float u=n.w,side=x.x<0.?-1.:1.;Wa=0.;
if(t==${PART.WING}){
// Two joints: the shoulder, then the wrist past ${WRIST} m, bent over 6 cm of it.
float a=Ic.x*(1.+side*Id.w),h=smoothstep(${f(WRIST - 0.03)},${f(WRIST + 0.03)},u),e=max(u-${f(WRIST)},0.);
vec2 d=vec2(min(u,${f(WRIST)})*cos(a)+e*cos(a+Ic.y),min(u,${f(WRIST)})*sin(a)+e*sin(a+Ic.y));
float b=a+Ic.y*h,o=x.y-${f(SHOULDER[1])};
x=vec3(side*(${f(SHOULDER[0])}+d.x-sin(b)*o),${f(SHOULDER[1])}+d.y+cos(b)*o,x.z+Id.z*(e+.25*u));
y.x*=side;y.xy=r2(b)*y.xy;y.x*=side;
x=mix(x,q,Ic.z);y=mix(y,qn,Ic.z);
}else if(t==${PART.TRUNK}){
x=mix(x,q,Ic.z);y=mix(y,qn,Ic.z);
vec3 o=mix(vec3(0,.01,-.18),vec3(0,.1,-.14),Ic.z);x-=o;x.yz=r2(Id.y*u)*x.yz;y.yz=r2(Id.y*u)*y.yz;x.xz=r2(-Id.x*u)*x.xz;y.xz=r2(-Id.x*u)*y.xz;x+=o;
}else if(t==${PART.LEG}){x=mix(x,q,Ic.w);y=mix(y,qn,Ic.w);
}else if(t==${PART.CLAW}){float a=(side<0.?Ic.z:Ic.w)*u;vec3 o=vec3(0,.05,-.03);x-=o;x.yz=r2(a)*x.yz;y.yz=r2(a)*y.yz;x+=o;
}else if(t>=${PART.STEP}&&t<${PART.BUG}){
// Each foot bears it for half a step, still on the ground as the body goes by, then swings on: neighbours by turns.
${GAIT}x.x+=u*Ic.y*s*${f(CRAB.stride)};x.y+=u*u*Ic.y*l*.022;
}else if(t==${PART.SAIL}){float a=Ic.x-(1.-u)*.16;y.x*=side;x.x*=side;x.xy=r2(a)*x.xy;y.xy=r2(a)*y.xy;y.x*=side;x.x*=side;c=k*Id.xyz*abs(Ib.w);Wa=1.;}
if(t==${PART.SHELL}||t==${PART.CLAW})x.y+=Ic.y*.004*sin(Ic.x*12.566);
x.xy=r2(Ib.z)*x.xy;y.xy=r2(Ib.z)*y.xy;x.yz=r2(Ib.y)*x.yz;y.yz=r2(Ib.y)*y.yz;x.xz=r2(-Ib.x)*x.xz;y.xz=r2(-Ib.x)*y.xz;
P=Ia.xyz+x*Ia.w;N=y;Rp=x;C=vec4(c.xy,Ib.w<0.?-2.:-1.,c.z);gl_Position=m*vec4(P,1);}`;

/**
 * A crab's shade on the sand, multiplied into it: under its shell, thrown the sun's way, and at each foot, fainter as
 * the foot lifts. In place of a shadow in the map, whose bias is higher than a crab: it had none, or one off its feet.
 */
export const SHADE_VERT = `#version 300 es
layout(location=0)in vec4 p;layout(location=1)in vec4 n;layout(location=4)in vec3 k;
layout(location=5)in vec4 Ia;layout(location=6)in vec4 Ib;layout(location=7)in vec4 Ic;layout(location=8)in vec4 Id;
uniform mat4 m;uniform vec3 O,E;out vec2 Q;out float K;
${TURN}
void main(){
vec3 x=p.xyz;int t=int(p.w+.5);Q=n.xy;K=k.z*Id.x;
if(t>=${PART.STEP}){${GAIT}x.x+=Ic.y*s*${f(CRAB.stride)};K*=1.-.8*Ic.y*l;}
x.xz+=Q*k.xy;x.xy=r2(Ib.z)*x.xy;x.yz=r2(Ib.y)*x.yz;x.xz=r2(-Ib.x)*x.xz;
if(t<${PART.STEP})x.xz-=O.xz/max(O.y,.4)*${f(CRAB.ride)};
// Two centimetres nearer the eye, in front of the sand: no polygon offset, which the frame has set for the sea.
x=Ia.xyz+x*Ia.w;gl_Position=m*vec4(x+normalize(E-x)*.02,1);}`;
export const SHADE_FRAG = `#version 300 es
precision mediump float;in vec2 Q;in float K;out vec4 o;void main(){o=vec4(vec3(1.-K*(1.-smoothstep(0.,1.,dot(Q,Q)))),1);}`;

/** Their pixel: painted, lit, in its shadow, in the haze. Its normal may vanish as a wing folds: never divided by zero. Wa: a leaf-thin wing, lit on the side seen. */
export const faunaFrag = (p: FlatPieces, sight: boolean) => `#version 300 es
${sight ? '#define VISION\n' : ''}${p.HEAD}${p.EASE}${p.FY_LAND}
${p.SPECS}#ifdef VISION
${p.VISION_HEAD}#endif
void main(){
float L=-1.,s=0.,g=0.,kb=0.;vec3 c=C.xyw,n=N/max(length(N),1e-4),y=vec3(1),V=normalize(E-P);if(Wa>.5&&dot(n,V)<0.)n=-n;vec3 m=n,w=n,sw=y;
${p.SUN}
${p.SHADE}
${p.SPEC_OF}
${p.LIGHT}
c=c*e(l)+e(sp*R.x);
${p.PIXEL_LIGHT}${p.FOG_AT},ht=0.;float xr=0.;vec3 fc=F.rgb;
${p.VISION_PIXEL}o=vec4(${p.HAZE},1);
${p.PIXEL_OUT}}`;

/** In a shadow map: depth alone. */
export const FAUNA_DEPTH = `#version 300 es
precision mediump float;void main(){}`;
