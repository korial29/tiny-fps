// The weed of the drowned tunnel in the water's slow swell, moved by the vertex shader (VERT's //CROWD, as the palace's
// crowd): its vertices are built once, each with how far it may go in its normal, which a thing of its own light has
// no use for. No code a frame.
import type { Vec3 } from '../../mesh';
import { SWAY } from './data';

const f = (x: number) => (Number.isInteger(x) ? `${x}.` : `${+x.toFixed(5)}`);

/**
 * What a point of a ribbon carries as its normal: metres it may go, its clump's own phase (0 to 2 pi), and how late it
 * follows its foot (radians).
 */
export const swayed = (far: number, clump: number, late: number): Vec3 => [far, clump, late];

/**
 * Two swells of unlike length along and one across, at a pace of each clump's own; a gust now and then goes by, from
 * one clump to the next. A ribbon that leans goes down a little: it keeps its length.
 */
export const SWAY_GLSL = `#define CROWD
uniform vec4 Cw;
void crowd(){if(abs(c.z-(${f(SWAY.layer)}))>.01)return;
float h=n.y,t=Cw.x*${f(SWAY.pace)}*(1.+.25*sin(h*5.)),a=t+h-n.z,g=.65+.35*sin(Cw.x*.31-.5*p.x-.35*p.z+.6*sin(h));
vec2 s=g*vec2(sin(a)+.35*sin(2.3*a+h*3.+.7*n.z),.7*sin(.77*a+2.1*h)+.25*sin(1.9*a+h));
P+=vec3(s.x,-.35*dot(s,s),s.y)*n.x;N=vec3(0,1,0);C.z=-2.;}
`;
