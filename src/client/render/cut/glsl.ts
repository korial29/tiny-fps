// The overhead view's cut-away in the scene's fragment shaders (render/cut/, 2026-12-20): only in
// the twins linked with CUT (Programs.flag, programs.ts), which the renderer draws the map with
// while a page's overhead camera asks for it (overhead.ts `cut`); the game's own camera never
// links nor draws them, so its programs and pixels are as before.
import { CUT_CORE, CUT_FLAT, CUT_LIFT, CUT_SPOTS } from './data';

/** A number as a GLSL float. */
const f = (n: number) => n.toFixed(3);
const [LIFT, RAMP] = CUT_LIFT.map(f);
const FLAT = CUT_FLAT.map(f).join(',');

/**
 * Cu: the spots, a runner's feet (xyz) and the radius cut round him (w), packed from the first; a
 * radius of 0 ends them. cz(): whether this pixel of the scenery goes. It goes when it stands over
 * a runner's head and inside the cone from him to the eye, cut at its own height: the radius round
 * him, narrowing to nothing at the eye, so the hole keeps the size on the screen that it has round
 * him. What hides him from the eye (a crown, the canopy's sheet, a chain, a floor over his) is cut;
 * what stands at his level, and what is near the eye but off his line of sight, is not. The
 * rim is dithered by a fixed noise of the pixel (as the palms' fade, instances/glsl.ts dz()) on
 * what leans (leaves, links), and cut clean on a floor or a step (CUT_FLAT), where a stipple read
 * as noise on the ground. A back face in the cut goes whole: the inside of a trunk cut open showed
 * as a dark arc where its front was dithered away (2026-12-20). The
 * loop's bound is the constant CUT_SPOTS (a uniform bound cost up to 28 ms on Metal, #612); it
 * breaks at the first empty spot.
 */
export const CUT_HEAD = `#ifdef CUT
uniform vec4 Cu[${CUT_SPOTS}];
bool cz(){if(Y>.5)return false;float k=0.;for(int i=0;i<${CUT_SPOTS};i++){vec4 c=Cu[i];if(c.w<=0.)break;float a=P.y-c.y,b=E.y-c.y;if(a>${LIFT}&&b>a){float t=a/b,r=c.w*(1.-t);k=max(k,(1.-smoothstep(${f(CUT_CORE)}*r,r,length(P.xz-mix(c.xz,E.xz,t))))*min((a-${LIFT})/${RAMP},1.));}}
if(k<=0.)return false;if(!gl_FrontFacing)return true;
k=mix(k,step(.5,k),smoothstep(${FLAT},abs(normalize(N).y)));
return fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))<k;}
#endif
`;

/** The pixel's first test, before any of its shading: cut, it is not drawn. */
export const CUT_PIXEL = `#ifdef CUT
if(cz())discard;
#endif
`;
