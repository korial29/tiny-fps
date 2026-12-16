// The pixel mode's picture blown up onto the canvas by a pass (the user, 2026-12-16: smooth the
// stairs on the edges of things, the comparison of UPSCALE's ways): the art pixels drawn as
// squares (0, the blit's nearest), their borders smoothed over one canvas pixel (1, a sharp
// bilinear), their corners cut along the diagonal where two neighbours agree (2, Scale2x made
// continuous, xBR's first level), or both (3).
import { POST_VERT } from '../shader';
import { linkProgram } from '../program';
import type { Target } from '../types';

/**
 * U: where the pixel stands on the picture (0 to 1), Z: the picture's size in art pixels, K:
 * canvas pixels to an art pixel, M: the way. A corner (2, 3): the quarter of the art pixel the
 * canvas pixel is in, H the neighbour across its side, V across its top or bottom; where H and V
 * match, the pixel does not, and neither continues a straight run (H against the pixel's other
 * vertical neighbour, V against its other side one), the triangle past the diagonal takes their
 * colour, smoothed over a canvas pixel.
 */
export const UPSCALE_FRAG = `#version 300 es
precision highp float;uniform sampler2D S;uniform vec2 Z;uniform float K;uniform int M;in vec2 U;out vec4 o;
vec3 tx(vec2 q){return texelFetch(S,ivec2(clamp(q,vec2(0),Z-1.)),0).rgb;}
bool nr(vec3 a,vec3 b){return dot(abs(a-b),vec3(1))<.12;}
void main(){vec2 p=U*Z,c=floor(p),f=p-c-.5;vec3 r;
if(M==1||M==3){vec2 q=p-.5,i=floor(q),g=clamp((q-i-.5)*K+.5,0.,1.);r=texture(S,(i+g+.5)/Z).rgb;}else r=tx(c);
if(M>=2){vec2 s=vec2(f.x<0.?-1.:1.,f.y<0.?-1.:1.);vec3 C=tx(c),H=tx(c+vec2(s.x,0)),V=tx(c+vec2(0,s.y)),Hb=tx(c-vec2(s.x,0)),Vb=tx(c-vec2(0,s.y));
if(nr(H,V)&&!nr(C,H)&&!nr(H,Vb)&&!nr(V,Hb)){float a=clamp((abs(f.x)+abs(f.y)-.5)*.7071*K+.5,0.,1.);r=mix(r,(H+V)*.5,a);}}
o=vec4(r,1);}`;

/** The pass, linked on first use and again after a lost context. */
export const createUpscale = (gl: WebGL2RenderingContext) => {
  let prog: WebGLProgram | undefined;
  let u: Record<string, WebGLUniformLocation> = {};
  /** `from` onto the canvas over [x0, y0, x1, y1] (canvas pixels, past its edges by the margins) the way `mode`. */
  return (from: Target, [x0, y0, x1, y1]: number[], mode: number) => {
    if (!prog || !gl.isProgram(prog)) {
      [prog, u] = linkProgram(gl, POST_VERT, UPSCALE_FRAG, ['S', 'Z', 'K', 'M']);
    }
    gl.useProgram(prog);
    gl.uniform2f(u.Z, from.w, from.h);
    gl.uniform1f(u.K, (x1 - x0) / from.w);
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
};
