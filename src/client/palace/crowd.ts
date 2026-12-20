// The crowd on the palace's stands, moved by the vertex shader (the user, 2026-12-19: the stands
// alive): VERT's //CROWD (render/shader/vert.ts), which the chunk brings as Decor.crowd. The
// figures are baked once in the land's vertices (stands.ts); each vertex says in its layer (c.z,
// the flat layer -1 otherwise) whose it is and where it hangs, and the shader moves it from the
// scene's Cw uniform alone (render.ts: x the seconds since the first frame, y the excitement 0 to 1,
// z when the wave started on that clock): no work on the CPU a frame, no geometry rebuilt.
//
// The layer is -(MARK + q), q an integer under 2^23 so that float32 keeps it exactly:
//   bits 17-22  the figure's seed, 0 to 63: its phases and rates;
//   bit 16      an arm's vertex;
//   body        bits 0-8: its height over the figure's feet, cm;
//   arm         bit 15 the arm on the +z side of the body, bits 8-14 how far its shoulder is over
//               the vertex, cm + 8 (the round end over it), bits 0-7 how far the vertex is along z
//               from the shoulder, mm + 128.
// The shader turns an arm about the x axis through its shoulder (the figures face the hall along
// x: seen from it, an arm goes up sideways), then moves it with the body at the shoulder's height.
// Where a figure is along the stands (the wave's phase) is its place on the row, z rounded to the
// row's step: its own vertices are all within half a step of it.
import { CHEER, CROWD, STANDS } from './data';

/** Under every layer the shader knows: a crowd's vertex is -(MARK + q). */
export const MARK = 1000;

/** The z of the first figure of a row (stands.ts crowd()): the row steps CROWD.gap from it. */
export const ROW0 = STANDS.z0 + 0.6;

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(Math.round(v), lo), hi);

/** The layer of a body's or head's vertex `h` metres over its figure's feet, of the seed `seed` (0 to 63). */
export const bodyMark = (seed: number, h: number) =>
  -(MARK + (seed << 17) + clamp(h * 100, 0, 511));

/**
 * The layer of an arm's vertex `dy` metres under its shoulder and `dz` metres along z from it, on
 * the +z side of the body if `plus`, of the seed `seed`.
 */
export const armMark = (seed: number, plus: boolean, dy: number, dz: number) =>
  -(
    MARK +
    (seed << 17) +
    65536 +
    (plus ? 32768 : 0) +
    (clamp(dy * 100 + 8, 0, 127) << 8) +
    clamp(dz * 1000 + 128, 0, 255)
  );

/** A number as a GLSL float, in brackets when negative: `a-${f(-1)}` is no decrement. */
const f = (v: number) => (v < 0 ? `(${v.toFixed(4)})` : v.toFixed(4));

const { ola } = CHEER;
/** The stands' loop, metres: up the east side from its south end, back down the west. */
const [Z0, Z1] = [STANDS.z0, STANDS.z1];
const LOOP = 2 * (Z1 - Z0);
/** Where the wave's front ends: its last lap past the last figure, and its width more. */
const END = (ola.laps - 1) * LOOP + 3 * ola.width;

/**
 * VERT's //CROWD: the crowd's motion. Calm, each figure sways, leans and bobs on its own phase and
 * rate, sagging a little, an arm up now and then (CHEER.up of the time) and waving; excited, it
 * straightens, jumps and has its arms up most of the time. The wave lifts each figure in turn, arms
 * straight up, round the loop from the east row's south end. No loop: a branch on the layer.
 */
export const CROWD_GLSL = `#define CROWD
uniform vec4 Cw;
void crowd(){
if(c.z>-${MARK - 1}.)return;
int q=int(.5-c.z)-${MARK};
float t=Cw.x,e=Cw.y,s=float(q>>17)/64.,ph=s*6.2832,rt=.75+.5*fract(s*7.31),sd=p.x>0.?1.:-1.,h;
bool am=(q&65536)!=0;vec3 a=p;
if(am){a.y+=float((q>>8)&127)*.01-.08;a.z-=float((q&255)-128)*.001;h=${f(CROWD.shoulder)};}else h=float(q&511)*.01;
float zc=${f(ROW0)}+${f(CROWD.gap)}*floor((a.z-${f(ROW0)})/${f(CROWD.gap)}+.5),u=sd>0.?zc-${f(Z0)}:${f(2 * Z1 - Z0)}-zc;
float w=(t-Cw.z)*${f(ola.speed)}-u,x=w-${f(LOOP)}*floor(w/${f(LOOP)}+.5),o=w>${f(-3 * ola.width)}&&w<${f(END)}?exp(-x*x*${f(1 / ola.width ** 2)}):0.;
float j=e*e*${f(CHEER.jump)}*pow(abs(sin(t*(5.2+1.6*s)+ph)),1.5),b=max(e,o);
vec3 d=vec3(-sd*h*${f(CHEER.lean)}*(1.+sin(t*rt*.9+ph*2.3)+2.*e),${f(CHEER.bob)}*(.5+.5*sin(t*rt*2.1+ph*1.7))+j+${f(ola.lift)}*o-h*${f(CHEER.slump)}*(1.-b),h*${f(CHEER.sway)}*(1.+e)*sin(t*rt*1.3+ph));
C.z=-1.;
if(!am){P=p+d;return;}
float zs=(q&32768)!=0?1.:-1.,sa=fract(s*13.7+zs*.17+.5),cy=fract(t*(.09+.05*sa)+sa),v=1.-abs(cy-.5)*2.,du=${f(CHEER.up)}+${f(0.9 - CHEER.up)}*e;
float th=smoothstep(.925-du,1.075-du,v)*(${f(CHEER.raise)}+.3*sa+sin(t*(7.+3.*sa)+ph)*${f(CHEER.wave)}*(1.+2.*e));
th=mix(th,3.,o);
float an=-zs*th,cs=cos(an),sn=sin(an);vec3 r0=p-a;
P=a+d+vec3(r0.x,r0.y*cs-r0.z*sn,r0.y*sn+r0.z*cs);
N=vec3(n.x,n.y*cs-n.z*sn,n.y*sn+n.z*cs);}
`;
