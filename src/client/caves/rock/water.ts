// The stream's pixel (stream.ts), in the scene's fragment shader under CAVE (glsl.ts), after Landfall's sea
// (landfall/water.ts): drawn twice, blended, first with Z at 2 what it lets through of its bed, then with Z at 1 the
// light it adds: what it scatters, the glows mirrored on its ripples, the foam. Its ripples and its foam are carried
// by the flow (N.xz), two copies half a period apart, one faded out while it starts again.
import { UNDER_GLSL } from '../dive/surface';
import { FALL } from './data';

const g = (x: number) => (Number.isInteger(x) ? `${x}.` : `${x}`);

/** The light at the water: the rock's own there (C.w) and the frame's lamps, on the normal `n`. */
const LIT = `vec3 lw=(H[1]*.6+.1)*C.w;for(int i=0;i<16;i++){if(i>=Q)break;vec3 d=A[i].xyz-P;float dd=dot(d,d),rr=A[i].w*A[i].w;if(dd>=rr)continue;float w=1.-dd/rr;lw+=K[i].rgb*w*w*(.35+.65*max(dot(n,d)/sqrt(max(dd,1e-4)),0.));}lw=e(lw);`;

export const STREAM_GLSL = `{vec3 V=normalize(E-P),c;
if(C.y<${g(FALL + 1.5)}){float t=C.y+${g(-FALL)},u=C.x;vec3 n=normalize(N),q=vec3(P.z*6.,P.y*.9+T*3.4,3.);
float a=cvg(q).x*.6+cvg(q*vec3(2.7,1.9,1)+5.).y*.4,b=smoothstep(.3,.62,a+.25*t),ed=1.-smoothstep(.4,1.,abs(u)+1.1*(a-.5)),fo=ed*(.12+.88*b)*smoothstep(0.,.06,t);
if(Z>1.5){o=vec4(vec3(1.-.8*fo),1);return;}
${LIT}c=lw*(vec3(.3,.38,.42)*fo*(.45+.9*b)+.5*fo*smoothstep(.8,1.,t));
#ifdef VISION
if(Vn>0)c=hv(c);
#endif
o=vec4(c,1);return;}
${UNDER_GLSL}float d=C.x;vec2 v=N.xz,w=vec2(fract(T*.45),fract(T*.45+.5));float sp=length(v),k=abs(2.*w.x-1.),pf=length(fwidth(P.xz));
vec2 p=P.xz-v*w.x*1.7,q=P.xz-v*w.y*1.7+5.3;
vec4 a=mix(cvg(vec3(p.x*2.6,T*.5,p.y*2.6)),cvg(vec3(q.x*2.6,T*.5,q.y*2.6)),k),b=mix(cvg(vec3(p.x*8.5,T*.9,p.y*8.5)),cvg(vec3(q.x*8.5,T*.9,q.y*8.5)),k);
float ff=1.-smoothstep(.2,.7,pf*8.5);b=mix(vec4(.5),b,ff);
vec2 gd=((a.xy-.5)*.22+(b.xy-.5)*.2)*(.35+.65*sp)*(.4+.6*smoothstep(0.,.15,d));vec3 n=normalize(vec3(-gd.x,1,-gd.y));
float fr=.03+.8*pow(clamp(1.-dot(n,V),0.,1.),5.),fall=1.-smoothstep(.4,2.6,length(P.xz-CFALL)),nz1=.6*a.z+.4*b.z;
nz1=mix(nz1,cvg(vec3(p.x*17.,T,p.y*17.)).x*(1.-k)+cvg(vec3(q.x*17.,T,q.y*17.)).x*k,.35*ff);float fo=smoothstep(.62,.8,nz1+.5*(1.-smoothstep(.05,.7,C.y))*(.55+.45*sp)+.5*fall+.01)*smoothstep(0.,.03,d);
vec3 tr=exp(-vec3(3.4,1.5,1.2)*d);
if(Z>1.5){o=vec4(tr*(1.-fr)*(1.-.75*fo),1);return;}
${LIT}vec3 r=reflect(-V,n);r.y=abs(r.y);
c=lw*vec3(.012,.05,.055)*(1.-tr.g)*(1.-fo)+fo*lw*vec3(.34,.42,.44)*(.5+.6*b.w)
+(1.-fo)*(fr*lw*.3*smoothstep(.3,.75,cvg((P+r*4.)*vec3(.6,.35,.6)).x)+(.035+.8*fr)*cvl(P,r,1.6));
#ifdef VISION
if(Vn>0)c=hv(c);
#endif
o=vec4(c,1);return;}`;
