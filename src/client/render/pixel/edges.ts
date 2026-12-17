// The pixel mode's lines (after demo/pixel, the look the user chose, 2026-12-15), found on the
// finished picture at the scene's size from the G-buffer (gbuffer.ts): an outline on the near side
// of each depth step, the silhouettes; a crease where a surface's normal turns, convex, inside
// them. Black ink drawn at the canvas's resolution (the user, 2026-12-17, after a comic
// reference): this pass writes each line pixel's ink width, a share of INK_WIDE, into the alpha,
// the picture's colour left as it is, and upscale.ts draws the ink. A foe's team line takes his
// team's colour here, one art pixel wide (foes.ts).
import { POST_VERT } from '../shader';
import { linkProgram } from '../program';
import type { Target } from '../types';
import {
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
  FOE_WIDE,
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

/**
 * A line where the colour jumps on the map (Lines.colour; the comic look, the user, 2026-12-17:
 * the reference's detail lines): against each of the four neighbours on the same surface (same
 * kind, no depth step) and in the same band of the light (gb(): a band's own step draws no line),
 * where a channel differs by more than `step` (over the 128 px textures' grain), on the darker
 * side only, so the line is one pixel wide; or a thin dark line in the colour (a grout, a seam):
 * darker than both its neighbours across it, on the surface, by `ridge` in luminance, so it draws
 * unbroken where its contrast dips under `step`; a seam two pixels wide (the texture's grout
 * filtered across two) counts too, on its darker pixel alone (no darker than its two next
 * neighbours, darker by `ridge` than the two beyond): it drew in dashes. Its width `ink` of the
 * outline's, faded out from `near` to `far` metres, sooner than the creases (the far floor's
 * grain drew black specks), then as they are.
 * Not on the foliage, the bodies (the faces stay clean), the sea or the sky: the map alone.
 */
const colourLines = ({ step, ridge, ink, near, far }: ColourLines) =>
  `if(w==0.&&k==${KIND.MAP}.){float bq=gb(q),lc=dot(c,vec3(.3,.59,.11)),wc=0.;vec2 rg=vec2(1e4),r2=vec2(1e4);for(int i=0;i<4;i++){ivec2 o=q+nb(i);vec4 b=g(o);if(floor(b.w)!=k||abs(b.z-d)>gap||gb(o)!=bq){rg[i/2]=r2[i/2]=-1.;continue;}
vec3 e=texelFetch(S,clamp(o,ivec2(0),textureSize(S,0)-1),0).rgb,df=abs(e-c);float le=dot(e,vec3(.3,.59,.11));rg[i/2]=min(rg[i/2],le-lc);if(max(df.r,max(df.g,df.b))>${step.toFixed(3)}&&lc<le)wc=1.;
ivec2 o2=q+2*nb(i);vec4 b2=g(o2);if(floor(b2.w)!=k||abs(b2.z-d)>2.*gap||gb(o2)!=bq){r2[i/2]=-1.;continue;}r2[i/2]=min(r2[i/2],dot(texelFetch(S,clamp(o2,ivec2(0),textureSize(S,0)-1),0).rgb,vec3(.3,.59,.11))-lc);}
if(max(rg.x,rg.y)>${ridge.toFixed(3)}||rg.x>=0.&&r2.x>${ridge.toFixed(3)}||rg.y>=0.&&r2.y>${ridge.toFixed(3)})wc=1.;
w=wc*${ink.toFixed(3)}*(1.-smoothstep(${near.toFixed(1)},${far.toFixed(1)},d));}
`;

/**
 * S: the picture, G: the G-buffer, Pc: the foes' colours. First the foes' team line: a pixel next
 * to a foe standing well in front of it takes his team's colour (tm()), outside his dark outline,
 * at any distance; beyond FOE_WIDE, a pixel two steps off or diagonal to him too (nw()), so the
 * line is two pixels wide. A foe's own outline does not fade either.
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
 * is read (CREASE_SPAN), and the crease's width as a share of the outline's (CREASE_INK). The pixel
 * mode's from data.ts; the comic look's denser (comic.ts COMIC_LINES).
 */
/** The colour lines' numbers (colourLines()): data.ts COLOUR_*. */
export interface ColourLines {
  step: number;
  ridge: number;
  ink: number;
  near: number;
  far: number;
}

export interface Lines {
  outlineStep: number;
  outlineRel: number;
  creaseMin: number;
  creaseBody: number;
  creaseSpan: number;
  creaseInk: number;
  /**
   * Lines where the colour jumps on one surface (the comic look's tile seams, panels and stripes):
   * none in the pixel mode.
   */
  colour?: ColourLines;
}
export const PIXEL_LINES: Lines = {
  outlineStep: OUTLINE_STEP,
  outlineRel: OUTLINE_REL,
  creaseMin: CREASE_MIN,
  creaseBody: CREASE_BODY,
  creaseSpan: CREASE_SPAN,
  creaseInk: CREASE_INK,
};

export const edgesFrag = (L: Lines = PIXEL_LINES) => `#version 300 es
precision highp float;uniform sampler2D S,G;uniform vec3 Pc[${FOES}],Ax[2];out vec4 o;
${OCT}vec4 gr(ivec2 q){return texelFetch(G,clamp(q,ivec2(0),textureSize(G,0)-1),0);}
vec4 g(ivec2 q){vec4 v=gr(q);v.zw=abs(v.zw);return v.w<${NOTHING}?vec4(0,0,1e4,0):v;}
float gb(ivec2 q){vec4 v=gr(q);return (v.z<0.?1.:0.)+(v.w<0.?2.:0.);}
ivec2 nb(int i){return ivec2(i==0?1:i==1?-1:0,i==2?1:i==3?-1:0);}
ivec2 nw(int i){return i<4?nb(i):i<8?2*nb(i-4):ivec2(i<10?1:-1,i==8||i==10?1:-1);}
vec3 tm(vec3 t){t/=max(max(t.r,t.g),max(t.b,.001));return clamp(mix(vec3(dot(t,vec3(.3,.59,.11))),t,${TEAM_SAT.toFixed(2)}),0.,1.);}
void main(){
ivec2 q=ivec2(gl_FragCoord.xy);vec3 c=texelFetch(S,q,0).rgb;vec4 a=g(q);
float d=a.z,k=floor(a.w),tk=-1.,td=1e4;
for(int i=0;i<12;i++){vec4 b=g(q+nw(i));float kb=floor(b.w);if(kb>=${KIND.FOE}.&&kb!=k&&(i<4||b.z>${FOE_WIDE}.)&&d-b.z>${L.outlineStep}+${L.outlineRel}*b.z&&b.z<td){td=b.z;tk=kb;}}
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
vec4 b2=g(q+(k==${KIND.MAP}.?${L.creaseSpan}:1)*s);float fb=fract(b2.w);vec3 m=od(b2.xy);
if(!lf&&kb==k&&abs(ex)<gap&&floor(b2.w)==k&&abs(b2.z-b.z)<gap&&dot(m-n,Ax[0]*float(s.x)+Ax[1]*float(s.y))>0.&&fa>${CREASE_FACING}&&fb>${CREASE_RIM})cr+=(1.-dot(n,m))*(abs(fa-fb)<${CREASE_TIE}?step(0.,dot(n-m,vec3(${CREASE_BIAS.join(',')}))):step(fb,fa));}
float w=edge>gap?1.:cr>(k==${KIND.MAP}.?${L.creaseMin}:${L.creaseBody})?${L.creaseInk}:0.;
${L.colour ? colourLines(L.colour) : ''}o=vec4(c,w*f*mix(1.,${(INK_THIN / INK_WIDE).toFixed(3)},smoothstep(${INK_CLOSE}.,${INK_DISTANT}.,d)));}`;

/** The pixel mode's lines' program. */
export const EDGES_FRAG = edgesFrag();

/** The lines' program, linked on first use and again after a lost context. */
export const createEdges = (gl: WebGL2RenderingContext, frag = EDGES_FRAG) => {
  let prog: WebGLProgram | undefined;
  let u: Record<string, WebGLUniformLocation> = {};
  /** The picture `from` with its lines, from the G-buffer `gb`, into `to` (the same size); `teams`: the foes' colours, `axes`: the camera's right and up. */
  return (from: Target, gb: WebGLTexture, to: Target, teams: Float32Array, axes: Float32Array) => {
    if (!prog || !gl.isProgram(prog)) {
      [prog, u] = linkProgram(gl, POST_VERT, frag, ['S', 'G', 'Pc', 'Ax']);
      gl.uniform1i(u.G, 1);
    }
    gl.useProgram(prog);
    gl.uniform3fv(u.Pc, teams);
    gl.uniform3fv(u.Ax, axes);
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
};
