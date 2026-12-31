// The programs of a shell's burst in the sea (pass.ts): the column of water flung up and falling back, its flash and its
// mist, then the foam it leaves. No vertex is stored: each is worked out from its number and the burst's age.
import { LIFT } from '../../landfall/data';
import { glf } from '../../landfall/water';
import { AIR, RAIN } from '../../weather/data';
import { ROOF_GLSL } from '../../weather/glsl';
import { SWELL_GLSL } from '../../weather/swell';
import { COLUMN, FLASH, FOAM } from './data';

const vec = (v: readonly number[]) => `vec3(${v.map(glf).join(',')})`;
const { jets, drops, mist } = COLUMN;
/** The sprites of a burst, the flash the last; the foam's vertices. */
export const SPRITES = jets + drops + mist + 1;
export const FOAM_VERTS = FOAM.rings * FOAM.slices * 6;

/**
 * B: the burst's place (x, z), its age (s) and its own number; Z: its size. lv(): the swelling sea's height there, as the
 * splashes of the rain have it (weather/rain.ts).
 */
const HEAD = `#version 300 es
uniform mat4 m;uniform vec3 E;uniform float T;uniform vec4 B;uniform float Z;
${ROOF_GLSL}${SWELL_GLSL}float lv(vec2 p){float H;vec2 g;return ${glf(LIFT)}+sw(p,max(${glf(LIFT)}-rf(p),0.),H,g);}
`;
/** no(): the noise its edges are torn by; hz(): the rain's haze over a colour `d` metres off. */
const NOISE = `float hs(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=p-i;f*=f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}
float no(vec2 p){return vn(p)*.55+vn(p*2.3+7.)*.3+vn(p*5.1+3.)*.15;}
vec3 hz(vec3 c,float d){return mix(${vec(AIR.fog.slice(0, 3))},c,exp(-${glf(AIR.fog[3])}*d));}
`;

/**
 * Its sprites, by number: the jets, torn sheets of water stretched along their way; the drops round them, thin; the mist,
 * which the wind takes over the decks; the flash. V: the sprite's own square, its noise's seed, its share of life; W: its
 * opacity, its kind, how high it is, how far.
 */
export const COLUMN_VERT = `${HEAD}uniform float Px;out vec4 V;out vec4 W;
vec3 r3(uint i){uvec3 u=uvec3(i*1597334673u+7u,i*3812015801u+13u,i*2798796415u+29u);u^=u>>15;u*=2246822519u;u^=u>>13;u*=3266489917u;u^=u>>16;return vec3(u)*2.3283064e-10;}
void main(){int i=gl_InstanceID,k=gl_VertexID;uint n=uint(i)+uint(B.w*65536.)*${SPRITES}u;vec3 r=r3(n),s=r3(n+7919u*${SPRITES}u);
vec2 q=vec2(k==1||k==2||k==4?1.:-1.,k>1&&k!=3?1.:-1.);
float K=i<${jets}?0.:i<${jets + drops}?1.:i<${jets + drops + mist}?2.:3.;
float t=B.z-(K<2.?r.x*r.x*${glf(COLUMN.rise)}:K<3.?.25+.5*r.x:0.),life=K<2.?${glf(COLUMN.life)}:K<3.?${glf(COLUMN.drift)}*(.6+.4*s.x):${glf(FLASH.life)};
gl_Position=vec4(2,2,2,1);V=vec4(0);W=vec4(0);if(t<=0.||t>=life)return;
float a=6.2832*r.z,y0=lv(B.xy),u=t/life,w,l;vec2 d=vec2(cos(a),sin(a));
vec3 wind=vec3(${glf(RAIN[0])},0,${glf(RAIN[2])}),f=wind*(t-${glf(COLUMN.blown)}*(1.-exp(-t/${glf(COLUMN.blown)}))),c,v;
if(K<2.){float up=${glf(COLUMN.up)}*sqrt(Z)*(K<1.?.2+.8*sqrt(r.y):.45+.6*r.y),o=up*mix(${glf(COLUMN.aside[0])},${glf(COLUMN.aside[1])},s.x*s.x)*(K<1.?.8-.5*r.y:2.6);
float D=${glf(COLUMN.drag)},z=exp(-D*t),y=(1.-z)/D;v=vec3(d*o*z,up*z-2.*${glf(COLUMN.fall)}*t).xzy;c=vec3(d.x*o*y,up*y-${glf(COLUMN.fall)}*t*t,d.y*o*y)+vec3(d*.5*s.y*Z,0).xzy;
if(c.y<-1.2)return;
w=K<1.?(.34+.62*t)*(.7+.6*s.z)*(1.15-.65*max(s.x*s.x,r.y*r.y*.7))*Z:max(.02+.035*s.z,Px*distance(E,c+vec3(B.x,0,B.y))*.8);l=w*(K<1.?1.25:1.)+min(length(v),16.)*(K<1.?.075:.045);
W.x=(K<1.?.92*(1.-smoothstep(.35,1.,u)):.95*(1.-u))*smoothstep(-1.2,.3,c.y);
}else if(K<3.){v=vec3(0,1,0);w=(1.1+2.1*sqrt(u))*(.7+.6*s.z);l=w*.85;c=vec3(d.x*(.6+u),.6+r.y*6.*(1.-.55*u),d.y*(.6+u));f*=1.15;W.x=.3*smoothstep(0.,.14,u)*(1.-u)*(1.-u);
}else{v=vec3(0,1,0);w=l=${glf(FLASH.r)}*(.6+.7*u);c=vec3(0,.9,0);f*=0.;W.x=(1.-u)*(1.-u);}
c+=f+vec3(B.x,y0,B.y);vec3 e=E-c;float D=length(e);e/=max(D,1e-3);
vec3 y=v-e*dot(v,e);y=length(y)<.01?vec3(0,1,0):normalize(y);vec3 x=cross(y,e);
// Not in the face of who sails through it.
W.x*=smoothstep(.4,2.6,D-w*.5);
V=vec4(q,s.y*61.+r.x*17.,u);W.yzw=vec3(K,max(c.y-y0,0.),D);gl_Position=m*vec4(c+x*q.x*w+y*q.y*l,1);}`;

export const COLUMN_FRAG = `#version 300 es
precision highp float;in vec4 V;in vec4 W;uniform vec3 Lc;layout(location=0)out vec4 o;
${NOISE}void main(){float d=length(V.xy),k;if(d>1.||W.x<.004)discard;
if(W.y>2.5){k=(1.-d)*(1.-d)*W.x;o=vec4(${vec(FLASH.rgb)}*k,0);return;}
if(W.y>.5&&W.y<1.5){k=W.x*(1.-d);o=vec4(hz(Lc,W.w)*k,k);return;}
float n=no(vec2(V.x*2.6,V.y*1.5)+V.z);
if(W.y>1.5){k=W.x*smoothstep(1.,.2,d+.5*(n-.5));o=vec4(hz(Lc*.9,W.w)*k,k);return;}
// A sheet of water: torn at its edge, opening into holes as it falls apart.
k=smoothstep(.02,.24,1.-d-(n-.36)*(1.1+1.1*V.w))*W.x;if(k<.01)discard;
float h=no(V.yx*vec2(1.2,3.2)+V.z*1.7);
o=vec4(hz(Lc*(.36+.62*h+.2*smoothstep(0.,7.,W.z)),W.w)*k,k);}`;

/** The foam: a disc of rings and slices laid on the swell. P: its place from its middle over its radius, its age, how far it is. */
export const FOAM_VERT = `${HEAD}out vec4 P;
void main(){int q=gl_VertexID/6,k=gl_VertexID-q*6,j=q/${FOAM.slices},i=q-j*${FOAM.slices};
if(k==1||k==2||k==4)i++;if(k>1&&k!=3)j++;
float r=float(j)/${glf(FOAM.rings)},a=6.2832*float(i)/${glf(FOAM.slices)},R=Z*mix(${glf(FOAM.from)},${glf(FOAM.to)},1.-exp(-B.z*${glf(FOAM.open)}));
vec2 d=vec2(cos(a),sin(a))*r,p=B.xy+d*R;float D=distance(E,vec3(p.x,0,p.y));P=vec4(d,B.z,D);
gl_Position=m*vec4(p.x,lv(p)+.05+.0015*D,p.y,1);}`;

/** A boil at first, then a ring that goes out over a lace of foam which thins. */
export const FOAM_FRAG = `#version 300 es
precision highp float;in vec4 P;uniform vec4 B;uniform vec3 Lc;layout(location=0)out vec4 o;
${NOISE}void main(){float r=length(P.xy),u=P.z/${glf(FOAM.life)},R=mix(3.,9.,min(u*2.,1.));
float n=no(P.xy*R+B.w*37.),y=no(P.xy*1.7+B.w*53.),e=r+.34*(no(P.xy*3.+B.w*91.)-.5);
float g=smoothstep(.3,.02,abs(e-.76))*smoothstep(.12,.55,y+.5*exp(-P.z)),b=smoothstep(.85,.2,e)*exp(-P.z*.75)*1.3,l=smoothstep(.86,.6,e)*(.62-.1*u);
float k=smoothstep(.0,.3,max(max(g,b),l)-(n*.8+.45*u))*smoothstep(1.,.88,e)*(1.-u)*min(P.z*8.,1.)*.78;
if(k<.01)discard;o=vec4(hz(Lc*(.72+.25*n),P.w)*k,k);}`;
