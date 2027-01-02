// The base's vague shape on the globe (glsl.ts mg()), drawn where the base stands: its domes, its
// landing pads, its rille and the rift from dome to dome, the crater's wall. Their places are the
// map's (shared/moon.ts LAYOUT), written into the shader by the define MARKED.
import { LAYOUT } from '../../shared/moon';
import { CRACKS } from '../../shared/moon/cracks';
import { HALL } from '../../shared/moon/dome';
import type { ShaderDef } from '../render/scenery/types';
import { MARK } from './data';

const f = (v: number) => v.toFixed(2);

/** Discs (x, z, radius, tone) and lines (x, z, half x, half z: rectangles with soft sides). */
export const shapes = (hole: readonly number[]) => {
  const reach = CRACKS[0].at(-1)![1];
  const [x0, z0, x1, z1] = hole;
  return {
    discs: [
      ...LAYOUT.domes.map(([x, z]) => [x, z, HALL[0][0], MARK.dome]),
      ...LAYOUT.pads.map(([x, z, r]) => [x, z, r, MARK.pad]),
    ],
    lines: [
      [(x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2],
      [LAYOUT.domes[0][0], 140, 3, reach],
    ],
  };
};

/** How many of each, the shader's loops' bounds: numbers, for npm run lint:glsl-loops (mark.test.ts counts the shapes). */
const DISCS = 6;
const RULES = 2;

/**
 * The defines of a moon: MARK(), its base's tone on the globe, 1 on one whose ships do not climb over the
 * edge of space; else bm(), with MARKED and its shapes. The generated
 * moons keep the hand-made map's bases; an open one has neither base nor edge of space.
 */
export const marked = (def: ShaderDef): string => {
  if (def.seam === undefined || def.scenery !== 'moon' || !def.relief || def.open) {
    return '#define MARK(q,w) 1.\n';
  }
  const { discs, lines } = shapes(def.relief.hole);
  const list = (name: string, l: number[][]) =>
    `#define ${name}S vec4[${l.length}](${l.map(v => `vec4(${v.map(f).join(',')})`).join(',')})\n`;
  return `#define MARKED\n#define MARK(q,w) bm(q,w)\n${list('DISC', discs)}${list('LINE', lines)}`;
};

/**
 * bm(): the mark's share of the globe's tone at `q` (x, z of the world), a pixel `w` metres wide; 1 away
 * from it. Gaussians, no edge: a shape narrower than a few pixels is drawn that wide and as much fainter
 * as the square root of what it lost, a dome down to MARK.speck, so it neither shimmers nor goes. A line
 * thins out toward its ends. The wall, a ring round the
 * crater's bound (Cb), is light where it looks at the sun and dark where it turns away.
 */
export const MARK_GLSL = `#ifdef MARKED
float bm(vec2 q,float w){vec2 u=(q-Cb.xy)*Cb.zw;float k=length(u),b=max(${f(MARK.soft)},${f(MARK.least)}*w),t=0.;
if(k>1.6+6.*b*Cb.z)return 1.;
const vec4 D[${DISCS}]=DISCS;const vec4 N1[${RULES}]=LINES;
for(int i=0;i<${DISCS};i++){vec4 d=D[i];float e=max(d.z,b);vec2 v=(q-d.xy)/e;float a=d.w*max(sqrt(d.z/e),${f(MARK.speck)}*step(0.,d.w))*exp(-dot(v,v)*dot(v,v));t=abs(a)>abs(t)?a:t;}
for(int i=0;i<${RULES};i++){vec4 d=N1[i];vec2 v=max(abs(q-d.xy)-.4*d.zw,0.)/(b+.4*d.zw);t+=(${f(MARK.line)})*min(1.,min(d.z,d.w)/b*1.5)*exp(-dot(v,v))*(1.-min(abs(t)*2.,1.));}
float g=.16+b*Cb.z,r=(k-.9)/g;
return 1.+t-${f(MARK.wall)}*dot(u/max(k,1e-3),normalize(O.xz))*(.16/g)*exp(-r*r);}
#endif
`;
