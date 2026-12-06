// Seraphfall's sky, haze and light (docs/SERAPH.md), spliced into FRAG under SERAPH (render/shader.ts):
// the Gate overhead, a bruised horizon, the Maw underneath. The camera looks down as much as up on
// this map, so the sky is a function of the whole sphere of view directions, and its two landmarks
// stand in the world (landmarks.ts): they tell a runner which way is up and where the heart is. No DOM.
import { GATE, MAW } from './landmarks';

/**
 * What the haze's low layer weighs under SERAPH, in place of FOG_LAYER: the smoke that rises from
 * below is several times the haze at the keel, so the far pieces of the body sink into the abyss.
 */
export const ABYSS_LAYER = 3;

/**
 * The colours the shader paints besides the def's sky (the dusk gold round the Gate, the horizon's
 * amber): the bruise of the sky away from the Gate, the red the pit takes toward the Maw and the
 * horizon, the pit, and the calm sky seen through the Gate.
 */
export const BRUISE = [0.25, 0.13, 0.36];
export const EMBER = [0.24, 0.03, 0.02];
export const PIT = [0.016, 0.004, 0.008];
export const BEYOND = [0.15, 0.25, 0.5];

/**
 * Before main(): kn() is the shoulder every colour of the map goes through, linear up to 0.7 and
 * easing to 1 above, so a white feather under the gold sun keeps its shading; dn() is a still
 * screen-space dither of one 8-bit step that hides the banding of the slow gradients; sg() is the
 * sky's gradient along the view direction d, which the haze fades into: above, the dusk gold
 * toward the Gate (GC) and the bruise away from it; a thin amber band at the horizon; below, the
 * pit, redder toward the Maw (MC) and the horizon. sf() is the shafts of light, a function of the
 * angle around the Gate's direction only: they fan out from its ring and stand still on the screen.
 * Under the horizon (d.y <= -0.05) they are nothing: sf() returns before its two noises, which
 * saves them on every pixel of Hell seen from above.
 */
export const SERAPH_HEAD = `float vn(vec2 p);
const vec3 GC=vec3(${GATE.at}),MC=vec3(${MAW.at});
vec3 kn(vec3 c){return mix(c,1.-.3*exp((.7-c)/.3),step(.7,c));}
float dn(){return(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/160.;}
vec3 sg(vec3 d){float h=d.y,k=max(dot(d,nz(GC-E)),0.),m=max(dot(d,nz(MC-E)),0.);m*=m*m;
vec3 c=h>0.?mix(vec3(${BRUISE}),H[3],k*k):mix(vec3(${PIT}),vec3(${EMBER}),min(.7*exp(h*9.)+.8*m*m,1.));
return mix(c,H[4],exp(-abs(h)*(h>0.?12.:16.)))+(H[3]*.5+.5)*.25*pow(k,12.);}
float sf(vec3 d){if(d.y<=-.05)return 0.;vec3 g=nz(GC-E),u=normalize(cross(g,vec3(1,0,0)));vec2 a=normalize(vec2(dot(d,u),dot(d,cross(g,u)))+1e-5);float k=max(dot(d,g),0.);
return vn(a*3.+T*.008)*vn(a*7.-T*.011+3.)*smoothstep(.2,.85,k)*(1.-smoothstep(.93,.965,k))*smoothstep(-.05,.3,d.y);}
`;

/**
 * K1()'s body under SERAPH. A reflection (px 0) takes the gradient alone. A pixel of the sky
 * looks where its ray meets the Gate's plane or the Maw's (p, in radii from the centre: the eye
 * moves under them, so they sit off-centre from a wing tip), and what it draws there fades (f)
 * as the pixel's footprint on the plane nears the size of the detail, so nothing crawls toward
 * the horizon. Above: the cloud ceiling, its two octaves wound into a slow spiral about the Gate
 * and lit by it; the calm sky beyond, seen through its rim (a circle softly bent by a few slow
 * waves round it, the clouds fraying it a little: the noise alone made it a polygon); the ring, left brighter than
 * white for the bloom; and the shafts. Below:
 * the Maw's dark arms winding inward (s), veins of lava between them (v), bright near the centre
 * and faint far from it, and the white core.
 */
export const SERAPH_SKY = `float h=d.y;vec3 c=sg(d);
if(px>0.){vec3 x=vec3(0);
if(h>0.){float t=(GC.y-E.y)/max(h,.04),f=1.-smoothstep(.03,.12,px*t/h/${GATE.r}.);
vec2 p=(E.xz+d.xz*t-GC.xz)/${GATE.r}.;float r=length(p),a=1.5*log(r+.2)-T*.005;
vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*p;float n=vn(q*1.7)*.6+vn(q*4.3+7.)*.4,o=atan(p.y,p.x),e=r-1.+.03*sin(2.*o+1.3+T*.004)+.018*sin(5.*o+.4-T*.003)+.01*sin(11.*o+2.1)+.05*(n-.5);
c=mix(c,mix(vec3(${BRUISE})*.7,H[3]*.65+.22,exp(-max(e,0.)*.9))*(.45+.7*smoothstep(.3,.75,n)),f*.85);
c=mix(vec3(${BEYOND})*(.75+.9*r*r*r),c,smoothstep(-.12,0.,e));
c+=(H[3]*.5+.5)*.5*sf(d);
x=vec3(1.5,1.3,.9)*f*(exp(-e*e*220.)+.16*exp(-abs(e)*4.));}
else{float t=(E.y-MC.y)/max(-h,.04),f=1.-smoothstep(.02,.09,px*t/-h/${MAW.r}.);
vec2 p=(E.xz+d.xz*t-MC.xz)/${MAW.r}.;float r=length(p),l=log(r+.08),a=2.2*l+T*.02;
vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*p;float n=vn(q*2.3)*.6+vn(q*5.9+5.)*.4,v=1.-abs(2.*n-1.);v*=v;v*=v;
float s=.5+.5*sin(3.*atan(p.y,p.x)+5.*l-T*.05+3.*(n-.5)),g=exp(-r*.75),u=(1.-s)*(1.-s);
c=c*(1.-f*.85*s*g)+f*vec3(${EMBER})*1.5*g*u;
c+=f*vec3(1,.32,.06)*(v*(.1+1.5*g)*(1.-.75*s)+.9*g*g*u)+f*vec3(1,.55,.15)*exp(-r*3.5);
x=f*vec3(1.7,1.4,.9)*exp(-r*r*16.);}
c=kn(c)+x;}
return c;`;

/**
 * On the light of a surface, before it is applied: Hell's glow from below on what faces down (w
 * is the lit normal), stronger near the keel (U) than at the halo.
 */
export const SERAPH_UNDER = `l+=y*vec3(.7,.2,.06)*max(-w.y,0.)*(.5+.5*exp(-max(P.y-U,0.)*.04));`;

/**
 * On a pixel's colour, before the haze: the motes' own colours (seraph-sky/motes.ts; layer -3
 * has a grey and a blue only: an ember's blue is 0 and turns its green down to orange, a
 * feather's blue is its grey and stays white), then the shoulder, but on what glows (g: the lava,
 * the lights, the motes), which stays as bright as the bloom needs it.
 */
export const SERAPH_TONE = `c.g*=mix(1.,mix(.36,1.,clamp(c.b/max(c.r,1e-3),0.,1.)),z);c=mix(kn(c),c,min(g,1.));`;

/** The haze's colour: the sky's gradient where the pixel is seen, and the shafts in front of what is far. */
export const SERAPH_HAZE = `fc=kn(sg(kd)+(H[3]*.5+.5)*.3*sf(kd));`;
