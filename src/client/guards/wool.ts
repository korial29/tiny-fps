// The guards' wool (WOOL in mesh.ts; the user, 2026-12-30: a fabric texture on the textile parts), worked per pixel in
// the guards' chunk. WEAVE could not do it: it weaves on the rest place, and the cape, worked out each frame, has none,
// so its threads stood still in the world as the cape went by; and at 620 threads a metre none was ever a pixel wide.
import { WOOL, WOOL_LINING, WOOL_SHADE } from '../mesh';
import { COLOR, WOVEN } from './data/look';

/** A GLSL float literal, and a vec3's. */
const f = (x: number) => (Number.isInteger(x) ? `${x}.` : `${+x.toFixed(5)}`);
const v3 = (c: readonly number[]) => `vec3(${c.map(f).join(',')})`;

/** What a metre on the cloth adds to a channel of its colour: a few hundredths of the tone where the code is not. */
export const LAID = 0.04;

/**
 * The colour `rgb` of the wool carrying a place on it: `u` across and `v` up from its foot (m) in red and green, `d` to
 * its side's border in blue. The shader reads them back, and knows the colour by the layer.
 */
export const laid = (rgb: readonly number[], u: number, v: number, d: number): number[] => [
  rgb[0] * (1 + LAID * u),
  rgb[1] * (1 + LAID * v),
  rgb[2] * (1 + LAID * d),
];

const { seam } = WOVEN;
/**
 * At FragHook `surface`, past what else would weave it (WEAVE's code takes its layers too): the tone and the height
 * are made anew. A plain weave of uneven threads, slubs along them both ways, slow clouds, dust at the foot, a rubbed
 * border and a stitched line. Each size goes before it is under two pixels, so none makes a moire. Needs c, h, f, L, C, n3, hs.
 */
export const WOOL_GLSL = `#ifdef FLESH
if(L>${f(WOOL - 0.01)}&&L<${f(WOOL_LINING + WOOL_SHADE + 0.01)}){bool wl=L>${f(WOOL_LINING - 0.02)};
vec3 wb=wl?${v3(COLOR.lining)}:${v3(COLOR.purple)},wu=(vec3(C.xy,C.w)/wb-1.)*${f(1 / LAID)};
float wm=(L-(wl?${f(WOOL_LINING)}:${f(WOOL)}))*${f(1 / WOOL_SHADE)},wp=max(max(length(dFdx(wu.xy)),length(dFdy(wu.xy))),1e-6);
vec2 wq=(wu.xy+.004*(vec2(n3(vec3(wu.xy*vec2(40.,7.),3.)),n3(vec3(wu.xy*vec2(7.,40.),9.)))-.5))*${f(WOVEN.threads)},wi=floor(wq),wf=(wq-wi-.5)*3.1416;
float wa1=1.-smoothstep(.22,.55,wp*${f(WOVEN.threads)}),wv=step(.5,mod(wi.x+wi.y,2.)),wt=mix(cos(wf.y)*(.55+.45*cos(wf.x)),cos(wf.x)*(.55+.45*cos(wf.y)),wv);
float wh=mix(hs(vec3(wi.y,floor(wq.x*.05),2.)).x,hs(vec3(wi.x,floor(wq.y*.05),7.)).x,wv)-.5;
float ws=(n3(vec3(wu.x*120.,wu.y*8.,2.))+n3(vec3(wu.x*8.,wu.y*120.,6.))-1.)*(1.-smoothstep(.25,.6,wp*120.))+.65*(n3(vec3(wu.x*45.,wu.y*4.,12.))+.6*n3(vec3(wu.x*5.,wu.y*45.,16.))-.8)*(1.-smoothstep(.25,.6,wp*45.))+.45*(n3(vec3(wu.x*19.,wu.y*1.6,41.))+.35*n3(vec3(wu.x*2.,wu.y*19.,45.))-.675)*(1.-smoothstep(.25,.6,wp*19.));
float wc=.6*n3(vec3(wu.xy*vec2(6.,4.),21.))+.4*n3(vec3(wu.xy*17.,25.))-.5,wr=n3(vec3(wu.xy*60.,31.)),we=min(wu.z,wu.y);
c=wb*wm*(1.+wa1*(${f(WOVEN.weave)}*(wt-.55)+${f(WOVEN.thread)}*wh)+${f(WOVEN.slub)}*ws+${f(WOVEN.cloud)}*wc);
c*=1.+${f(WOVEN.worn)}*(1.-smoothstep(.002,.012,we))*(.4+1.2*wr);
float wd=1.-smoothstep(0.,${f(WOVEN.high)}*(.45+wc+.5),wu.y);c=mix(c,wm*${v3([0.2, 0.165, 0.13])}*(.75+.5*wr),${f(WOVEN.dust)}*wd*(.45+.9*wr));
float wg=wu.y<wu.z?wu.x:wu.y,wx=abs(we-${f(seam.at)}),wk=max(${f(seam.half)},.5*wp),wj=abs(fract(wg*${f(1 / seam.long)})-.5);
float wn=(1.-smoothstep(wk*.6,wk*1.4,wx))*min(1.,${f(2 * seam.half)}/wp)*mix(.68,1.-smoothstep(.3,.38,wj),1.-smoothstep(.12,.3,wp*${f(1 / seam.long)}));
c*=1.-.35*(1.-smoothstep(${f(seam.half)},${f(seam.half * 3)},wx))*min(1.,${f(4 * seam.half)}/wp);
c=mix(c,wb*wm*1.9+.03,${f(seam.k)}*wn);h=wa1*.0003*wt;f=1.;}
#endif
`;
