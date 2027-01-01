// What the teleport of the guards' chief adds to the shaders of his special attacks (specials/glsl.ts): a kind more or two in each of its three
// programs, none of its own. All by B: how many times a line has been drawn in (state.ts drawnIn()), the seconds since he is gone, how far he
// has folded, how far the field has gathered.
import { GOING as G } from '../data/going';
import { SPECIALS as S } from '../specials/data';
import type { Added } from '../specials/types';

const f = (x: number) => (Number.isInteger(x) ? `${x}.` : `${+x.toFixed(5)}`);
const TAU = '6.28319';

/** The kinds (K), after the specials' own (WAVE, FLAT, BITS). */
export const ARCS = 3;
export const [FIELD, LEFT] = [5, 6];
export const [GRAINS, HEART, EMBERS, DUSK] = [6, 7, 8, 9];

/**
 * hs(): chance. inward(): a place on the way in of the line whose four numbers are `h`, `q` from 0 out there to 1 by him, faster and faster:
 * from the grass or the air round him, winding as it comes.
 */
const WAY = `float hs(float n){return fract(sin(n*12.9898)*43758.5453);}
vec3 inward(float q,vec4 h,float winds){float k=q*q,a=h.x*${TAU}+winds*k*(h.w<.5?-1.:1.),r=mix(${f(G.from)}*(.8+.35*h.z),${f(G.to)},k)*(1.-B.z);
return vec3(cos(a)*r,mix(.04+1.75*h.y*h.y,${f(G.heart)},k),sin(a)*r);}
`;

/** The arcs: a ribbon a row of the crescent's grid, whose first vertex is `first`, `n` cells long and `rows` rows. */
const arcs = (first: number, n: number, rows: number) => ({
  head: WAY,
  body: `if(K==${ARCS}){float j=float((gl_VertexID-${first})/${6 * n}),e=p.y*${f(rows)}-j,x=B.x*(.75+.35*hs(j+2.))+hs(j+9.),y=floor(x);
vec4 h=vec4(hs(j*3.1+y*7.7),hs(j*5.3+y*2.9+1.),hs(j+y*4.1+2.),hs(j*1.7+y+3.));float l=${f(G.arcs.long)},s=fract(x)*(1.+l),k=clamp(s-l*(1.-p.x),0.,1.);
if(y<1.){gl_Position=vec4(2,2,2,1);return;}
vec3 c=inward(k,h,${f(G.arcs.winds)}),w=inward(k+.02,h,${f(G.arcs.winds)})-c;P=A.xyz+c;vec3 v=E-P;
P+=normalize(cross(w,v))*(e*2.-1.)*max(${f(G.arcs.half)},length(v)*.0015)*(.35+.65*p.x);U=vec3(p.x,e,min(k*6.,1.)*min((1.-s+l)*4.,1.));gl_Position=m*vec4(P,1);return;}`,
});
const WHITE = `vec3(${G.white.map(f).join(',')})`;
/** Thin and clean: hot where it leads, blood red behind. It hides what is behind it, or red over grass were yellow. */
const ARCS_FRAG = `if(K==${ARCS}){float s=abs(v*2.-1.),l=U.x*U.x;a=min(1.,l*1.6)*U.z*(1.-s*s);put(mix(red(),${WHITE},smoothstep(.55,1.,l)*(1.-s))*a,a,d);return;}`;

/** What lies on the ground is seen from a little nearer the eye than it is: where the grass goes up to a rock it cut the rings (escape-rock). */
const GROUND_VERT = `if(K>=${FIELD}){vec4 z=m*vec4(P+normalize(E-P)*.35,1);gl_Position.z=z.z/z.w*gl_Position.w;}`;

/**
 * On the ground, U metres from him. FIELD: the ring that closes round him, and the threads of light that run in to it, dash after dash;
 * LEFT: the ring that goes out from there, and the scorched one.
 */
const GROUND_FRAG = `if(K==${FIELD}){float r=length(U),g=B.w,R=mix(${f(G.ring[0])},${f(G.ring[1])},g*g),x=r-R,an=(atan(U.y,U.x)/${TAU}+.5)*${f(G.threads.n)},i=floor(an),h=h2(vec2(i+3.,7.));if(r>${f(G.from + 0.4)})discard;
float z=fract(r*(1.5+.8*h)+B.x*(.8+.5*h)+h*7.),k=ln((fract(an)-.5)/${f(G.threads.n)}*${TAU}*r,${f(G.threads.half)})*smoothstep(.4,.75,z)*(1.-smoothstep(.93,1.,z))*step(h2(vec2(i,2.)),.35+.65*g)*step(0.,x)*(1.-smoothstep(${f(G.from - 0.3)},${f(G.from + 0.35)},r));
a=g*min(.85,.75*exp(-r*r*.9)+.5*exp(-abs(x)*7.));q=max(min(1.,.35+.8*g)*ln(x,.011+.007*g),k*(.4+.6*g));
put(mix(deep()*.8*a,mix(red(),${WHITE},.3*g*g),q),1.-(1.-a)*(1.-q),d);return;}
if(K==${LEFT}){float r=length(U),t=B.y,R=${f(G.ring[1])}+${f(G.wave.r - G.ring[1])}*(1.-exp(-t*${f(G.wave.slows)})),x=r-R,l=exp(-t*${f(G.wave.dies)}),k=ns(U*9.+40.,999.),z=(r-${f(G.scorch.r)}-.05*(k-.5))/${f(G.scorch.half)};
float b=exp(-z*z)*(.6+.6*k),dark=${f(G.scorch.dark)}*b*(1.-smoothstep(${f(G.scorch.goes[0])},${f(G.scorch.goes[1])},t));
a=l*(x<0.?exp(x*3.):exp(-x*16.))*.6+.9*exp(-r*r*.7)*exp(-t*2.6)*(1.-t/${f(G.over)});q=max(l*ln(x,.02),ln(z*${f(G.scorch.half)},.012)*exp(-t*4.)*smoothstep(.3,.5,k+l));
a=min(a,.85);put(mix(deep()*.8*a+vec3(.012,.008,.007)*dark,mix(red(),${WHITE},l*l*l*.6),q),1.-(1.-a)*(1.-q)*(1.-dark),d);return;}`;

/** In what flies: GRAINS drawn in to him, EMBERS that he leaves, HEART the flash he falls into (`c`, the square's corners). */
const GRAINS_VERT = `if(K==${GRAINS}){float x=B.x*(.8+.7*s.w)+s.z,y=floor(x),k=fract(x);if(y<1.){gl_Position=vec4(2,2,2,1);return;}
vec4 h=vec4(fract(s.x+y*.618),fract(s.y+y*.382),fract(s.w+y*.27),s.z);vec3 c=inward(k,h,1.2),w=inward(k+.02,h,1.2)-c,e;c+=A.xyz;e=E-c;
P=c-w*p.x*(1.+2.5*k)+normalize(cross(w,e))*p.y*max(.012,length(e)*.0015);U.z=1.-smoothstep(0.,.25,k);gl_Position=m*vec4(P,1);return;}`;
const EMBERS_VERT = `else if(K==${EMBERS}){l=.35+.7*s.w;g=4.;q.y+=${f(G.heart)};v=vec3(cos(a)*(.6+2.2*s.y),.4+1.8*s.z,sin(a)*(.6+2.2*s.y));}`;
/**
 * HEART, B its square's half side, its core's radius (both metres), how strong its shafts are, their turn: white heat in a red halo, and soft
 * shafts of light through the air, a few wide ones that drift: no star, no ball of fire. DUSK: the daylight he drinks, over all the frame.
 * At the burst it hides more of the grass, or its edge were yellow. Grains and embers: red all along but for their heads.
 */
const HEART_FRAG = `if(K==${DUSK}){put(vec3(.02,0,.004),1.,0.);return;}
if(K==${HEART}){float r=length(U.xy),m=r*B.x,g=max(1.-r,0.),an=(atan(U.y,U.x)/${TAU}+.5),c=B.y*2.4,h=c/(m+c),s=ns(vec2(an*13.+B.w,3.),13.)*.55+ns(vec2(an*23.+23.-B.w*1.7,8.),23.)*.45;
g*=g*(3.-2.*g);s=smoothstep(.45,.8,s)*g*B.z*smoothstep(0.,B.y*3.,m);float a=min(.95,mix(h*h*1.5,h*1.7,smoothstep(.08,.35,B.y))*g+s*.55),q=1.-smoothstep(B.y*.55,B.y,m);q=max(q,min(1.,1.6*h*h*h*h)*g);
put(mix(mix(deep()*1.3,red()*1.25,min(1.,h*1.3+s*.5))*a,${WHITE},q),1.-(1.-a)*(1.-q),d);return;}
if(K==${GRAINS}||K==${EMBERS}){float q=(1.-U.x)*(1.-U.z*U.z),w=1.-abs(U.y);q*=min(1.,2.*w);put(mix(red(),${WHITE},.6*q*q)*q,q,d);return;}`;
/** The flash and the heart are squares facing the eye. The heart's is where he is, but hidden by nothing of him nor cut by the grass: its depth is nearer. */
const HEART_VERT = `if(K==${HEART}){vec4 z=m*vec4(q+n*min(B.x*1.6,length(E-q)*.8),1);P=q+(x*c.x+y*c.y)*B.x;gl_Position=m*vec4(P,1);gl_Position.z=z.z/z.w*gl_Position.w;return;}`;
/** The frame whole, before all there is. */
const DUSK_VERT = `if(K==${DUSK}){gl_Position=vec4(vec2(p.x*2.-1.,p.y),-1,1);P=E;return;}`;

/** The rows of the crescent's grid (specials/shape.ts): an arc takes one each. */
const ROWS = arcs(6 * S.ring.sides * (S.ring.rows + 2), S.blade.n, S.blade.rows);

/** All of it, where the programs take it (specials/types.ts). */
export const SHADERS: Added = {
  wave: { head: ROWS.head, vert: `${ROWS.body}\n`, frag: `${ARCS_FRAG}\n` },
  flat: { vert: GROUND_VERT, frag: `${GROUND_FRAG}\n` },
  bits: {
    head: WAY,
    vert: `${DUSK_VERT}\n${GRAINS_VERT}\n`,
    facing: `||K==${HEART}`,
    square: HEART_VERT,
    flies: `${EMBERS_VERT}\n`,
    thick: `(K==${EMBERS}?.022:.011)`,
    frag: `${HEART_FRAG}\n`,
  },
};
