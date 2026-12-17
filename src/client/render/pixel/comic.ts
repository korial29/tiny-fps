// The comic look (the user, 2026-12-17: a third render beside Classic and Pixel): the pixel mode's
// pipeline at its grain (the scene at the art size, its G-buffer, its lines' pass, edges.ts), its
// cel shading fewer and wider (bands.ts with COMIC_CEL, the COMIC twins), then this pass, in place
// of upscale.ts's, onto the canvas: the picture scaled up smooth, its colours bolder, halftone dots
// in the shade, hatching in deep shade, and the ink, upscale.ts's (ink()), thicker and blacker.
//
// Where each effect is computed:
// - The bands in the scene's twins (bands.ts), as the pixel mode's: they need the sun's light and
//   its shadow, which only the scene's shaders have. The band each pixel fell in is in the
//   G-buffer already (bands.ts BAND_WRITE, the signs of its distance and kind).
// - The colours, the dots and the hatches here, at the canvas's resolution: a dot or a hatch a few
//   device pixels wide drawn in the scene at the art size would be one or two art pixels, blurred
//   by the smooth scale-up and crawling with them; here each is an exact shape, its edge smoothed
//   over one canvas pixel, so it stays crisp. How much shade a canvas pixel has comes from the
//   bands of its four nearest art pixels, blended by its place between them, so a dot's size eases
//   from band to band rather than stepping by art pixels, and a thin shape (a railing, one art
//   pixel wide) shades as its band, not on and off.
// - The dots' and hatches' grid is the screen's, carried by the turn of the view (turn.ts pan), so
//   it turns with the world and stays still while the view does ("shower door" on turns); moving
//   the eye slides it, slowly. The ink is drawn last, over them.
import { POST_VERT } from '../shader';
import { linkProgram } from '../program';
import type { Target } from '../types';
import { KIND, OCT } from './gbuffer';
import { edgesFrag } from './edges';
import type { Lines } from './edges';
import { ink } from './upscale';
import type { Cel } from './bands';
import {
  COLOUR_FAR,
  COLOUR_INK,
  COLOUR_NEAR,
  COLOUR_RIDGE,
  COLOUR_STEP,
  COMIC_BANDS,
  COMIC_CREASE_BODY,
  COMIC_CREASE_INK,
  COMIC_CREASE_MIN,
  COMIC_OUTLINE_REL,
  COMIC_OUTLINE_STEP,
  COMIC_INK,
  COMIC_INK_CURVE,
  COMIC_INK_SIGMA,
  COMIC_INK_DARK,
  COMIC_INK_SAT,
  COMIC_LIFT,
  COMIC_SAT,
  COMIC_SHADOW,
  CREASE_SPAN,
  DOT_DARK,
  DOT_FAR,
  DOT_MAX,
  DOT_NEAR,
  DOT_PERIOD,
  DOT_WALL,
  HATCH_DARK,
  HATCH_PERIOD,
  HATCH_VALUE,
  HATCH_WIDE,
} from './data';

/** The comic look's cel shading (bands.ts): fewer, wider bands. */
export const COMIC_CEL: Cel = { bands: COMIC_BANDS, lift: COMIC_LIFT, shadow: COMIC_SHADOW };

/** The comic look's lines (edges.ts): denser inner lines, the map's crease read as the pixel mode's. */
export const COMIC_LINES: Lines = {
  outlineStep: COMIC_OUTLINE_STEP,
  outlineRel: COMIC_OUTLINE_REL,
  creaseMin: COMIC_CREASE_MIN,
  creaseBody: COMIC_CREASE_BODY,
  creaseSpan: CREASE_SPAN,
  creaseInk: COMIC_CREASE_INK,
  colour: {
    step: COLOUR_STEP,
    ridge: COLOUR_RIDGE,
    ink: COLOUR_INK,
    near: COLOUR_NEAR,
    far: COLOUR_FAR,
  },
};
/** Its lines' program's source. */
export const COMIC_EDGES = edgesFrag(COMIC_LINES);

const f = (x: number) => x.toFixed(4);

/**
 * U: where the pixel stands on the picture (0 to 1), S: the picture (filtered linear), G: its
 * G-buffer, Z: its size in art pixels, K: canvas pixels to an art pixel, W: the widest ink line in
 * canvas pixels (0 for none), R: canvas pixels to a CSS pixel, Dd and Dh: the dots' and the
 * hatches' grid carried by the view's turn (canvas pixels, each within its pattern's period).
 * sh(): an art pixel's light, 0 in the shadow band to 1 in the top one; 1 where nothing was drawn
 * (the sky), on the REST (the sea, the glows: no band of the sun's light, gbuffer.ts KIND) and on
 * the bodies (no dots on faces and skin, the user, 2026-12-17), and easing to 1 with the distance (DOT_NEAR to DOT_FAR). The dots: on a grid turned 45
 * degrees, in the shadow band alone (dk: 1 there, 0 from the middle band up), a dot's radius growing with the shade's root, so the inked share of a cell grows with
 * the shade; the hatches: lines the other way, where the shade is and the colour's value (its brightest
 * channel, so a saturated red is not taken for a dark one) falls under HATCH_VALUE.
 */
export const COMIC_FRAG = `#version 300 es
precision highp float;uniform sampler2D S,G;uniform vec2 Z,Dd,Dh;uniform float K,W,R;in vec2 U;out vec4 o;
${OCT}vec2 sh(vec2 q){vec4 g=texelFetch(G,ivec2(clamp(q,vec2(0),Z-1.)),0);float k=floor(abs(g.w));if(k<${KIND.MAP}.||k>=${KIND.BODY}.)return vec2(1);
float b=(g.z<0.?1.:0.)+(g.w<0.?2.:0.);return vec2(mix(min(b/${COMIC_BANDS - 1}.,1.),1.,smoothstep(${DOT_NEAR}.,${DOT_FAR}.,abs(g.z))),abs(od(g.xy).y));}
void main(){vec2 p=U*Z,q=p-.5,i=floor(q),t=q-i;vec3 r=texture(S,U).rgb;
float lu=dot(r,vec3(.3,.59,.11));r=clamp(mix(vec3(lu),r,${f(COMIC_SAT)}),0.,1.);float hv=max(r.r,max(r.g,r.b));
vec2 sv=mix(mix(sh(i),sh(i+vec2(1,0)),t.x),mix(sh(i+vec2(0,1)),sh(i+1.),t.x),t.y);float s=sv.x,dk=clamp(1.-2.*s,0.,1.),wl=mix(${f(DOT_WALL)},1.,smoothstep(.5,.8,sv.y));
if(dk>.01){float P=${DOT_PERIOD}.*R;vec2 x=gl_FragCoord.xy+Dd,u=vec2(x.x+x.y,x.x-x.y)*.70710678/P,c=(fract(u)-.5)*P;
float rd=${f(DOT_MAX)}*P*sqrt(dk*wl),cv=clamp(rd-length(c)+.5,0.,1.);r*=mix(1.,${f(DOT_DARK)},cv*wl);
float hl=clamp((${f(HATCH_VALUE)}-hv)/${f(HATCH_VALUE)}*2.,0.,1.)*dk;
if(hl>0.){float H=${HATCH_PERIOD}.*R;vec2 y=gl_FragCoord.xy+Dh;float e=abs(fract((y.x-y.y)/H)-.5)*H,hw=${f(HATCH_WIDE)}*R*hl*.5;
r*=mix(1.,${f(HATCH_DARK)},clamp(hw-e+.5,0.,1.));}}
${ink(COMIC_INK_DARK, COMIC_INK_SAT, `a=pow(a,${f(COMIC_INK_CURVE)});`, COMIC_INK_SIGMA)}
o=vec4(r,1);}`;

/** The dots' period along the screen's x and y, in CSS pixels: the 45-degree grid repeats over P sqrt(2). */
const DOT_REPEAT = DOT_PERIOD * Math.SQRT2;

/** The pass, linked on first use and again after a lost context. */
export const createComic = (gl: WebGL2RenderingContext) => {
  let prog: WebGLProgram | undefined;
  let u: Record<string, WebGLUniformLocation> = {};
  /**
   * `from` and its G-buffer `gb` onto the canvas over [x0, y0, x1, y1] (canvas pixels), inked from
   * its alpha when `ink`; `pan`: the view's turn in art pixels (turn.ts).
   */
  return (
    from: Target,
    gb: WebGLTexture,
    [x0, y0, x1, y1]: number[],
    inked: boolean,
    pan: readonly number[],
  ) => {
    if (!prog || !gl.isProgram(prog)) {
      [prog, u] = linkProgram(gl, POST_VERT, COMIC_FRAG, [
        'S',
        'G',
        'Z',
        'K',
        'W',
        'R',
        'Dd',
        'Dh',
      ]);
      gl.uniform1i(u.G, 1);
    }
    gl.useProgram(prog);
    const k = (x1 - x0) / from.w;
    const r = devicePixelRatio;
    // The turn in canvas pixels, each pattern's within its period (a float keeps the fraction).
    const wrap = (v: number, n: number) => v - Math.floor(v / n) * n;
    gl.uniform2f(u.Z, from.w, from.h);
    gl.uniform1f(u.K, k);
    gl.uniform1f(u.W, inked ? COMIC_INK * r : 0);
    gl.uniform1f(u.R, r);
    gl.uniform2f(u.Dd, wrap(pan[0] * k, DOT_REPEAT * r), wrap(pan[1] * k, DOT_REPEAT * r));
    gl.uniform2f(u.Dh, wrap(pan[0] * k, HATCH_PERIOD * r), wrap(pan[1] * k, HATCH_PERIOD * r));
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(x0, y0, x1 - x0, y1 - y0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, gb);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, from.t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, null);
  };
};
