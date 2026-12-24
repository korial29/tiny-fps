// The pixel mode's picture blown up onto the canvas by a pass (the user, 2026-12-16: smooth the
// stairs on the edges of things, the comparison of UPSCALE's ways): the art pixels drawn as
// squares (0, the blit's nearest), their borders smoothed over one canvas pixel (1, a sharp
// bilinear), their corners cut along the diagonal where two neighbours agree (2, Scale2x made
// continuous, xBR's first level), or both (3). Then the lines' ink at the canvas's resolution (the
// user, 2026-12-17: smooth black lines), from the widths the edges pass
// (edges.ts) left in the picture's alpha.
import { POST_VERT } from '../shader';
import { keptProgram } from '../program';
import type { Target } from '../types';
import { INK_SIGMA, INK_WIDE, OUTLINE_DARK, OUTLINE_SAT, OUTLINE_TINT, PIXEL_SAT } from './data';

/**
 * The lines' ink over the colour r at p (the art pixel's place, U * Z): see UPSCALE_FRAG. Its
 * colour: r's luminance and `sat` of its saturation, times `dark` (a number, or GLSL for a vec3:
 * the pixel mode's brown tint). Needs S, Z, K and W.
 */
export const ink = (
  dark: number | string,
  sat: number,
  sigma = INK_SIGMA,
) => `if(W>0.){vec2 b=floor(p);float F=0.;
for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){vec2 q=b+vec2(i,j);float a=texelFetch(S,ivec2(clamp(q,vec2(0),Z-1.)),0).a;if(a<.004)continue;
float wc=a*W,y=max(wc,1.)*.5/K;vec2 e=p-q-.5;F+=min(wc,1.)*exp((y*y-dot(e,e))*${(1 / (sigma * sigma)).toFixed(4)});}
float l=log(max(F*${(1 / (sigma * Math.sqrt(Math.PI))).toFixed(4)},1e-6)),v=clamp(l/max(fwidth(l),1e-4)+.5,0.,1.);
r=mix(r,clamp(mix(vec3(dot(r,vec3(.3,.59,.11))),r,${sat}),0.,1.)*${dark},v);}`;

/**
 * U: where the pixel stands on the picture (0 to 1), Z: the picture's size in art pixels, K:
 * canvas pixels to an art pixel, M: the way. A corner (2, 3): the quarter of the art pixel the
 * canvas pixel is in, H the neighbour across its side, V across its top or bottom; where H and V
 * match, the pixel does not, and neither continues a straight run (H against the pixel's other
 * vertical neighbour, V against its other side one), the triangle past the diagonal takes their
 * colour, smoothed over a canvas pixel.
 * The ink (W: the widest line in canvas pixels, 0 for none): round each of the 5 x 5 art pixels
 * about this one that the edges pass marked (alpha a, its width wc = a W canvas pixels), a
 * Gaussian of INK_SIGMA art pixels, scaled so that a straight row of them sums to 1 at half the
 * line's width from it: exp((y^2 - e^2) / s^2) / (s sqrt(pi)), y that half width, e the way to the
 * pixel's centre. Under a canvas pixel the line keeps that width and lightens by wc instead. The
 * ink where the sum passes 1, its border smoothed over one canvas pixel by the sum's log against
 * its screen derivative: the field is smooth, so a diagonal or curved line has no stairs and
 * moves with the art pixels as the look turns, without crawling.
 * Before the ink, the colour's saturation times PIXEL_SAT (the muted palette, 2026-12-18).
 */
export const UPSCALE_FRAG = `#version 300 es
precision highp float;uniform sampler2D S;uniform vec2 Z;uniform float K;uniform int M;uniform float W;in vec2 U;out vec4 o;
vec3 tx(vec2 q){return texelFetch(S,ivec2(clamp(q,vec2(0),Z-1.)),0).rgb;}
bool nr(vec3 a,vec3 b){return dot(abs(a-b),vec3(1))<.12;}
void main(){vec2 p=U*Z,c=floor(p),f=p-c-.5;vec3 r;
if(M==1||M==3){vec2 q=p-.5,i=floor(q),g=clamp((q-i-.5)*K+.5,0.,1.);r=texture(S,(i+g+.5)/Z).rgb;}else r=tx(c);
if(M>=2){vec2 s=vec2(f.x<0.?-1.:1.,f.y<0.?-1.:1.);vec3 C=tx(c),H=tx(c+vec2(s.x,0)),V=tx(c+vec2(0,s.y)),Hb=tx(c-vec2(s.x,0)),Vb=tx(c-vec2(0,s.y));
if(nr(H,V)&&!nr(C,H)&&!nr(H,Vb)&&!nr(V,Hb)){float a=clamp((abs(f.x)+abs(f.y)-.5)*.7071*K+.5,0.,1.);r=mix(r,(H+V)*.5,a);}}
r=mix(vec3(dot(r,vec3(.3,.59,.11))),r,${PIXEL_SAT.toFixed(2)});
${ink(`vec3(${OUTLINE_TINT.map(x => (x * OUTLINE_DARK).toFixed(3))})`, OUTLINE_SAT)}
o=vec4(r,1);}`;

/** The pass, linked on first use and again after a lost context. */
export const createUpscale = (gl: WebGL2RenderingContext, epoch: () => number) => {
  const use = keptProgram(gl, POST_VERT, UPSCALE_FRAG, ['S', 'Z', 'K', 'M', 'W'], epoch);
  /**
   * `from` onto the canvas over [x0, y0, x1, y1] (canvas pixels, past its edges by the margins) the
   * way `mode`, inked from its alpha when `ink` (the edges pass drew it), INK_WIDE CSS pixels wide
   * at the most.
   */
  const pass = (from: Target, [x0, y0, x1, y1]: number[], mode: number, ink: boolean) => {
    const u = use();
    gl.uniform2f(u.Z, from.w, from.h);
    gl.uniform1f(u.K, (x1 - x0) / from.w);
    gl.uniform1f(u.W, ink ? INK_WIDE * devicePixelRatio : 0);
    gl.uniform1i(u.M, mode);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(x0, y0, x1 - x0, y1 - y0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, from.t);
    const linear = mode === 1 || mode === 3;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, linear ? gl.LINEAR : gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, linear ? gl.LINEAR : gl.NEAREST);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.bindTexture(gl.TEXTURE_2D, null);
  };
  /** Its program linked now (keptProgram's warm()): as the mode comes on, not in its first frame. */
  return Object.assign(pass, { warm: use.warm });
};
