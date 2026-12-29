// The pixel mode's lines (after demo/pixel, the look the user chose, 2026-12-15), found on the
// finished picture at the scene's size from the G-buffer (gbuffer.ts): an outline on the near side
// of each depth step, the silhouettes; a crease where a surface's normal turns, convex, inside
// them. Black ink drawn at the canvas's resolution (the user, 2026-12-17): this pass writes each
// line pixel's ink width, a share of INK_WIDE, into the alpha, the picture's colour left as it is, and upscale.ts draws the ink. A foe's team line takes his
// team's colour here, one art pixel wide (foes.ts).
import { POST_VERT } from '../shader';
import { keptProgram } from '../program';
import type { Target } from '../types';
import {
  AO_BIAS,
  AO_DARK,
  AO_FADE_FAR,
  AO_FADE_NEAR,
  AO_FINE,
  AO_GAIN,
  AO_LIT,
  AO_NEAR,
  AO_PX,
  AO_RADIUS,
  AO_SAMPLES,
  CREASE_BIAS,
  CREASE_BODY,
  CREASE_FACING,
  CREASE_INK,
  CREASE_MIN,
  CREASE_RIM,
  CREASE_SPAN,
  CREASE_TIE,
  FADE_FAR,
  FADE_NEAR,
  FOES,
  INK_CLOSE,
  INK_DISTANT,
  INK_THIN,
  INK_WIDE,
  LEAF_FADE_FAR,
  LEAF_FADE_NEAR,
  OUTLINE_REL,
  OUTLINE_STEP,
  TEAM_SAT,
} from './data';
import { KIND, NOTHING, OCT } from './gbuffer';
import { FINE_TAPS, LIGHT_STEPS } from './light';
import type { Occlusion } from './light';

const TODAY = LIGHT_STEPS.today.ao;

/**
 * S: the picture, G: the G-buffer, Pc: the foes' colours. First the foes' team line: a pixel next
 * to a foe standing well in front of it takes his team's colour (tm()), outside his dark outline,
 * at any distance; beyond FOE_WIDE, a pixel two steps off or diagonal to him too (nw()), so the
 * line is two pixels wide; at any distance on a xeno's prey up close (Pw, marks.ts). A foe's own outline does not fade either.
 * Then each pixel against its four neighbours: the neighbour's distance against where the pixel's
 * own surface, carried on from the opposite neighbour, would put it (linear in the inverse
 * distance), so a floor seen at a grazing angle draws no line; across two kinds of thing, against
 * the pixel's own distance. A crease where the normal turns away along the step to the neighbour
 * (Ax: the camera's right and up, the screen's axes in the world): convex, not a box's foot on the
 * floor; on the map the normal compared is CREASE_SPAN pixels off, on the same surface, so a
 * bevelled edge that turns over a few fine pixels still draws (the user, 2026-12-17); on a body
 * the next pixel's, over CREASE_BODY, or a face's facets drew specks. REST (the sea, glows, the smoke's screen door) draws no line, stops none and carries no
 * surface on: beyond it the neighbour on the pixel's own kind is taken as on its surface, or a
 * floor seen far off drew a dark dot by every pixel of smoke (the user, 2026-12-15); the foliage
 * draws only its silhouette on the rest, nearer (LEAF_FADE_*). Before them, a lone band's pixel (demo/pixel's clean-up): one whose
 * neighbours on its surface (same kind, no depth step), three or four, all fall in other bands
 * (their index in o1's signs, bands.ts BAND_WRITE; gb()) takes the colour of those in their
 * rounded mean band. Not on the foliage. Last the alpha: 1 on an outline, CREASE_INK on a crease,
 * times the fade and the thinning with the distance (INK_CLOSE to INK_DISTANT); 0 elsewhere, the
 * team line included. The loops have constant bounds.
 */
/**
 * Which lines a mode draws (EDGES_FRAG): the depth step an outline needs (OUTLINE_*), the turn a
 * crease needs on the map and on a body (CREASE_MIN, CREASE_BODY), how many pixels off the map's
 * is read (CREASE_SPAN), and the crease's width as a share of the outline's (CREASE_INK): data.ts.
 */
export interface Lines {
  outlineStep: number;
  outlineRel: number;
  creaseMin: number;
  creaseBody: number;
  creaseSpan: number;
  creaseInk: number;
}
export const PIXEL_LINES: Lines = {
  outlineStep: OUTLINE_STEP,
  outlineRel: OUTLINE_REL,
  creaseMin: CREASE_MIN,
  creaseBody: CREASE_BODY,
  creaseSpan: CREASE_SPAN,
  creaseInk: CREASE_INK,
};

/**
 * The pixels read round one for a foe's team line (nw() in EDGES_FRAG): 12 (EACH), the first 4 at
 * any distance. Where a picture is twice as fine
 * (size.ts fineness(), Ultra) the same twice as far, and the next pixels too, 16 and 8: the line keeps its width
 * on the screen, and an arm a pixel wide is not stepped over.
 */
const NEXT = `ivec2 nw(int i){return i<4?nb(i):i<8?2*nb(i-4):ivec2(i<10?1:-1,i==8||i==10?1:-1);}`;
const NEXT_FINE = (n: number) =>
  `ivec2 nw(int i){return i<4?nb(i):i<8?${n}*nb(i-4):i<12?${2 * n}*nb(i-8):${n}*ivec2(i<14?1:-1,i==12||i==14?1:-1);}`;

const EACH = 'for(int i=0;i<12;i++)';
const EACH_FINE = 'for(int i=0;i<16;i++)';

/** The occlusion's taps: today's, a finer light's (light.ts). */
const EACH_TAP = `for(int i=0;i<${AO_SAMPLES};i++)`;
const EACH_TAP_FINE = `for(int i=0;i<${FINE_TAPS};i++)`;

const f3 = (n: number) => n.toFixed(3);

/**
 * The occlusion's taps (AO, 2026-12-18): AO_SAMPLES ways round the pixel, every other one at half
 * the radius, so the near contact and the wider corner both read.
 */
const TAPS = Array.from({ length: AO_SAMPLES }, (_, i) => {
  const a = ((i + 0.5) * 2 * Math.PI) / AO_SAMPLES;
  const r = i % 2 ? 0.5 : 1;
  return `vec2(${f3(Math.cos(a) * r)},${f3(Math.sin(a) * r)})`;
}).join(',');
/** `n` taps for an occlusion finer than two steps, on a spiral that covers the ring from 0.4 of the radius out evenly (nearer, AO_FINE leaves little): none falls in line with another, which showed as echoes of an edge. */
const spiral = (n: number) =>
  Array.from({ length: n }, (_, i) => {
    const a = i * Math.PI * (3 - Math.sqrt(5));
    const r = Math.sqrt(0.16 + (0.84 * (i + 0.5)) / n);
    return `vec2(${f3(Math.cos(a) * r)},${f3(Math.sin(a) * r)})`;
  }).join(',');

/**
 * The soft ambient occlusion (data.ts AO_*), the pixel's colour c darkened toward AO_DARK: its
 * place P from its distance along its view ray (ry(), Av: forward, right and up times the half
 * field's tangents), its taps' places likewise, each shading by how far over the pixel's surface
 * it stands (the cosine past AO_BIAS) and how near (none past AO_RADIUS: the sky, a far wall).
 * The radius in pixels from the distance and the tangent (Av[2]'s length). Not on the foliage nor
 * nearer than AO_NEAR (the own arms), whose taps are skipped too. The share in AO_STEPS steps, full
 * on the shadow band (gb() 0), AO_LIT of it on the lit ones. The loop's bound is constant.
 */
const ao = (
  n: number,
  { steps, taps, toe }: Occlusion,
) => `if(!lf&&d>${f3(AO_NEAR)}&&d<${f3(AO_FADE_FAR)}){vec2 Zs=vec2(textureSize(G,0));vec3 P=normalize(ry(gl_FragCoord.xy,Zs))*d;
float rp=clamp(${f3(AO_RADIUS)}*Zs.y/(2.*length(Av[2])*d),${f3(AO_PX[0] * n)},${f3(AO_PX[1] * n)}),oc=0.;
${taps ? EACH_TAP_FINE : EACH_TAP}{ivec2 sq=q+ivec2(round(AK[i]*rp));vec4 b=g(sq);if(b.z<${f3(AO_NEAR)}||floor(b.w)==${KIND.REST}.)continue;
vec3 v=normalize(ry(vec2(sq)+.5,Zs))*b.z-P;float l=length(v);oc+=max(dot(v,n)/max(l,1e-3)-${f3(AO_BIAS)},0.)*clamp(1.-l*${f3(1 / AO_RADIUS)},0.,1.)*smoothstep(${f3(AO_FINE[0])},${f3(AO_FINE[1])},l);}
float ao=clamp(oc*${f3(AO_GAIN / (taps ?? AO_SAMPLES))},0.,1.)*(1.-smoothstep(${f3(AO_FADE_NEAR)},${f3(AO_FADE_FAR)},d));${toe ? `ao=smoothstep(${f3(toe)},${f3(1 - toe)},ao);` : ''}${steps ? `ao=floor(ao*${steps}.+.5)/${steps}.;` : ''}
if(ao>0.)c*=mix(vec3(1),vec3(${AO_DARK.map(f3).join(',')}),ao*(gb(q)<.5?1.:${f3(AO_LIT)}));}
`;

/**
 * `n`: the picture's fineness (size.ts), 2 in Ultra on a 2x screen, where the creases' steps, the
 * foes' line and the occlusion's bounds are twice as many pixels. `even`: the occlusion without its
 * steps (SceneryShader.evenShade). `bare`: no line on the map's own things (SceneryShader.bareRock);
 * the fighters, the arms and the foliage keep theirs. `occ`: the occlusion's numbers (light.ts).
 */
export const edgesFrag = (
  L: Lines = PIXEL_LINES,
  n = 1,
  even = false,
  bare = false,
  occ: Occlusion = TODAY,
) => `#version 300 es
precision highp float;uniform sampler2D S,G;uniform vec3 Pc[${FOES}],Ax[2],Av[3];uniform float Pw[${FOES}];out vec4 o;
const vec2 AK[${occ.taps ?? AO_SAMPLES}]=vec2[${occ.taps ?? AO_SAMPLES}](${occ.taps ? spiral(occ.taps) : TAPS});
vec3 ry(vec2 p,vec2 z){vec2 u=p/z*2.-1.;return Av[0]+u.x*Av[1]+u.y*Av[2];}
${OCT}vec4 gr(ivec2 q){return texelFetch(G,clamp(q,ivec2(0),textureSize(G,0)-1),0);}
vec4 g(ivec2 q){vec4 v=gr(q);v.zw=abs(v.zw);return v.w<${NOTHING}?vec4(0,0,1e4,0):v;}
float gb(ivec2 q){vec4 v=gr(q);return (v.z<0.?1.:0.)+(v.w<0.?2.:0.);}
ivec2 nb(int i){return ivec2(i==0?1:i==1?-1:0,i==2?1:i==3?-1:0);}
${n > 1 ? NEXT_FINE(n) : NEXT}
vec3 tm(vec3 t){t/=max(max(t.r,t.g),max(t.b,.001));return clamp(mix(vec3(dot(t,vec3(.3,.59,.11))),t,${TEAM_SAT.toFixed(2)}),0.,1.);}
void main(){
ivec2 q=ivec2(gl_FragCoord.xy);vec3 c=texelFetch(S,q,0).rgb;vec4 a=g(q);
float d=a.z,k=floor(a.w),tk=-1.,td=1e4;
${n > 1 ? EACH_FINE : EACH}{vec4 b=g(q+nw(i));float kb=floor(b.w);if(kb>=${KIND.FOE}.&&kb!=k&&(i<${n > 1 ? 8 : 4}||b.z>Pw[int(kb)-${KIND.FOE}])&&d-b.z>${L.outlineStep}+${L.outlineRel}*b.z&&b.z<td){td=b.z;tk=kb;}}
if(tk>=0.){o=vec4(tm(Pc[int(tk)-${KIND.FOE}]),0);return;}
bool lf=k==${KIND.LEAF}.;float f=k>=${KIND.FOE}.?1.:1.-(lf?smoothstep(${LEAF_FADE_NEAR}.,${LEAF_FADE_FAR}.,d):smoothstep(${FADE_NEAR}.,${FADE_FAR}.,d));
if(a.w<${NOTHING}||k==${KIND.REST}.||f<=0.){o=vec4(c,0);return;}
float gap=${L.outlineStep}+${L.outlineRel}*d,edge=0.,cr=0.,fa=fract(a.w);vec3 n=od(a.xy);
if(!lf){float bq=gb(q),sm=0.,ot=0.,su=0.;for(int i=0;i<4;i++){ivec2 o=q+nb(i);vec4 b=g(o);if(floor(b.w)!=k||abs(b.z-d)>gap)continue;float bb=gb(o);sm+=float(bb==bq);ot+=1.;su+=bb;}
if(ot>2.5&&sm<.5){float t=floor(su/ot+.5),cn=0.;vec3 cs=vec3(0);for(int i=0;i<4;i++){ivec2 o=q+nb(i);vec4 b=g(o);if(floor(b.w)!=k||abs(b.z-d)>gap||gb(o)!=t)continue;cs+=texelFetch(S,clamp(o,ivec2(0),textureSize(S,0)-1),0).rgb;cn+=1.;}if(cn>0.)c=cs/cn;}}
for(int i=0;i<4;i++){ivec2 s=nb(i);vec4 b=g(q+s),r=g(q-s);float kb=floor(b.w);
if(kb==${KIND.REST}.||lf&&kb==k)continue;
float z=2./d-1./r.z,p=floor(r.w)==k&&z>0.?1./z:floor(r.w)==${KIND.REST}.?b.z:d,ex=kb==k?b.z-p:b.z-d;
edge=max(edge,ex);
vec4 b2=g(q+(k==${KIND.MAP}.?${L.creaseSpan * n}:${n})*s);float fb=fract(b2.w);vec3 m=od(b2.xy);
if(!lf&&kb==k&&abs(ex)<gap&&floor(b2.w)==k&&abs(b2.z-b.z)<gap&&dot(m-n,Ax[0]*float(s.x)+Ax[1]*float(s.y))>0.&&fa>${CREASE_FACING}&&fb>${CREASE_RIM})cr+=(1.-dot(n,m))*(abs(fa-fb)<${CREASE_TIE}?step(0.,dot(n-m,vec3(${CREASE_BIAS.join(',')}))):step(fb,fa));}
${ao(n, even ? { ...occ, steps: 0 } : occ)}float w=${bare ? `k==${KIND.MAP}.?0.:` : ''}edge>gap?1.:cr>(k==${KIND.MAP}.?${L.creaseMin}:${L.creaseBody})?${L.creaseInk}:0.;
o=vec4(c,w*f*mix(1.,${(INK_THIN / INK_WIDE).toFixed(3)},smoothstep(${INK_CLOSE}.,${INK_DISTANT}.,d)));}`;

/** The pixel mode's lines' program. */
export const EDGES_FRAG = edgesFrag();

/** The lines' program, linked on first use and again after a lost context. */
export const createEdges = (
  gl: WebGL2RenderingContext,
  epoch: () => number,
  even = false,
  bare = false,
  occ: Occlusion = TODAY,
) => {
  const kept = (frag: string) =>
    keptProgram(gl, POST_VERT, frag, ['S', 'G', 'Pc', 'Pw', 'Ax', 'Av'], epoch, u => {
      gl.uniform1i(u.G, 1);
    });
  const uses = [kept(edgesFrag(PIXEL_LINES, 1, even, bare, occ))];
  /** The program for a picture of that fineness (edgesFrag()'s n), Ultra's made on its first use. */
  const at = (n: number) => (uses[n - 1] ??= kept(edgesFrag(PIXEL_LINES, n, even, bare, occ)));
  /**
   * The picture `from` with its lines, from the G-buffer `gb`, into `to` (the same size); `teams`:
   * the foes' colours, `wides`: the metres beyond which their line is two pixels wide, `axes`: the camera's right and up, `view`: its view rays (marks.ts),
   * `n`: the picture's fineness.
   */
  const lines = (
    from: Target,
    gb: WebGLTexture,
    to: Target,
    teams: Float32Array,
    wides: Float32Array,
    axes: Float32Array,
    view: Float32Array,
    n = 1,
  ) => {
    const u = at(n)();
    gl.uniform3fv(u.Pc, teams);
    gl.uniform1fv(u.Pw, wides);
    gl.uniform3fv(u.Ax, axes);
    gl.uniform3fv(u.Av, view);
    gl.bindFramebuffer(gl.FRAMEBUFFER, to.f);
    gl.viewport(0, 0, to.w, to.h);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, gb);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, from.t);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.activeTexture(gl.TEXTURE0);
  };
  /** Its program linked now (keptProgram's warm()): as the mode comes on, not in its first frame. */
  return Object.assign(lines, { warm: (n: number) => at(n).warm() });
};
