// Seraphfall's sky, haze and light (docs/SERAPH.md), spliced into FRAG under SERAPH (render/shader.ts):
// Heaven overhead, a bruised horizon, Hell underneath. The camera looks down as much as up on this
// map, so the sky is a function of the whole sphere of view directions. No DOM.

/**
 * What the haze's low layer weighs under SERAPH, in place of FOG_LAYER: the smoke that rises from
 * below is several times the haze at the keel, so the far pieces of the body sink into the abyss.
 */
export const ABYSS_LAYER = 3;

/** The colours the shader paints besides the def's sky (Heaven's zenith, the horizon's amber): the bruise over the horizon, the embers' red under it, the pit. */
export const BRUISE = [0.33, 0.17, 0.42];
export const EMBER = [0.3, 0.045, 0.028];
export const PIT = [0.075, 0.016, 0.022];

/**
 * Before main(): kn() is the shoulder every colour of the map goes through, linear up to 0.7 and
 * easing to 1 above, so a white feather under the gold sun keeps its shading; dn() is a still
 * screen-space dither of one 8-bit step that hides the banding of the slow gradients; sg() is the
 * sky's gradient along the view direction d, which the haze fades into (Heaven's gold above, the
 * bruise then the amber at the horizon, the embers' red then the pit below, and the broad
 * radiance around the light, O); sf() is the shafts of light, a function of the angle around O
 * only: they fan out from Heaven and stand still on the screen.
 */
export const SERAPH_HEAD = `float vn(vec2 p);
vec3 kn(vec3 c){return mix(c,1.-.3*exp((.7-c)/.3),step(.7,c));}
float dn(){return(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/160.;}
vec3 sg(vec3 d){float h=d.y,k=max(dot(d,O),0.);
vec3 c=h>0.?mix(vec3(${BRUISE}),H[3],smoothstep(0.,.8,pow(max(h,0.),.7))):mix(vec3(${PIT}),vec3(${EMBER}),exp(h*3.5));
return mix(c,H[4],exp(-abs(h)*(h>0.?7.:11.)))+H[3]*.3*k*k*k*k*k*k*smoothstep(-.2,.3,h);}
float sf(vec3 d){vec3 u=normalize(cross(O,vec3(1,0,0)));vec2 a=normalize(vec2(dot(d,u),dot(d,cross(O,u)))+1e-5);float k=max(dot(d,O),0.);
return vn(a*3.+T*.008)*vn(a*7.-T*.011+3.)*smoothstep(.15,.85,k)*(1.-smoothstep(.96,1.,k))*smoothstep(-.05,.3,d.y);}
`;

/**
 * K1()'s body under SERAPH. A reflection (px 0) takes the gradient alone. The sky's pixels add the
 * high cloud (two octaves on a plane overhead, drawn out along x, fading before the horizon where it would crawl),
 * the shafts and the core of the radiance above; below, veins of slow glow far under the eye, bent by the smoke
 * that drifts across them nearer the eye, both on planes the eye moves over (the parallax is the depth) and
 * faded out toward the horizon, where a pixel would span many of their cells.
 */
export const SERAPH_SKY = `float h=d.y,k=max(dot(d,O),0.);vec3 c=sg(d);
if(px>0.){
if(h>0.){vec2 q=d.xz/(h+.3);float n=vn(q*vec2(2.2,5.)+T*.004)*.6+vn(q*vec2(5.,11.)-T*.006+7.)*.4;
c=mix(c,H[3]*.4+.62,.5*smoothstep(.42,.8,n)*smoothstep(.03,.35,h));
c+=(H[3]*.5+.5)*(.3*sf(d)+.6*pow(k,48.));}
else{float w=max(-h,.12),f=smoothstep(.1,.5,-h);vec2 r=E.xz+d.xz*((E.y+90.)/w);
float s=vn(r*.009+vec2(T*.015,0))*.6+vn(r*.023+9.)*.4;vec2 q=E.xz+d.xz*((E.y+190.)/w)+s*70.;
float n=vn(q*.0045+T*.006)*.6+vn(q*.012-T*.009+5.)*.4,v=1.-abs(2.*n-1.);
c+=f*vec3(1,.3,.06)*(.32*v*v*v+.26*smoothstep(.35,.8,n))*(.85+.15*sin(T*.4+n*9.));
c*=1.-f*.4*smoothstep(.4,.75,s);}}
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
export const SERAPH_TONE = `c.g*=mix(1.,mix(.5,1.,clamp(c.b/max(c.r,1e-3),0.,1.)),z);c=mix(kn(c),c,min(g,1.));`;

/** The haze's colour: the sky's gradient where the pixel is seen, and the shafts in front of what is far. */
export const SERAPH_HAZE = `fc=kn(sg(kd)+(H[3]*.5+.5)*.3*sf(kd));`;
