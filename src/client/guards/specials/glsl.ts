// The shaders of the special attacks (pass.ts): waves of energy bent from a grid, light laid flat, and what flies. All go by the
// attack's own seconds, so whoever comes in the middle of one has it as everyone.
import { CRESCENT, RING, WHIRL } from '../../../shared/caves/chief/data';
import { TICK_HZ } from '../../../shared/constants/core';
import { KIND } from '../../render/pixel/gbuffer';
import { SPECIALS as S } from './data';
import type { Added } from './types';

const f = (x: number) => (Number.isInteger(x) ? `${x}.` : `${+x.toFixed(5)}`);
const v3 = (c: readonly number[]) => `vec${c.length}(${c.map(f).join(',')})`;

/** What each program is asked for (K). */
export const WAVE = { RING: 0, BLADE: 1, RIM: 2 };
export const FLAT = { TRAIL: 0, STREAKS: 1, CRACK: 2, DISC: 3, REACH: 4 };
export const BITS = { SPARKS: 0, STONES: 1, WHIRL: 2, GRASS: 3, BURST: 4, FLASH: 5 };

/** Where it is and how much is left of it (A), its own numbers (B); E the eye, K which. */
const HEAD = `#version 300 es
precision highp float;precision highp int;uniform mat4 m;uniform vec4 A,B;uniform vec3 E;uniform int K;
`;
/** As the halberd's (laser/glsl.ts): F the fog, V a vision, L how bright; G: 1 for what a katana sent back. put(): the colour `c` times its alpha, what it hides, how far. */
const OUT = `uniform vec4 F;uniform float V,L,G;layout(location=0) out vec4 o;layout(location=1) out vec4 o1;uniform float M;
void put(vec3 c,float a,float d){c=mix(F.rgb*a,c*L,exp(-F.a*d));c=mix(c,vec3(dot(c,vec3(.5,.3,.2))),V*.8);o=vec4(c,a)*A.w;
if(M>0.&&o.a<.4)discard;o1=vec4(0,0,d,${KIND.REST});}
vec3 deep(){return mix(${v3(S.deep)},${v3(S.gold.deep)},G);}vec3 red(){return mix(${v3(S.red)},${v3(S.gold.red)},G);}vec3 hot(){return mix(${v3(S.hot)},${v3(S.gold.hot)},G);}
void lit(float a,float d){put(deep()*1.25*a,1.-(1.-a)*(1.-a),d);}
float h2(vec2 p){p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float ns(vec2 p,float w){vec2 i=floor(p),q=p-i;q*=q*(3.-2.*q);float a=mod(i.x,w),b=mod(i.x+1.,w);return mix(mix(h2(vec2(a,i.y)),h2(vec2(b,i.y)),q.x),mix(h2(vec2(a,i.y+1.)),h2(vec2(b,i.y+1.)),q.x),q.y);}
float ln(float x,float w){float z=fwidth(x);return (1.-smoothstep(w+.4*z,w+1.6*z+1e-4,abs(x)))*min(1.,(w+.5*z)/max(z,1e-5)+.35);}
`;

const TAU = '6.28319';
/** Nothing added. */
const NONE: Added = {
  wave: { head: '', vert: '', frag: '' },
  flat: { vert: '', frag: '' },
  bits: { head: '', vert: '', facing: '', square: '', flies: '', thick: '.011', frag: '' },
};

/** B: how far out (the ring's or the crescent's), the time, the way or the turn. */
const waveVert = (
  more: Added['wave'],
) => `${HEAD}layout(location=0) in vec2 p;out vec3 P;out vec3 U;
${more.head}void main(){vec3 q;U=vec3(p,0);
${more.vert}if(K==${WAVE.RING}){float a=p.x*${TAU},w=clamp(p.y,0.,1.),c=${f(S.ring.crest)},y=w<c?pow(w/c,1.6):sqrt(max(1.-pow((w-c)/(1.-c),2.),0.));
y*=${f(RING.h)}*(1.-${f(S.ring.worn)}*(.5+.25*sin(a*23.+B.y*9.)+.25*sin(a*41.-B.y*13.)));U.z=y;
float r=max(B.x+${f(RING.half)}*(2.*w-1.)+min(p.y,0.)*${f(S.ring.back)}+max(p.y-1.,0.)*${f(S.ring.ahead)},0.);q=vec3(cos(a)*r,y,sin(a)*r);}
else if(K==${WAVE.BLADE}){float u=p.x*2.-1.,s=p.y*2.-1.,w=1.-u*u;float r=B.x-${f(S.blade.back)}*u*u-${f(S.blade.deep)}*w*s*s,t=u*${f(CRESCENT.half)};
q=vec3(-sin(B.z)*r+cos(B.z)*t,${f(CRESCENT.h / 2)}*(1.+s*sqrt(w)),-cos(B.z)*r-sin(B.z)*t);}
else{float a=B.z+p.x*${TAU},s=p.y*2.-1.,r=${f(WHIRL.r)}-.4*s*s;q=vec3(cos(a)*r,B.x+${f(S.whirl.tilt)}*sin(a+B.y*2.6)+s*${f(S.whirl.tall)}*(1.-p.x*.8),sin(a)*r);}
P=A.xyz+q+vec3(0,${f(S.lift)},0);gl_Position=m*vec4(P,1);}`;

const waveFrag = (more: Added['wave']) => `${HEAD}${OUT}in vec3 P;in vec3 U;
void main(){vec3 e=E-P,n=cross(dFdx(P),dFdy(P));float d=length(e),c=abs(dot(n,e))/max(length(n)*d,1e-9),v=U.y,a,q;
${more.frag}if(K==${WAVE.RING}){
if(v<0.||v>1.){float g=v<0.?1.+v:2.-v;g*=g*g;a=(v<0.?.28:.6)*g*(.75+.5*ns(vec2(U.x*64.,v*3.+B.y*2.),64.));lit(min(a,.9),d);return;}
float k=ns(vec2(U.x*96.,v*2.5+B.y*7.),96.)*.6+ns(vec2(U.x*224.,v*4.+B.y*11.),224.)*.4;
a=mix(.3,.58,smoothstep(0.,${f(S.ring.crest)},v))*(.45+1.1*k);a=1.-pow(1.-min(a,.85),1./max(c,.45));
float w=step(${f(S.ring.crest)},v);q=max(w*ln(U.z,.035),.5*ln(v-${f(S.ring.crest)},.012)*(.3+k));a=max(a,w*.7*exp(-U.z*9.));vec3 b=mix(deep(),red(),clamp(v*.6+k*.6,0.,1.));put(mix(b*a,hot(),q),1.-(1.-a)*(1.-q),d);return;}
if(K==${WAVE.BLADE}){float s=abs(v*2.-1.),u=abs(U.x*2.-1.),k=ns(vec2(U.x*14.+7.,s*3.-B.y*9.),999.);
a=mix(.8,.0,s*s)*(.55+.8*k);a=1.-pow(1.-min(a,.9),1./max(c,.4));q=ln(s,.1*(1.-u*u)+.015);q*=smoothstep(1.,.93,u);
put(mix(mix(red(),deep(),s)*a,hot(),q),1.-(1.-a)*(1.-q),d);return;}
float s=abs(v*2.-1.),g=1.-U.x,k=ns(vec2(U.x*30.,s*2.),999.);g=g*g*smoothstep(0.,.012,U.x);
a=g*mix(.75,.12,s)*(.6+.7*k);q=ln(s,.12*g+.01)*smoothstep(.0,.5,g);put(mix(red()*a,hot(),q),1.-(1.-a)*(1.-q),d);}`;

/** A square on the ground or level at the blade: C its middle, how far over (x, z) it goes each way along the way B.z, y up. U: metres from its middle. */
const flatVert = (more: Added['flat']) => `${HEAD}uniform vec4 C;out vec3 P;out vec2 U;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;U=q*C.xz+vec2(0,C.w);float s=sin(B.z),c=cos(B.z);
P=A.xyz+vec3(-s*U.y+c*U.x,C.y,-c*U.y-s*U.x);if(K==${FLAT.DISC}){vec2 l=(P-A.xyz).xz;P.y+=${f(S.whirl.tilt / 2.5)}*(l.y*cos(B.y*2.6)+l.x*sin(B.y*2.6));}gl_Position=m*vec4(P,1);${more.vert}}`;

/** The crack's arms: each wanders from its way, forks out; w: how far from the nearest. */
const CRACK = `float r=length(U),an=atan(U.y,U.x)/${TAU}+.5,w=9.;
for(int i=0;i<2;i++){float n=i==0?${f(S.crack.arms)}:${f(S.crack.arms * 2 + 1)},j=i==0?0.:.55,x=an*n+.55*(ns(vec2(r*3.4+float(i)*7.,1.),999.)-.5)+.3*(ns(vec2(r*9.,5.),999.)-.5),id=mod(floor(x),n),l=.45+.55*h2(vec2(id+3.,float(i)+2.));
float z=abs(fract(x)-.5)/n*${TAU}*max(r,.05),t=(1.-r/(${f(S.crack.r)}*l*(i==0?1.:.75)))*step(j,r);if(t>0.)w=min(w,z/(.075*t+.012));}`;
const flatFrag = (more: Added['flat']) => `${HEAD}${OUT}in vec3 P;in vec2 U;
void main(){float d=length(E-P),a,q=0.;
${more.frag}if(K==${FLAT.TRAIL}){float x=abs(U.x)/${f(CRESCENT.half + 0.75)},z=U.y>0.?U.y/.9:-U.y/min(${f(S.blade.trail)},B.x+.01);a=max(1.-x*x,0.)*max(1.-z,0.);a*=a*.42;lit(a,d);return;}
if(K==${FLAT.STREAKS}){float u=U.x/${f(CRESCENT.half)},w=1.-u*u,z=-(U.y+${f(S.blade.back)}*u*u+.12)/min(${f(S.blade.trail)}*(.35+.65*w),B.x+.01);if(w<0.||z<0.||z>1.)discard;
float k=ns(vec2(U.x*9.+50.,(U.y+B.x)*.5),999.);k=smoothstep(.35,.85,k);a=(1.-z)*(1.-z)*w*(.16+.6*k);put(mix(deep(),red(),k)*a,a,d);return;}
if(K==${FLAT.CRACK}){${CRACK}
float t=B.y,s=.6*exp(-r*r*${f(2.2 / S.crack.r)})*(.7+.6*ns(U*5.+40.,999.)),g=1.-smoothstep(.55,1.,w),b=exp(-w*.55)*exp(-r*.5),h=exp(-t*2.6);
if(w>8.9)b=0.;q=g;vec3 c=mix(${v3(S.red)}*.55,${v3(S.hot)},h)*(.35+.65*exp(-t*.9));a=min(.6*b*(.35+h),.7);
float dark=s*(1.-exp(-t*30.));put(mix(red()*a+vec3(.012,.008,.007)*dark,c,q),1.-(1.-a)*(1.-q)*(1.-dark),d);return;}
float r=length(U),an=atan(U.y,U.x);
if(K==${FLAT.DISC}){if(r>${f(WHIRL.r)}||r<.35)discard;
float g=fract((an-B.w)/${TAU}),x=r/${f(WHIRL.r)},k=ns(vec2(r*11.,g*3.+3.),999.);k=smoothstep(.4,.85,k);a=smoothstep(.15,1.,x)*(.08+(1.-g)*(.16+.6*k));put(mix(deep(),red(),.3+.4*k)*a,1.-(1.-a)*(1.-a),d);return;}
float x=r-${f(WHIRL.r)};a=x<0.?.12+exp(x*2.6)*.33:max(1.-x/.5,0.)*.4;q=.75*ln(x,.022);put(mix(deep()*1.2*a,red()*1.3,q),1.-(1.-a)*(1.-a)*(1.-q),d);}`;

/**
 * What flies, each piece by its four numbers of chance s. B: seconds, the whirl's turn, the seconds it stopped at; W: his speed on the ground.
 * Sparks are drawn along their way, never thinner than most of a pixel.
 */
const bitsVert = (
  more: Added['bits'],
) => `${HEAD}layout(location=0) in vec3 p;layout(location=1) in vec4 s;uniform vec4 W;out vec3 P;out vec3 U;flat out vec4 T;
${more.head}void main(){float t=B.y,a=s.x*${TAU},l,g=9.;vec3 q=A.xyz,v;U=p;T=s;
${more.vert}if(K==${BITS.FLASH}${more.facing}){vec3 n=normalize(E-q),x=normalize(cross(vec3(0,1,0),n)),y=cross(n,x);vec2 c=vec2(p.x*2.-1.,p.y);U=vec3(c,0);${more.square}P=q+(x*c.x+y*c.y)*B.x+n*min(B.x*.5,length(E-q)*.4);gl_Position=m*vec4(P,1);return;}
if(K==${BITS.WHIRL}||K==${BITS.GRASS}){bool gr=K==${BITS.GRASS};l=gr?.5+.45*s.y:.22+.3*s.y;float age=fract(t/l+s.x)*l,b=t-age;
if(b<${f((WHIRL.warn / TICK_HZ) * 0.6)}||b>B.w){gl_Position=vec4(2,2,2,1);return;}
a=B.z+${f(WHIRL.spin)}*age+(gr?s.w*1.4:s.w*.35);vec3 e=vec3(cos(a),0,sin(a)),r=vec3(e.z,0,-e.x);
q+=e*(gr?1.5+1.1*s.z:${f(WHIRL.r - 0.05)})-vec3(W.x,0,W.z)*age+vec3(0,gr?.03:W.y,0);v=gr?r*(1.+2.*s.w)+e*(.5+1.5*s.z)+vec3(0,2.+2.4*s.w,0):r*(4.+4.*s.z)+e*(1.+2.*s.w)+vec3(0,3.*s.w-1.,0);t=age;}
${more.flies}else if(K==${BITS.BURST}){l=.25+.3*s.w;float y=s.y*2.-1.;v=vec3(cos(a)*sqrt(1.-y*y),y+.25,sin(a)*sqrt(1.-y*y))*(2.5+5.*s.z);}
else if(K==${BITS.STONES}){l=.8+.5*s.w;g=14.;v=vec3(cos(a)*(1.2+2.8*s.y),3.+3.4*s.z,sin(a)*(1.2+2.8*s.y));}
else{l=.35+.5*s.w;v=vec3(cos(a)*(2.+5.*s.y),2.+5.*s.z,sin(a)*(2.+5.*s.y));}
if(t>l){gl_Position=vec4(2,2,2,1);return;}
float k=t/l;vec3 c=q+v*t-vec3(0,.5*g*t*t,0),w=v-vec3(0,g*t,0);
if(K==${BITS.STONES}){float z=(.05+.09*s.w)*min(1.,(1.-k)*5.),h=t*(6.+9.*s.y),co=cos(h),si=sin(h);vec3 r=p*z;r.xy=mat2(co,si,-si,co)*r.xy;r.yz=mat2(co,si,-si,co)*r.yz;c.y=max(c.y,A.y+z*.5);P=c+r;U=vec3(k,t,0);}
else if(K==${BITS.GRASS}){float h=s.y*6.+t*(9.*s.w-3.),z=(1.-k*k);vec3 x=vec3(cos(h),.5*sin(h*1.7),sin(h));c.y=max(c.y,A.y+.03);P=c+x*(p.x-.5)*.17*z+cross(x,vec3(.3,.8,.5))*p.y*(1.-p.x)*.022*z;}
else{if(c.y<A.y&&K!=${BITS.WHIRL}){gl_Position=vec4(2,2,2,1);return;}vec3 e=E-c,x=normalize(cross(w,e));float z=max(${more.thick}*(1.-k),length(e)*.0011);P=c-w*p.x*.035+x*p.y*z;U.z=k;}
gl_Position=m*vec4(P,1);}`;
const bitsFrag = (more: Added['bits']) => `${HEAD}${OUT}in vec3 P;in vec3 U;flat in vec4 T;
void main(){float d=length(E-P);
${more.frag}if(K==${BITS.FLASH}){float r=length(U.xy),g=max(1.-r,0.);g*=g;float s=pow(abs(cos(atan(U.y,U.x)*3.+.6)),14.)*g,a=min(g*.55+s*.4,1.),q=smoothstep(.55,1.,g+s*.35);put(mix(red()*a,hot(),q),1.-(1.-a)*(1.-q),d);return;}
if(K==${BITS.STONES}||K==${BITS.GRASS}){vec3 n=normalize(cross(dFdx(P),dFdy(P)));if(dot(n,E-P)<0.)n=-n;float l=.35+.75*max(dot(n,vec3(.4,.8,.45)),0.);
vec3 c=K==${BITS.STONES}?vec3(.8,.68,.55)*(.7+.6*T.x)+${v3(S.red)}*.5*exp(-U.y*5.)*max(-n.y+.4,0.):mix(vec3(.16,.42,.05),vec3(.42,.7,.14),T.y);put(c*l/max(L,.01),1.,d);return;}
float q=1.-U.x;q*=1.-U.z*U.z;put(mix(red(),hot(),q)*q,q,d);}`;

/** The three programs, vertex and fragment shaders, with what a scene adds (types.ts). */
export const shadersOf = ({ wave, flat, bits }: Added = NONE) => ({
  wave: [waveVert(wave), waveFrag(wave)] as const,
  flat: [flatVert(flat), flatFrag(flat)] as const,
  bit: [bitsVert(bits), bitsFrag(bits)] as const,
});
