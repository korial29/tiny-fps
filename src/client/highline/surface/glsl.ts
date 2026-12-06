// The city's shader (CITY, render/shader/variants.ts) reads Highline's surfaces (ids.ts) from their
// own texture array, Ha on unit 3. Each piece goes where render/shader/frag.ts names it.
import { HS, INDEX, SURFACES } from './ids';

const f = (x: number) => (Number.isInteger(x) ? `${x}.` : `${x}`);

/**
 * Declarations, after the noises: the array, each surface's span, panels across and up and mottle
 * (HM), its highlight (HR), and surf(), the surface a layer names (-1: a shared layer).
 */
export const CITY_HEAD = `#ifdef CITY
uniform sampler2DArray Ha;
const vec4 HM[${SURFACES.length}]=vec4[](${SURFACES.map(s => `vec4(${f(s.span)},${f(s.across)},${f(s.up)},${f(s.mottle)})`)});
const vec2 HR[${SURFACES.length}]=vec2[](${SURFACES.map(s => `vec2(${f(s.spec[0])},${f(s.spec[1])})`)});
int surf(float L){return ${SURFACES.map((s, i) => `abs(L-${s.layer.toFixed(2)})<.02?${i}:`).join('')}-1;}
#endif
`;

/** Pane of the curtain wall a pixel is on: a metre across, a storey up. */
const PANE = 'vec2(floor(C.x),floor(C.y*.25))';

/**
 * After the shared texture's fetch t: on a surface, t comes from Ha instead, each tile shifted by
 * whole panels from a hash of where it lies, its gradients from the unshifted coordinates (so the
 * shift leaves no seam of a wrong mip level); then a tone a panel and a slow mottle at 5 and 21 m.
 * The curtain wall's panes each take a tint, and blinds down to a height of their own behind some;
 * the roofs get a drain in some cells of 6 m, on a slab's centre, with a wet stain round it. The
 * blinds' slats fade as they near a pixel's size. ak: the surface (-1: none), gw: how much of the
 * pixel is the curtain wall's glass (dark) and not its pale frames, cx and cy: C.xy's slopes.
 */
export const CITY_PIXEL = `#ifdef CITY
int ak=surf(L);float gw=0.;vec2 cx=dFdx(C.xy),cy=dFdy(C.xy);
if(ak>=0){vec4 hm=HM[ak];float hf=float(ak);vec2 uv=C.xy/hm.x,ce=floor(uv),sh=floor(vec2(h3(vec3(ce,hf)),h3(vec3(ce,hf+17.)))*hm.yz)/hm.yz;
t=textureGrad(Ha,vec3(uv+sh,hf),cx/hm.x,cy/hm.x);
t.rgb*=1.+hm.w*(.5*(h3(vec3(floor(uv*hm.yz),hf+31.))-.5)+vn(C.xy*.21+hf)-.5+.7*(vn(C.xy*.047+hf+3.)-.5));
if(ak==${INDEX.CURTAIN}){vec2 pn=${PANE};float yy=C.y-4.*pn.y;gw=smoothstep(.45,.3,t.g);vec3 ph=vec3(h3(vec3(pn,71.)),h3(vec3(pn,73.)),h3(vec3(pn,79.)));
t.rgb*=1.+gw*(ph-.5)*vec3(.3,.25,.35);
float bl=ph.x<.4?3.-2.5*ph.y*ph.y:9.;
if(yy>bl&&yy<3.){float sm=1.-smoothstep(.3,.9,max(abs(cx.y),abs(cy.y))*20.),sl=fract(yy*20.);
vec3 bc=mix(vec3(.55,.54,.5),vec3(.3,.31,.32),ph.z)*(1.-.3*sm*smoothstep(.55,.95,sl));t.rgb=mix(t.rgb,bc*.6,.8*gw);}}
if(ak==${INDEX.ROOF}){vec2 dc=floor(C.xy/6.);vec3 dh=vec3(h3(vec3(dc,83.)),h3(vec3(dc,89.)),h3(vec3(dc,97.)));
if(dh.x<.3){float py=dc.y*6.+1.25+floor(dh.z*8.)*.5;vec2 p0=vec2(dc.x*6.+1.+floor(dh.y*4.)+.5*step(mod(floor(py*2.),2.),.5),py),d=abs(C.xy-p0);float r=max(d.x,d.y);
t.rgb*=1.-.25*smoothstep(1.,.15,length(C.xy-p0));
if(r<.16){float sm=1.-smoothstep(.3,.9,max(length(cx),length(cy))*25.),sl=mix(.5,step(.45,fract((C.x-p0.x)*25.)),sm);
t=r>.135?vec4(.42,.42,.41,.5):vec4(vec3(.1,.1,.095)+.24*sl,.2+.25*sl);}}}}
#endif
`;

/** After the relief's fade f: a surface's own texel density. */
export const CITY_RELIEF = `#ifdef CITY
if(ak>=0)f=1.-smoothstep(.6,2.5,${HS}./HM[ak].x*max(length(cx),length(cy)));
#endif
`;

/** After the bumped normal m: each pane of the curtain wall leans a little its own way, so the sky it mirrors breaks pane by pane. */
export const CITY_NORMAL = `#ifdef CITY
if(ak==${INDEX.CURTAIN}){vec2 pn=${PANE};m=normalize(m+.035*gw*(vec3(h3(vec3(pn,101.)),h3(vec3(pn,103.)),h3(vec3(pn,107.)))-.5));}
#endif
`;

/** After the highlight's row R: a surface's own. */
export const CITY_SPEC = `#ifdef CITY
if(ak>=0)R=HR[ak];
#endif
`;
