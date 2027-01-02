// Tranquility's GLSL in the scene's fragment shader (render/shader/frag.ts), each piece at its
// place there (render/scenery/types.ts FragHook), under MOON: the craters, the globe seen from
// orbit, the stars, the indoor windows. Registered by moonscape/scenery.ts.
import { ORBIT } from '../../shared/constants/core';
import { TEX } from '../../shared/types';
import { PANE } from '../mesh';
import { CRATER_MIN } from './data';
import { MARK_GLSL } from './mark';
import { MOON_R } from '../render/constants';
import { PIXEL_GROUND } from '../render/shader/pieces';

/**
 * The craters' relief (ct, cs, cr), the globe seen from orbit (gh, mg) and the stars (sk).
 *
 * ct() is one size class of the ground's craters, a cell of `s` metres, `D` metres from the eye: the
 * slope (xy) and the tone (z). A cell has one or none, by a slow wave over the cells (`k`: clusters
 * and clear zones); its radius goes by a cube (many small, few large), from CRATER_MIN up. `f` is its age: 1 fresh, steep,
 * sharp and with a pale blanket, 0 worn down. The bowl is a parabola of slope `a` at the rim, whose
 * shadow under the sun O is the overlap of the rim's disc and the same disc moved 2 tan(sun) / a
 * sunward: a crescent, and none in a bowl flatter than the sun is high. `w` is the rim's width, never
 * under a pixel's. What looks at the sun is lightened in the tone as well: the light alone left
 * the worn ones a dark half with no lit one.
 *
 * It runs on every pixel of the ground, so a cell is thrown out on its hash alone, before the wave's
 * two sines: over the largest `k` (.33 + .42) or further than the largest crater reaches (1.75 * .39
 * of a cell, .47 squared). cs() is 0 past 35 cells of the largest class, 2731 m: mg() stops there, and
 * does without it over the crater (Cb) until the ground fades, for the relief hides the globe there.
 *
 * mg() sees the globe from under the eye: `a` moves its pattern by where the eye is over the map, so
 * that it slides under a ship as the base does while the two fade into each other.
 * The finest tone, cells of 434 m, is looked up on tilted axes (an orthonormal matrix) bent by a slow
 * sine (the user, 2027-01-02): the ground lay along a plane of its lattice, whose cells showed as square
 * patches from 600 m up.
 */
export const MOON_HEAD = `#ifdef MOON
vec3 ct(vec2 q,float s,float D,vec2 m){q/=s;vec2 i=floor(q),b=i-step(q-i,vec2(.5));vec3 o=vec3(0,0,1);
for(int j=0;j<4;j++){vec2 c=b+vec2(j&1,j>>1);vec3 h=hs(vec3(c,s));vec2 v=q-c-.2-.6*h.xy;if(h.z>.75||dot(v,v)>.47)continue;float k=.33+.42*sin(c.x*.8+1.9*sin(c.y*.55+s));if(h.z>k)continue;
h.z/=k;float r=mix(max(${CRATER_MIN.toFixed(2)}/s,.06),.39,h.z*h.z*h.z);v/=r;float d=length(v);if(d>1.75)continue;
vec2 u=v/max(d,1e-3);float f=fract(h.x*91.7);d*=1.+.28*(fract(h.y*57.3)-.5)*u.x*u.y+.1*(f-.5)*u.x*(4.*u.x*u.x-3.);
f=smoothstep(.3,1.,f);float w=.06+.12*(1.-f)+.002*D/(r*s),e=clamp((1.6-d)/.6,0.,1.),S=smoothstep(1.-w,1.+w,d),a=(.3+.6*f)/(1.+.012*s);e*=e*e;
u*=mix(a*d,-.8*a*e,S);o.xy+=u;
o.z*=(1.-.5*(1.-S)*(1.-smoothstep(1.-w,1.+w,length(v-m/a))))*(1.+min(max(-dot(u,O.xz),0.),.4)+(.18+.22*f)*e*S-.1*f*(1.-S));}
return o;}
vec3 cs(vec2 q,float D){vec3 a=vec3(0,0,1);vec2 m=2.*O.xz*O.y/max(dot(O.xz,O.xz),1e-3);for(int i=0;i<3;i++){float s=9.*exp(1.08*float(i)),w=1.-smoothstep(s*12.,s*35.,D);if(w>0.){vec3 c=ct(q,s,D,m);a.xy+=c.xy*w;a.z*=mix(1.,c.z,w);}}return a;}
vec4 cr(vec3 p,float s){vec3 q=p*s,i=floor(q),b=i-step(q-i,vec3(.5));vec4 o=vec4(0,0,0,1);
for(int j=0;j<8;j++){vec3 c=b+vec3(j&1,(j>>1)&1,j>>2),h=hs(c+s);if(h.x>.5)continue;
float r=.06+.37*h.y*h.y*h.y;vec3 v=(q-c-.2-.6*h)/r;float d=length(v);if(d>1.6)continue;
o.xyz+=v/max(d,1e-3)*cp(d);o.w*=ca(d);
if(h.z>.95)o.w*=1.+.3*exp(-1.2*max(d-1.,0.))*hs(floor(vec3(v*4.))).x;}
return o;}
bool gh(vec3 d,out vec3 p){vec3 o=vec3(0,1.+Ob.x,0);float b=dot(o,d),q=b*b-dot(o,o)+1.;p=normalize(o+d*(-b-sqrt(max(q,0.))));return q>0.&&b<0.;}
#endif
${MARK_GLSL}#ifdef MOON
vec3 mg(vec3 d,float px,out bool t){vec3 p;t=gh(d,p);if(!t)return vec3(0);
vec3 a=p+vec3(E.x,0,E.z)/${MOON_R}.;float T=length(p-vec3(0,1.+Ob.x,0)),fp=px*T,ma=smoothstep(.42,.6,n3(a*3.)+.5*n3(a*9.)-.25);
vec3 z=mat3(.8,.36,-.48,-.6,.48,-.64,0.,.8,.6)*a*4e3;float al=mix(1.9,.9,ma)*(.8+.4*n3(a*60.))*(.85+.3*n3(z+.35*sin(z.yzx*1.7)));vec3 g=vec3(0),G=g;
for(int i=0;i<8;i++){float s=12.*exp(1.22*float(i));if(s*fp>.4)break;if(s*T<.05)continue;vec4 c=cr(a,s);float w=1.-smoothstep(.15,.4,s*fp);g+=c.xyz*w*(.3+.14*float(i));al*=mix(1.,c.w,w);}
float m=T*${MOON_R}.;vec2 q=(E+d*m).xz;if(m<2740.&&(Ob.y>0.||length((q-Cb.xy)*Cb.zw)>1.)){vec3 c=cs(q,m);G=vec3(c.x,0,c.y);al*=c.z;}
if(Ob.y>0.)al*=MARK(q,fp*${MOON_R}.);
vec3 n=normalize(p-(g-p*dot(g,p))-G);
return textureLod(S,vec3(.5,.5,${TEX.STONE}.),12.).rgb*al*(e(X*max(dot(n,O),0.))+.04)*smoothstep(-.05,.1,dot(p,O));}
vec3 sk(vec3 d,float px){vec3 c=vec3(0);
for(int l=0;l<2;l++){float s=l>0?150.:60.;vec3 i=floor(d*s),h=hs(i+s*.1);if(h.x>(l>0?.04:.09))continue;
vec3 a=normalize(i+.2+.6*h);if(floor(a*s)!=i)continue;float b=l>0?.25+.4*h.y:.5+2.2*h.y*h.y*h.y,w=max(px,.0011);
float r=length(d-a)/w;c+=b*exp(-r*r*1.4)*vec3(1.-.25*h.z,.9+.05*h.z,.75+.25*h.z);}
return c;}
#endif
`;

/** The globe, drawn at half size (ORB), laid over the sky. */
export const MOON_SKY = `#ifdef MOON
if(Ob.x>0.){vec4 m=texture(Og,gl_FragCoord.xy*.5/vec2(textureSize(Og,0)));s=s*(1.-Ob.z*m.a)+Ob.z*m.rgb;}
#endif
`;

/** The ORB program's body: the globe toward the pixel. */
export const MOON_ORB = `vec3 d=normalize(P);bool t;o=vec4(mg(d,length(fwidth(d))*.5,t),t);
`;

/** How much of a pixel the sky takes: the crater fading into the globe over the edge of space. */
export const MOON_SKY_FADE = `#ifdef MOON
if(Y<.5){fa=Ob.w>.5?0.:max(Ob.y*smoothstep(120.,260.,length(P-E))*step(P.y,${ORBIT.SEAM}.),Ob.z*smoothstep(1.25,1.6,length((P.xz-Cb.xy)*Cb.zw)));
if(Ob.w>.5&&Ob.x>0.){vec3 p;if(gh(normalize(P-E),p))discard;}}
#endif
`;

/** The craters on the regolith's tone and normal, and the footprints' darkening. */
export const MOON_STONE = `#ifdef MOON
if(Sn>0.){float uw=smoothstep(.7,.95,normalize(N).y);if(uw>0.){vec3 cq=cs(P.xz,length(P-E));t.rgb*=mix(1.,cq.z,uw);cg=-uw*vec3(cq.x,0,cq.y);}}
#ifdef PRINTS
t.rgb*=1.-.3*prk;
#endif
#endif
`;

/** The footprints' depth on the regolith. */
export const MOON_HEIGHT = `#if defined(PRINTS)&&defined(MOON)
h+=ks*prh;
#endif
`;

/** The windows' reflection (PANE), then the traced one of the indoor windows (Decor.glaze at //GLAZE). */
export const MOON_REFLECT = `#ifdef MOON
if(abs(L-(${PANE}))<.05){c=mix(c,mix(k,(.25+.75*X)*.56,smoothstep(.02,-.2,r.y))+exp(-abs(r.y-.02)*30.),.3+.5*fr)+X*(.6*pow(max(dot(r,O),0.),60.)+3.*pow(max(dot(r,O),0.),900.));}
//GLAZE
#endif
`;

/** The globe laid over the pixel where the crater fades into it; the mark that the loose ground takes no ink. */
export const MOON_OVER = `#ifdef MOON
if(fa>.002)o.rgb=mix(o.rgb,gk,fa);
#endif
${PIXEL_GROUND}`;

/** The stars in the clear sky (CLEAR_SKY), where the map shows them (Sn). */
export const MOON_STARS = `#ifdef MOON
if(px>0.)c+=Sn*sk(d,px);
#endif
`;
