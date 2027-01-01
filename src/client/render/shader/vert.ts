import { BEND_GLSL } from '../../armor/bell/bend';
import {
  CARD_BASE,
  CARD_STEP,
  CHITIN,
  GLOSS,
  HAIR_ROOT,
  HAIR_SPAN,
  HAND_MARK,
  SKIN_LAYER,
  WEAVE,
} from '../../mesh';
import { DIST_FADE_VERT, INST_VERT, INST_VERT_HEAD, INST_VERT_INIT } from '../../instances/glsl';
import { JOINTS } from '../../rig';
import { CHAR } from '../../soldier/ember/data';
import { BARE_REGIONS } from '../../skin/pose';
import { COLOURS, REGION, TOP, UNLIT } from '../../skin/head';
import { CHANNELS } from '../../face/features';
import { PLATE, VERT as VERT_TEXELS } from '../flesh';
import { BREAST, OWN } from '../../armor/details';
import { SCRATCHED } from '../../armor/clip';
import { DARK_PLATE, DARK_SCRATCH } from '../../armor/data/plates';
import { BOOT_LAYER, SUIT } from '../constants';
import { SLATE } from '../../ninja/data/mask';
import { FRAMES } from '../../xeno/data/bend';
import { SHADE } from '../../hunter/data/paint';
import { CHITIN_X } from '../../xeno/data/common';
import { LINE_HEAD, LINE_PUSH } from '../prey/glsl';

// Y > 0 is the sky: a fullscreen triangle from gl_VertexID at depth 1, whose varying P is the view
// ray (J: the camera's right and up scaled by the field of view, then forward). R places a piece of
// the store (store.ts): turned by the quaternion R[0] as turn() does, scaled by R[1].w and moved to
// R[1].xyz; the frame's own vertices go with no turn, a scale of 1, at the origin (STILL).
// Sm 1 and 2 pose a runner's skin and armour from the texels of Sg (flesh.ts), with no vertex
// array: Sb the texels of the skin's vertices, of what is drawn and of the skin's corners, and
// whether the plates take Sc[0] (Sc[1] the accent); Sq the joints' dual quaternions, Sp the
// palette, Sw the face's weights. k() is skin() for one vertex (and hb the ninja's hood over it,
// dress()), the rest armor() for one corner.
// Sm 5 bends a xeno's tail (xeno/bend.ts): the store's mesh straight along +z, each vertex
// between the two frames its z lies between: Sq's first the first ring's, then one at each ring
// (R[1].z a vertebra) of the first R[1].w vertebrae, then each other vertebra's end, R[1].x apart
// (R[1].y vertebrae); their dual
// quaternions blended as k() blends two joints'. That z is in its red, all CHITIN_X's,
// put back here, and a fin's chord in its green and blue, stretched by R[0].x as the tail is; a red under 0 is the first ring's, which goes with Sq's first frame alone.
// Sm 7 is the marine's shoulder bell, bent between the trunk and the arm (armor/bell/bend.ts).
// Sm 6 is a placed piece in Sc[0], as dark as its own colour is under the Hunter's alloy (hunter/paint.ts).
// The scalp's hair (Sm 1): a triangle with any hair on a corner takes the hair layer, whole from
// the crown down (TOP), and Wa from -0.47 at a corner with no hair to -0.04 at one all hair: frag.ts
// fades the hair look into the skin's by it, across the triangles, instead of switching per
// triangle in steps, and gives the short hair a duller sheen than a woman's long hair.
// //CROWD takes a map's crowd (Decor.crowd, palace/crowd.ts), which defines CROWD and crowd(): the
// frame's own vertices it marks (their layer) moved and given their layer back, each frame.
// fz() is dissolve() in grasp.ts for a piece that burns away (Fz of the way): a triangle past its
// share collapses to a point, the others drift up and out and glow in Zc, unlit: the bolt's violet
// white (ARC), a dead body's red (soldier/ember/), which chars first over Zc.w. Zo: the vertex its piece's triangles are counted from.
// FOLD, which a map's //CROWD may define, folds a piece toward a point (guards/going/fold.ts; Draw.o).
// place() is all of it; main() then pushes the prey's contour out (OUTLINE, prey/glsl.ts).
export const VERT = `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec4 c;
uniform mat4 m,Hh[2];uniform float Y;uniform vec3 J[3];uniform vec4 R[2];
uniform highp sampler2D Sg;uniform int Sm,Zo;uniform ivec4 Sb;uniform vec4 Sq[${2 * Math.max(JOINTS + 2, FRAMES)}],Sw[${Math.ceil(CHANNELS / 4)}];uniform vec3 Sp[${COLOURS}],Sc[2],Hc;uniform vec4 Zc;uniform float Ak,Fz;uniform vec4 Hs;
out vec3 P,N,Rp;out vec4 C;out float Wa;
${INST_VERT_HEAD}//CROWD
${LINE_HEAD}vec3 r(vec3 v){vec3 t=2.*cross(R[0].xyz,v);return v+R[0].w*t+cross(R[0].xyz,t);}
vec4 g(int i){return texelFetch(Sg,ivec2(i&2047,i>>11),0);}
float sh,ry;vec2 hb;vec3 kr;
void k(int i,out vec3 x,out vec3 y){
int b=Sb.x+i*${VERT_TEXELS};vec4 a=g(b),e=g(b+1),f=g(b+2);x=a.xyz;kr=x;Rp=x;ry=x.y;y=e.xyz;sh=e.w;hb=g(b+3).xy;bool z=false;
for(int j=0;j<int(f.w);j++){int q=Sb.x+int(f.z)+j*2;vec4 h=g(q);int w=int(h.w);float fw=Sw[w>>2][w&3];if(fw!=0.){x+=fw*h.xyz;y+=fw*g(q+1).xyz;z=true;}}
if(z)y=normalize(y);
int u=int(f.x)*2,v=int(f.y)*2;float l=a.w,s=dot(Sq[u],Sq[v])<0.?-l:l;
vec4 E=(1.-l)*Sq[u]+s*Sq[v],F=(1.-l)*Sq[u+1]+s*Sq[v+1];float L=length(E);E/=L;F/=L;
vec3 t=cross(E.xyz,x);x+=2.*(E.w*t+cross(E.xyz,t)+E.w*F.xyz-F.w*E.xyz-cross(F.xyz,E.xyz));
t=cross(E.xyz,y);y+=2.*(E.w*t+cross(E.xyz,t));}
void fz(){int i=(gl_VertexID-Zo)/3;float h=float(uint(i+1)*0x9e3779b1u%1000u)/1000.,fi=float(i),w=min(1.,Fz*4.);
if(h<Fz){P=vec3(-1e4);return;}P+=vec3(sin(fi)*.3,1.2*h,cos(fi)*.3)*Fz*Fz;if(Zc.w>0.){C.xyw+=(Zc.xyz*${CHAR}-C.xyw)*min(1.,Fz/Zc.w);w=clamp((Fz-Zc.w)*4.,0.,1.);}C.xyw+=(Zc.xyz*(1.-Fz)-C.xyw)*w;if(w>.5)C.z=-2.;}
void place(){
Rp=vec3(0);Wa=0.;
${INST_VERT_INIT}
if(Y>.5){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;gl_Position=vec4(q,1,1);P=J[0]*q.x+J[1]*q.y+J[2];N=vec3(0);C=vec4(0);return;}
if(Sm==1){vec4 h=g(Sb.y+gl_VertexID);k(int(h.x),P,N);int a=int(h.y);vec3 l=Sp[a];l+=(Sp[int(h.z)]-l)*h.w;l*=sh;
if(hb.x>=0.&&(hb.y>.5||a==${REGION.FLESH}))l=vec3(${SLATE})+(l-vec3(${SLATE}))*hb.x;
float hw=0.;for(int i=0;i<3;i++){vec4 o=g(Sb.y+gl_VertexID/3*3+i);hw+=int(o.y)==${REGION.HAIR}?1.-(int(o.z)!=${REGION.HAIR}?o.w:0.):int(o.z)==${REGION.HAIR}?o.w:0.;}hw/=3.;float hv=a==${REGION.HAIR}?1.-(int(h.z)!=${REGION.HAIR}?h.w:0.):int(h.z)==${REGION.HAIR}?h.w:0.;
float bw=float(${BARE_REGIONS.map(r => `a==${r}`).join('||')})*(hb.x<0.?1.:hb.x);
float cw=Sb.w!=3?0.:${SUIT.map(r => `a==${r}`).join('||')}?1.:a==${REGION.FLESH}&&hb.x>=0.?1.-hb.x:0.;
C=vec4(l.xy,a==${UNLIT[0]}||a==${UNLIT[1]}?-2.:Sb.w==2&&a!=${REGION.BELT}?a==${REGION.HAIR}?${GLOSS}:${CHITIN}:hw>.02&&hb.x<0.?${HAIR_ROOT}-${HAIR_SPAN}*(.12+.88*clamp((${TOP}-ry)/.3,0.,1.)):-1.+(${SKIN_LAYER}+1.)*bw+(${WEAVE}+1.)*cw+(Sb.w==3&&a==${REGION.UPPER}?${BOOT_LAYER - WEAVE}:0.),l.z);Wa=hw>.02&&hb.x<0.&&a!=${UNLIT[0]}&&a!=${UNLIT[1]}?-.04-.43*(1.-sqrt(hv)):0.;fz();gl_Position=m*vec4(P,1);return;}
if(Sm==2){int b=Sb.y+gl_VertexID*${PLATE},j,K,t;vec4 h=g(b),G4=g(b+4),R4=g(b+5);j=int(h.y);K=int(h.z);t=int(h.x)*3;
vec3 X[3],Z[3],W3[3],M3[3],XR[3],RR[3];
for(int i=0;i<3;i++){k(int(g(Sb.z+t+i).x),X[i],Z[i]);XR[i]=kr;}
for(int i=0;i<3;i++){vec4 w=g(b+1+i);float m0=(K&2)!=0?-w.x:w.x,m1=(K&4)!=0?-w.y:w.y,m2=(K&8)!=0?-w.z:w.z;
vec3 q=vec3(Z[0].x*m0+Z[1].x*m1+Z[2].x*m2,Z[0].y*((K&2)!=0?0.:w.x)+Z[1].y*((K&4)!=0?0.:w.y)+Z[2].y*((K&8)!=0?0.:w.z),Z[0].z*m0+Z[1].z*m1+Z[2].z*m2);
float l=length(q);q/=l>0.?l:1.;W3[i]=X[0]*w.x+X[1]*w.y+X[2]*w.z+q*w.w;M3[i]=q;RR[i]=XR[0]*w.x+XR[1]*w.y+XR[2]*w.z;}
P=W3[j];Rp=RR[j]+(Sb.w>3&&abs(h.w-(${GLOSS}))<.01?R4.xyz/max(length(R4.xyz),1e-6)*g(b+1+j).w:vec3(0));vec3 q=M3[j];
if((K&1)!=0){vec3 f=cross(W3[1]-W3[0],W3[2]-W3[0]);float l=length(f);q=l<1e-12?vec3(0,1,0):f/l;}
else if(G4.xyz!=vec3(0)){float l=length(R4.xyz);vec3 o=R4.xyz/(l>0.?l:1.),e=cross(o,q),s=G4.xyz;float sn=length(e);
if(sn>1e-6){float cs=dot(o,q);vec3 u=e/sn;s=s*cs+cross(u,s)*sn+u*dot(u,s)*(1.-cs);}
q-=s;l=length(q);q/=l>0.?l:1.;}
vec3 l=g(b+6).xyz;bool pl=Sb.w!=0;
if(l.x<0.)l=Sc[1];else if(Sb.w==5&&(K&${BREAST})!=0)l=(K&1)!=0?Sc[0]*.75:Sc[0];else if((K&${OWN})!=0){}else if(pl&&abs(h.w-(${GLOSS}))<.01)l=Sc[0];else if(pl&&(K&1)!=0)l=Sc[0]*.75;else if(pl&&G4.w>0.)l=max(Sc[0].x,max(Sc[0].y,Sc[0].z))<${DARK_PLATE}?Sc[0]*${DARK_SCRATCH}:l.x>.55?vec3(${SCRATCHED[1]}):vec3(${SCRATCHED[0]});
Wa=(Ak>0.?((K&1)!=0?2.:1.):0.)+(Sb.w>3?4.:0.);N=q;C=vec4(l.xy,h.w,l.z);fz();gl_Position=m*vec4(P,1);return;}
if(Sm==3){float f=c.y,ph=c.w<0.?-1.:floor((${CARD_BASE}-c.z)*${(1 / CARD_STEP).toFixed(1)})*1.7,T=Hs.w,fo=f*step(0.,ph),o2=fo*(.002+.0015*sin(T*2.7+ph));
vec3 d=.6*f*Hs.xyz+fo*vec3(.005*sin(T*2.3+ph)+.003*sin(T*5.1+ph*1.7),.002*sin(T*3.1+ph*.7),.004*sin(T*1.9+ph*1.3)+.003)+n*o2;
P=R[1].xyz+r(p+d);N=r(n);C=vec4(Hc.rg*c.x,c.z,Hc.b*c.x);Rp=vec3(c.w<0.?-1.-c.w:c.w,step(c.w,0.),0);Wa=-1.;fz();gl_Position=m*vec4(P,1);return;}
if(Sm==5){float z=c.x/R[1].x,S=R[1].z,K=R[1].w,l;int i;if(z<K){z*=S;i=int(clamp(floor(z),0.,K*S-1.));l=z-float(i);i++;}else{i=int(clamp(floor(z),K,R[1].y-1.));l=z-float(i);i+=int(K*S-K)+1;}
if(c.x<0.){i=0;l=0.;}l=clamp(l,0.,1.);int u=i*2,v=u+2;float s=dot(Sq[u],Sq[v])<0.?-l:l;
vec4 E=(1.-l)*Sq[u]+s*Sq[v],F=(1.-l)*Sq[u+1]+s*Sq[v+1];float L=length(E);E/=L;F/=L;
vec3 q=p+vec3(0,c.y,c.w)*(R[0].x-1.),t=cross(E.xyz,q);P=q+2.*(E.w*t+cross(E.xyz,t)+E.w*F.xyz-F.w*E.xyz-cross(F.xyz,E.xyz));t=cross(E.xyz,n);N=n+2.*(E.w*t+cross(E.xyz,t));
Rp=p;Wa=Ak;C=vec4(${CHITIN_X[0]},${CHITIN_X[1]},c.z,${CHITIN_X[2]});fz();gl_Position=m*vec4(P,1);return;}
if(Sm==7){${BEND_GLSL}
P=R[1].xyz+r(P*R[1].w);N=r(N);Rp=p*R[1].w;Wa=Ak;C=c;fz();gl_Position=m*vec4(P,1);return;}
${INST_VERT}P=R[1].xyz+r(p*R[1].w);Rp=p*R[1].w;Wa=Ak;N=r(n);C=c;
#ifdef CROWD
crowd();
#endif
if(Sm==6)C.xyw=Sc[0]*(c.x+c.y+c.w)*${SHADE.toFixed(4)};fz();gl_Position=m*vec4(P,1);
${DIST_FADE_VERT}if(c.z<-1.03&&c.z>-1.08&&R[1]==vec4(0,0,0,1)){vec3 a=(Hh[0]*vec4(P,1)).xyz,b=(Hh[1]*vec4(P,1)).xyz;Rp=(dot(a,a)<dot(b,b)?a:b)+vec3(${HAND_MARK}.,0,0);}}
void main(){place();
#ifdef FOLD
fold();
#endif
${LINE_PUSH}}`;

// A fullscreen triangle from gl_VertexID, no buffer.
export const POST_VERT = `#version 300 es
out vec2 U;void main(){U=vec2(gl_VertexID&1,gl_VertexID>>1)*2.;gl_Position=vec4(U*2.-1.,0,1);}`;

// The post program, one pass per Y.z (a uniform: the branches are coherent). Y.xy: the step
// between taps, Y.w: the clock. 0: a bright pass of the scene (S[0]) at a quarter of its pixels,
// four taps each thresholded alone so a single hot pixel survives the averaging. 1: a 9-tap
// gaussian along Y.xy in 5 taps (the weights and offsets fold the bilinear filter in). 2: the
// scene plus the three blurs (S[1..3]) on the canvas. Tone: linear up to .6, then a shoulder
// toward 1. A NaN in the scene is dropped from the bright pass and replaced on the canvas by the
// pixel two rows down: the blurs spread one into a flat grey square, and the GPU's fast maths
// still let a few through on the moon's ground at the ring where it fades into the globe, seen
// from orbit (the user, 2026-11-27). isnan() here costs a test per tap, not the scene's fast maths.
// The speed lines (L) are skipped when off: their atan and two sines ran on every pixel of every
// frame at a weight of 0. The grain keeps its sine hash: the sine-free ones tried cost bundle
// bytes or drew a visible lattice. Bl: the bloom's weight, steps and greyness taken out, (1, 0, 0)
// but in the pixel mode (Art.bloom), whose bloom is weaker (times Bl.x), less grey (Bl.z of its
// least channel taken off every channel) and cut into flat rings, its brightest channel floored
// to steps of 1 / Bl.y, the hue kept; the classic sum is left as it was, bit for bit.
export const POST_FRAG = `#version 300 es
precision highp float;uniform sampler2D S[4];uniform vec4 Y;uniform vec3 Bl;uniform float L,Dp;in vec2 U;out vec4 o;
vec3 b(vec2 x){vec3 c=texture(S[0],x).rgb;if(any(isnan(c)))return vec3(0);return c*smoothstep(.9,2.,max(c.r,max(c.g,c.b)));}
#define T(k)texture(S[0],U+Y.xy*(k)).rgb
void main(){
vec3 c;
if(Y.z<1.)c=(b(U+Y.xy)+b(U-Y.xy)+b(U+Y.xy*vec2(1,-1))+b(U-Y.xy*vec2(1,-1)))/4.;
else if(Y.z<2.)c=T(0.)*.227+(T(1.3846)+T(-1.3846))*.3162+(T(3.2308)+T(-3.2308))*.0703;
else{
vec3 s=texture(S[0],U).rgb;
if(any(isnan(s))){s=textureOffset(S[0],U,ivec2(0,-2)).rgb;if(any(isnan(s)))s=vec3(0);}
if(Dp>0.){vec2 e=Y.xy*3.,f=e*.7;s=mix(s,(s+texture(S[0],U+e*vec2(1,0)).rgb+texture(S[0],U-e*vec2(1,0)).rgb+texture(S[0],U+e*vec2(0,1)).rgb+texture(S[0],U-e*vec2(0,1)).rgb+texture(S[0],U+f).rgb+texture(S[0],U-f).rgb+texture(S[0],U+f*vec2(1,-1)).rgb+texture(S[0],U-f*vec2(1,-1)).rgb)/9.,Dp);}
c=s+texture(S[1],U).rgb*1.3+texture(S[2],U).rgb*1.+texture(S[3],U).rgb*.7;
if(Bl.y>0.){vec3 g=(texture(S[1],U).rgb*1.3+texture(S[2],U).rgb+texture(S[3],U).rgb*.7)*Bl.x;g-=min(g.r,min(g.g,g.b))*Bl.z;float m=max(g.r,max(g.g,g.b));c=s+g*floor(m*Bl.y)/Bl.y/max(m,1e-4);}
vec2 q=U-.5;
c=min(c,.6)+.4*(1.-exp(-max(c-.6,0.)/.4));
c=mix(c,c*vec3(.3,.7,.95)+vec3(0,.025,.045),Dp*.85);
if(L>0.){float a=atan(q.y,q.x)*24.,h=fract(sin(floor(a)*12.9898)*43758.5453);
c+=L*step(.85-.5*L,h)*sin(fract(a)*3.1416)*smoothstep(.2,.6,length(q))*fract(length(q)*3.-Y.w*.002+h*9.)*.22;}
c*=1.-(.7+.3*L+.4*Dp)*dot(q,q);
c=pow(max(c*vec3(.97,1.,1.03),0.),vec3(.92))+(fract(sin(dot(gl_FragCoord.xy+Y.w,vec2(12.9898,78.233)))*43758.5453)-.5)*.03;}
o=vec4(c,1);}`;

/**
 * Blinn-Phong strength and exponent: a row per TEX id in order (brick, tile, lava, stone, metal, wood,
 * moss, grate, concrete, glass, steel, paint, rock, fabric, hide, hull, wall), then the flat bodies, then polished metal (SHINE),
 * then a glossy shell (GLOSS: broader, so it shows on the armour). Lava and glows never get here: they
 * light themselves.
 */
export const SPEC = [
  [0.04, 8],
  [0.25, 30],
  [0, 1],
  [0.08, 10],
  [0.8, 48],
  [0.06, 12],
  [0.3, 20],
  [0.7, 40],
  [0.06, 14],
  [1.5, 110],
  [0.9, 60],
  [0.25, 30],
  [0.12, 16],
  // Seat cloth, matt; leather, a soft sheen (the user, 2026-11-27: Landfall's cabin).
  [0.03, 6],
  [0.3, 22],
  // The moon base's hull panels, satin.
  [0.45, 56],
  // The moon base's walls inside, a slight satin sheen (the user, 2026-11-27).
  [0.35, 44],
  [0.1, 24],
  [1.4, 90],
  [1.1, 34],
];
/** Bands a metre up the ninja's bracers and shin guards: leather straps one over the next, 4.5 cm each. */
