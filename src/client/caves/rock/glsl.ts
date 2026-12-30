// The caves' GLSL in the scene's fragment shader (render/shader/frag.ts), each piece at its place there
// (render/scenery/types.ts FragHook), under CAVE: the map's own program alone. The rock (TEX.ROCK) is worked out from
// the point's place in space, never from a picture laid on a plane: nothing stretches on a slope, no seam between
// two ways of laying it, and four sizes of grain, each gone before its cells shrink under a pixel. All its noise is
// read in two small cubes (Gr, seraph/grain.ts; Pl, the plates the chitin reads): a fetch each, no hash.
import type { SceneryShader } from '../../render/scenery/types';
import { TINTS } from '../../../shared/caves/map.data';
import { TEX } from '../../../shared/types';
import { MAX_LIGHTS } from '../../render/lights';
import { PLATES } from '../../render/textures';
import { GRAIN } from '../../seraph/grain';
import { CUSHION, GRAIN_AT, HALO, LAWN, LIME, MISTS, PIECE, RIM, RIVER, STREAM } from './data';
import { FLY_GLSL } from '../day/flies';
import { CAUSTICS, NET_GLSL } from '../dive/caustics';
import { EXPOSED, SUN_GLSL, SUN_LIT, beams } from '../day/rays';
import { STREAM_GLSL } from './water';
import { SCARS_GLSL } from '../../guards/scars';
import { WOOL_GLSL } from '../../guards/wool';

/** A GLSL float literal, and a vec3's. */
export const f = (x: number) => (Number.isInteger(x) ? `${x}.` : `${+x.toFixed(5)}`);
const v3 = (c: readonly number[]) => `vec3(${c.map(f).join(',')})`;
/** A tint of the rock over the one its vertices carry (TINTS.rock). */
const tone = (k: keyof typeof TINTS) => v3(TINTS[k].map((c, i) => c / TINTS.rock[i]));

/**
 * cvg(): the grain cube at p, a cell a unit, eased between its texels so that its slope has no kink at them. cvl():
 * the glows seen from p along r, on water: each a soft spot, wider the further. cvh(): the glows' halos along the view
 * d as far as zf. cvm(): the low mist along it. The lights are the frame's; the one at the eye (light.ts EYES) has
 * neither spot nor halo.
 */
const NOISES = `#ifdef CAVE
uniform highp sampler3D Gr;
#define CFALL vec2(${f(RIVER.foot)},${f(RIVER.fall.z)})
const mat3 CQ=mat3(.8,.36,-.48,-.6,.48,-.64,0.,.8,.6);
vec4 cvg(vec3 p){vec3 i=floor(p),q=p-i;q=q*q*(3.-2.*q);return texture(Gr,(i+q+.5)*${f(1 / GRAIN)});}
vec4 cvr(vec3 p){return texture(Gr,p*${f(1 / GRAIN)});}
vec3 cvl(vec3 p,vec3 r,float w){vec3 s=vec3(0);for(int i=0;i<${MAX_LIGHTS};i++){if(i>=Q)break;vec3 a=A[i].xyz-vec3(0,${f(HALO.down)},0),d=a-p;float b=dot(d,r),R=A[i].w*1.6;if(b<=.1||b>R||distance(A[i].xyz,E)<.7)continue;
float z=w*(.05+.02*b*b),q=dot(d,d)-b*b,h=1.+q/z;s+=K[i].rgb*(1.-b/R)*(1./(h*h)+.4/(1.+q/(z*16.)));}return s;}
vec3 cvh(vec3 d,float zf){vec3 s=vec3(0);for(int i=0;i<${MAX_LIGHTS};i++){if(i>=Q)break;vec3 q=A[i].xyz-vec3(0,${f(HALO.down)},0)-E;float l=dot(q,q),b=clamp(dot(q,d),0.,zf);vec3 e=q-d*b;float h=1.-dot(e,e)*${f(1 / HALO.r ** 2)};if(h<=0.||l<.7)continue;s+=K[i].rgb*h*h*h*smoothstep(.7,6.,l);}return s*${f(HALO.k)};}
float cvm(vec3 d,float zf,vec3 a,vec3 b,float h,float k){vec3 v=1./(d+1e-5),x=(a-E)*v,y=(b-E)*v,lo=min(x,y),hi=max(x,y);float s=max(max(lo.x,lo.y),max(lo.z,0.)),e=min(min(hi.x,hi.y),min(hi.z,zf));if(e<=s)return 0.;
vec3 p=E+d*s,q=E+d*e,r=(p+q)*.5;vec3 u=1.-clamp((vec3(p.y,r.y,q.y)-a.y)/h,0.,1.);u*=u;
float n=.35*cvr(p*.35+vec3(T*.05,0,T*.03)).x+.65*cvr(r*.5-vec3(T*.04,0,T*.05)).y+.6*cvr(q*.8+vec3(T*.07,T*.02,0)).z;
vec2 g=min(r.xz-a.xz,b.xz-r.xz);return (e-s)*k*dot(u,vec3(1,4,1))*.1667*(.35+.8*n)*smoothstep(0.,2.,min(g.x,g.y));}
#endif
#if defined(CAVE)||defined(DEN)
${SUN_GLSL}#endif
#ifdef CAVE
${NET_GLSL}#endif
`;

/** The lights in the air (day/flies.ts), then the stream and its fall, shaded by their own code. */
const OWN = `#ifdef CAVE
float cw=0.,cd=0.,cm=0.,lw=0.;
${FLY_GLSL}if(L<${f(STREAM + 0.5)})${STREAM_GLSL}
#endif
`;

const [G1, G2, G3, G4] = GRAIN_AT;
/** An octave: its noise `o` read at the place `p`, its weight `w` by the pixel's size, added to the height and the tone. */
const octave = (o: string, p: string, g: (typeof GRAIN_AT)[number], tone: number) =>
  `{float w=1.-smoothstep(.22,.6,pw*${f(1 / g.cell)});if(w>0.){vec4 o=cvg(${p}*${f(1 / g.cell)});${o}ch+=w*rg*${f(g.high)}*(q-.5);ct*=1.+w*(.4+.6*rg)*${f(tone)}*(q-.5);}}`;

/**
 * The rock: beds a hand thick that wander, thinner layers in them, each a tone and a ledge of its own on the steep
 * faces; cracks between plates a metre wide, and finer ones in patches; then the grain. Its tint goes from one of
 * the limestone's own (LIME) to the next by a slow noise, the nest's and the wet floors' by where it is. Over it moss
 * (C.y, more on what faces up, ragged at its edge), and water: damp in runs down the walls, a pool's wet rim and the
 * pool (C.x, pools.ts). The wide relief goes as the eye comes within a metre (cl): a cell then covers more pixels
 * than the sampler has steps between two texels, and its slope showed as rows of ticks.
 */
const SURFACE = `#ifdef CAVE
if(abs(L-${TEX.ROCK}.)<.5){
float up=n.y,sk=step(-.5,C.y),st=1.-smoothstep(.45,.85,abs(up)),ch=0.,ct=1.;f=1.;
vec4 a0=cvg(P*.42),a1=cvg(CQ*P*1.7+3.),a2=cvg(CQ*P*4.6);
vec3 wp=P+.7*(a0.xyz-.5)+.3*(a1.xyz-.5)+.07*(a2.xyz-.5);
float by=wp.y+.16*wp.x-.11*wp.z;
vec4 b0=cvg(vec3(wp.x*.14,by*2.9,wp.z*.14)),b1=cvg(vec3(wp.x*.45+9.,by*10.,wp.z*.45));
float cl=smoothstep(.0008,.004,pw),bd=smoothstep(.38,.6,b0.x),be=bd*(1.-bd)*4.,fb=1.-smoothstep(.25,.7,pw*10.),bs=.35+.65*smoothstep(.35,.6,a1.w);
ch+=st*(cl*.05*bd+.03*fb*bs*b1.x);ct*=1.+st*(.22*(b0.y-.5)+.3*fb*bs*(b1.y-.5)-.08*be*bs);
float c1=texture(Pl,wp*vec3(1,1.5,1)*${f(0.62 / PLATES)}).r,c2=texture(Pl,CQ*wp*${f(2.6 / PLATES)}).r,fc=1.-smoothstep(.3,1.,pw*30.),fd=(1.-smoothstep(.3,1.,pw*40.)),br=smoothstep(.4,.6,a0.w+.5*(a1.y-.5)),rg=.3+.7*smoothstep(.35,.65,a1.x+.3*(a2.w-.5));
float k1=(1.-smoothstep(.0,.03+min(pw*.6,.02),c1))*smoothstep(.46,.6,a1.w+.5*(a2.x-.5))*(.3+.7*fc),k2=(1.-smoothstep(0.,.1,c2))*fd*br;
ch+=cl*.02*br*min(c2,.55)*(1.-smoothstep(.3,1.,pw*12.))-cl*(.018*k1*fc+.004*k2);ct*=(1.-.16*k1)*(1.-.26*k2);
ct*=1.+.16*(a0.z-.5)+.2*(a1.y-.5)+.26*(a2.y-.5);ch+=cl*.05*(1.-abs(2.*a2.z-1.))*(1.-smoothstep(.25,.7,pw*4.6));
${octave('float q=1.-1.6*abs(o.x-.5)-.3*o.y;', 'P', G1, 0.26)}
${octave('float q=1.-1.7*abs(o.x-.5)-.25*o.y;', 'CQ*P', G2, 0.42)}
${octave('float q=o.y;', 'P.zxy', G3, 0.6)}
${octave('float q=o.z;', 'CQ*P.yzx', G4, 0.5)}
c=${v3(LIME.cream)}*max(ct,.1);
if(sk>.5){
vec3 tn=mix(vec3(1),${v3(LIME.ochre)},smoothstep(.3,.75,a0.w+.25*(a1.z-.5)+.2*(b0.z-.5)));tn=mix(tn,${v3(LIME.grey)},.8*smoothstep(.4,.8,a0.x+.2*(a1.x-.5)));
float ne=smoothstep(16.,17.2,P.y)*(1.-smoothstep(24.,25.,P.y))*smoothstep(1.,-1.5,max(abs(P.x+4.)-13.,abs(P.z-2.)-13.)+4.*(a0.z-.5));tn=mix(tn,${tone('nest')},ne*.4);
float lo=max((1.-smoothstep(.9,1.6,P.y))*step(P.z,-6.)*step(-41.,P.z)*step(P.x,-3.),(1.-smoothstep(-3.6,-2.6,P.y))*step(14.,P.z)*step(P.z,34.));tn=mix(tn,${tone('wet')},lo*.45);
c*=tn;
cd=max(.75*smoothstep(.6,.74,cvg(vec3(P.x*.75,P.y*.16,P.z*.75)+.5*a0.xyz).x+.1*(a1.y-.5))*(1.-.55*max(up,0.)),lo*.8);
float mo=C.y*(.45+.75*smoothstep(-.35,.7,up))*1.1+.75*(a1.x-.5)+.8*(a0.y-.5)+.35*(a2.x-.5);cm=smoothstep(.42,.66,mo);
float po=C.x+(.2*(a1.z-.5)+.3*(a2.y-.5))*step(.01,C.x);cd=max(cd,.9*smoothstep(.1,.8,po));cw=smoothstep(.97,1.04,po);
if(C.x<-.02)lw=smoothstep(.44,.52,-C.x+.42*(a1.x-.5)+.34*(a2.y-.5)+.4*(cvg(P*11.).x-.5)*(1.-smoothstep(.2,.6,pw*11.)))*smoothstep(.45,.7,up);
}else cm=step(C.y,${f((PIECE + CUSHION) / 2)});
if(cm>0.){float w=1.-smoothstep(.25,.7,pw*70.);vec4 o=cvg(P*34.),q=cvg(CQ*P*75.);float tf=.55*o.x+.45*mix(.5,q.y,w);
c=mix(c,(sk>.5?mix(vec3(.8),${tone('moss')},.55+.45*a1.z):vec3(1))*vec3(.5,.52,.36)*(.3+1.3*tf)*(.8+.5*a1.w),cm);ch=mix(ch,ch*.4+.02*cm+.011*tf,cm);cd*=1.-.7*cm;}
if(lw>0.){float w=1.-smoothstep(.2,.6,pw*46.),v=1.-smoothstep(.25,.7,pw*17.);vec2 gd=P.xz+.35*(a0.xy-.5)+.12*(a2.xz-.5);
vec4 g1=cvg(vec3(gd.x*21.,gd.y*6.,3.)),g2=cvg(vec3(gd.x*7.+5.,gd.y*24.,9.)),g3=cvg(vec3(gd.x*58.,gd.y*17.,5.));float tf=mix(.5,.55*max(g1.x,g2.y)+.45*mix(.5,max(g3.x,g3.y),w),v);tf=clamp(.5+1.*(mix(cvg(P*26.).x,tf,.55*v)-.47)+.6*(cvg(CQ*P*9.).x-.5),0.,1.3);
c=mix(c,mix(${v3(LAWN.dark)},${v3(LAWN.light)},clamp(smoothstep(.3,.7,a0.x+.35*(a1.w-.5)+.25*(a2.x-.5))+.5*(a2.w-.5),0.,1.))*(.3+1.2*tf)*(1.-.4*(1.-smoothstep(.5,1.,lw))),lw);
ch=mix(ch,.3*ch+.045+.03*tf*v,lw);cd*=1.-lw;cm=max(cm*(1.-lw),0.);}
c*=1.-.24*cd;h=mix(ch,.25*ch,max(cw,.55*cd));f*=1.-cw;t.a=1.;
c=mix(c,c*vec3(.1,.3,.34),cw);
}
#endif
`;

/** The wet stone's highlight, and a pool's: its water flat, barely stirred. */
const SPEC = `#ifdef CAVE
if(abs(L-${TEX.ROCK}.)<.5){R=mix(vec2(.05,9.),vec2(.4,45.),cd*(1.-cm));
if(cw>0.){vec4 o=cvg(vec3(P.x*7.+T*.35,T*.4,P.z*7.));m=normalize(mix(m,vec3((o.x-.5)*.035,1,(o.y-.5)*.035),cw));R=mix(R,vec2(.5,300.),cw);}}
#endif
`;

/**
 * What the wet stone and the water mirror: the glows near by, and the cave round them, its light taken as the
 * pixel's own (l) and its patches from the noise where the ray would meet a wall some metres off. Then, on what is not the
 * map's own (DEN: runners, weapons), a faint cold rim (RIM).
 */
const REFLECT = `#ifdef CAVE
${CAUSTICS}if(cw+cd>.05&&abs(L-${TEX.ROCK}.)<.5&&g<.5){
c+=cw*((.22+.9*fr)*e(l)*.17*(.1+1.7*smoothstep(.35,.65,cvg((P+r*2.4)*vec3(2.1,1.1,2.1)).x))+(.3+.9*fr)*cvl(P,r,1.));
c+=(1.-cw)*cd*(1.-cm)*(.012+.16*fr)*e(l);}
#endif
#ifdef DEN
c+=${v3(RIM.tint)}*pow(1.-clamp(dot(n,V),0.,1.),2.)*smoothstep(${f(RIM.from)},${f(RIM.full)},length(P-E))*(1.-g);
#endif
`;

/** The mist, the halos and the sun's beams (day/rays.ts) over the pixel's colour, before the haze: lit as the pixel is. */
const FOG = `#ifdef CAVE
{vec3 d=P-E;float z=max(length(d),1e-3);d/=z;float k=${MISTS.map(m => `cvm(d,z,${v3(m.min)},${v3(m.max)},${f(m.high)},${f(m.thick)})`).join('+')};
if(k>0.)c=mix(c,vec3(.012,.018,.022)+.12*e(l)*(1.-g),min(1.-exp(-k),.5));
c+=cvh(d,z)/(1.+2.*dot(c,vec3(.33)));
${beams(true)}}
#endif
#ifdef DEN
{vec3 d=P-E;float z=max(length(d),1e-3);d/=z;${beams(false)}}
#endif
`;

/** The sun, on the rock and on who stands in it (day/rays.ts). */
const LIT = `#if defined(CAVE)||defined(DEN)
${SUN_LIT}#endif
`;

const EXPOSE = `#if defined(CAVE)||defined(DEN)
${EXPOSED}#endif
`;

/** What the caves' chunk brings to the scene's shaders. */
export const CAVES_SHADER: SceneryShader = {
  defines: (def, land) =>
    def.scenery === 'caves' ? (land ? '#define CAVE\n' : '#define DEN\n') : '',
  evenShade: true,
  bareRock: true,
  glsl: {
    ...{ noise: NOISES, own: OWN, height: SCARS_GLSL, surface: WOOL_GLSL + SURFACE, spec: SPEC },
    ...{ lit: LIT, reflect: EXPOSE + REFLECT, fog: FOG },
  },
};
