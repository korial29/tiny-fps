// The shaders of the halberd's blades of energy (pass.ts): the body, a mesh; and its core and halo, worked out per pixel from
// how near the pixel's ray goes by the core's line, so that both are as round from the edge of the blade as from its side.
import { LASER as L } from '../data/laser';
import { KIND } from '../../render/pixel/gbuffer';
import type { Light, Place } from './shape';

/** A GLSL float literal, and a vector's. */
const f = (x: number) => (Number.isInteger(x) ? `${x}.` : `${+x.toFixed(5)}`);
const v3 = (c: readonly number[]) => `vec${c.length}(${c.map(f).join(',')})`;

/** Q: its turn, H: where its butt is and how much of its light is left. qr() turns a place by q. */
const HEAD = `#version 300 es
precision highp float;uniform mat4 m;uniform vec4 Q,H;uniform vec3 E;uniform float C;
vec3 qr(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
`;
/** W: the waves' turns, F: the fog, V: 1 in a vision, which greys all, L: how bright. out(): the colour `c` (times its alpha) and what it hides, `d` metres off. */
const OUT = `uniform vec2 W;uniform vec4 F;uniform float V,L;layout(location=0) out vec4 o;
float sh(float s){return 1.+${f(L.moves)}*(${L.waves.map(([k], i) => `sin(6.2832*(s*${f(k)}-W.${'xy'[i]}))`).join('+')});}
void put(vec3 c,float a,float d){c=mix(F.rgb*a,c*L,exp(-F.a*d));c=mix(c,vec3(dot(c,vec3(.5,.3,.2))),V*.8);o=vec4(c,a)*H.w;}
`;

export const BODY_VERT = `${HEAD}layout(location=0) in vec4 p;out vec3 P;out vec2 K;
void main(){P=H.xyz+qr(Q,p.xyz);K=vec2(p.w,p.x*.6+p.y);gl_Position=m*vec4(P,1);}`;
/** It hides more toward its edge, and where the ray goes a longer way through it. */
export const BODY_FRAG = `${HEAD}${OUT}in vec3 P;in vec2 K;
void main(){vec3 e=E-P,n=cross(dFdx(P),dFdy(P));float d=length(e),k=clamp(K.x,0.,1.);k*=k;
float a=mix(${L.hides.map(f)},k),c=abs(dot(n,e))/max(length(n)*d,1e-9);a=1.-pow(1.-a,1./max(c,${f(1 / L.deep)}));
vec3 c0=mix(${v3(L.root)},${v3(L.edge)},k)*sh(K.y);c0+=C*${f(L.charged.white)}*(${v3(L.core)}*.6-c0);put(c0*a,a,d);}`;

/** The shaders of the cores and the halo along `lines` (shape.ts), in the light `L`: [vertex, fragment]. */
export const glow = (lines: readonly [Place, Place][], L: Light): [string, string] => {
  const N = lines.length;
  const LIST = (i: 0 | 1) =>
    `const vec4 ${'AB'[i]}[${N}]=vec4[${N}](${lines.map(l => v3(l[i])).join(',')});`;
  /**
   * A rectangle on the screen round the lines and the halo's reach; all of the screen when one of their ends is by the eye, and
   * none of it when all are behind. The ray of each corner (J: the camera's right and up to the frame's borders, and ahead) in the halberd's frame.
   */
  const vert = `${HEAD}${LIST(0)}${LIST(1)}const int kn=${2 * N};uniform vec3 J[3];out vec3 D;flat out vec3 e;out vec3 G;
void main(){vec2 lo=vec2(1e4),hi=vec2(-1e4),s=${f(L.far.reach)}*(1.+C*${f(L.charged.reach)})*vec2(length(vec3(m[0][0],m[1][0],m[2][0])),length(vec3(m[0][1],m[1][1],m[2][1])));float a=0.,b=0.;
for(int i=0;i<kn;i++){vec4 c=m*vec4(H.xyz+qr(Q,(i<${N}?A[i]:B[i-${N}]).xyz),1);if(c.w<.3){a=1.;continue;}b=1.;vec2 q=c.xy/c.w,r=s/max(c.w-${f(L.far.reach)}*(1.+C*${f(L.charged.reach)}),.05);lo=min(lo,q-r);hi=max(hi,q+r);}
if(a*b>0.){lo=vec2(-1);hi=vec2(1);}
vec2 q=b>0.?clamp(mix(lo,hi,vec2(gl_VertexID&1,gl_VertexID>>1)),-1.,1.):vec2(2);
vec4 u=vec4(-Q.xyz,Q.w);G=J[2]+q.x*J[0]+q.y*J[1];D=qr(u,G);e=qr(u,E-H.xyz);gl_Position=vec4(q,0,1);}`;
  /**
   * r: the least distance from the ray to a piece of the lines, t: how far along the ray, y: how high on the halberd. It is
   * tested against the scene from a little nearer the eye the further from the core, so what it touches takes its light and nothing cuts it straight.
   * With M, only its brightest part, for the G-buffer (o1, pixel/gbuffer.ts): it glows, so what is behind draws no line nor shade over it.
   */
  const frag = `${HEAD}${OUT}${LIST(0)}${LIST(1)}const int kn=${N};in vec3 D;flat in vec3 e;in vec3 G;layout(location=1) out vec4 o1;uniform float M;
void main(){vec3 d=normalize(D);float r=1e4,t=0.,y=0.,g=0.,z=length(fwidth(d));
for(int i=0;i<kn;i++){vec3 u=B[i].xyz-A[i].xyz,w=A[i].xyz-e;float ud=dot(u,d),uu=dot(u,u),s=clamp((dot(w,d)*ud-dot(w,u))/max(uu-ud*ud,1e-7),0.,1.);
vec3 p=w+u*s;float k=max(dot(p,d),.02),l=length(p-d*k);if(l<r){r=l;t=k;vec3 h=p+e;y=h.x*.6+h.y;g=mix(A[i].w,B[i].w,s);}}
float R=1.+C*${f(L.charged.reach)},Hf=1.+C*${f(L.charged.half)},N=1.+C*${f(L.charged.close)};if(r>${f(L.far.reach)}*R)discard;
vec4 c=m*vec4(E+normalize(G)*max(t-.004-.9*r,.02),1);gl_FragDepth=clamp(c.z/c.w*.5+.5,0.,1.);
float x=z*t*.7,h=max(${f(L.half)}*g*Hf,x*${f(L.least)}*(.4+.6*g)),q=(1.-smoothstep(h-.5*x,h+x+.0015,r))*min(1.,${f(L.half * 3)}*(.3+.7*g)/h),n=(.35+.65*g)*exp(-r*r*${f(0.5 / L.close.wide ** 2)}/(N*N)),b=1.-r*${f(1 / L.far.reach)}/R;b*=b;
float a=1.-(1.-q)*(1.-${f(L.close.hides)}*n)*(1.-${f(L.far.hides)}*b*b),v=sh(y)*(1.+C*${f(L.charged.hides)});
put(q*mix(${v3(L.soft)},${v3(L.core)},clamp(${f(L.half * 2)}/h-.6,0.,1.))+(1.-q)*v*(n*${v3(L.close.rgb)}*${f(L.close.hides)}+b*${v3(L.far.rgb)}*${f(L.far.hides)}),a,t);
if(M>0.&&max(q,n)*H.w<.4)discard;o1=vec4(0,0,t,${KIND.REST});}`;
  return [vert, frag];
};
