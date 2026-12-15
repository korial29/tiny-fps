// The pixel mode's lines (after demo/pixel, the look the user chose, 2026-12-15), drawn over the
// finished picture at the scene's size from the G-buffer (gbuffer.ts): a dark outline one pixel
// wide on the near side of each depth step, the silhouettes; a light crease where a surface's
// normal turns, convex, inside them. A foe's outline takes his team's colour (foes.ts).
import { POST_VERT } from '../shader';
import { linkProgram } from '../program';
import type { Target } from '../types';
import {
  CREASE_FACING,
  CREASE_LIGHT,
  CREASE_MIN,
  FADE_FAR,
  FADE_NEAR,
  FOES,
  OUTLINE_DARK,
  OUTLINE_REL,
  OUTLINE_SAT,
  OUTLINE_STEP,
} from './data';
import { KIND, NOTHING, OCT } from './gbuffer';

/** Picks one pixel of the two on each side of a crease (n - m along it), so it is one pixel wide: no axis pair of normals is square to it. */
const BIAS = '.31,1,.57';

/**
 * S: the picture, G: the G-buffer, Pc: the foes' colours. Each pixel against its four neighbours:
 * the neighbour's distance against where the pixel's own surface, carried on from the opposite
 * neighbour, would put it (linear in the inverse distance), so a floor seen at a grazing angle
 * draws no line; across two kinds of thing, against the pixel's own distance. The loops have
 * constant bounds.
 */
export const EDGES_FRAG = `#version 300 es
precision highp float;uniform sampler2D S,G;uniform vec3 Pc[${FOES}];out vec4 o;
${OCT}vec4 g(ivec2 q){vec4 v=texelFetch(G,clamp(q,ivec2(0),textureSize(G,0)-1),0);return v.w<${NOTHING}?vec4(0,0,1e4,0):v;}
void main(){
ivec2 q=ivec2(gl_FragCoord.xy);vec3 c=texelFetch(S,q,0).rgb;vec4 a=g(q);
float d=a.z,k=floor(a.w),f=1.-smoothstep(${FADE_NEAR}.,${FADE_FAR}.,d);
if(a.w<${NOTHING}||f<=0.){o=vec4(c,1);return;}
float gap=${OUTLINE_STEP}+${OUTLINE_REL}*d,edge=0.,cr=0.;vec3 n=od(a.xy);bool fa=fract(a.w)>${CREASE_FACING};
for(int i=0;i<4;i++){ivec2 s=ivec2(i==0?1:i==1?-1:0,i==2?1:i==3?-1:0);vec4 b=g(q+s),r=g(q-s);
float z=2./d-1./r.z,p=floor(r.w)==k&&z>0.?1./z:d,ex=floor(b.w)==k?b.z-p:b.z-d;
edge=max(edge,ex);
if(floor(b.w)==k&&ex<gap&&ex>-.01*d&&fa&&fract(b.w)>${CREASE_FACING}){vec3 m=od(b.xy);cr+=(1.-dot(n,m))*step(0.,dot(n-m,vec3(${BIAS})));}}
if(edge>gap){vec3 l=vec3(dot(c,vec3(.3,.59,.11)));c=mix(c,k>=${KIND.FOE}.?Pc[int(k)-${KIND.FOE}]:clamp(mix(l,c,${OUTLINE_SAT}),0.,1.)*${OUTLINE_DARK},f);}
else if(cr>${CREASE_MIN})c=mix(c,1.-(1.-c)*${(1 - CREASE_LIGHT).toFixed(2)},f);
o=vec4(c,1);}`;

/** The lines' program, linked on first use and again after a lost context. */
export const createEdges = (gl: WebGL2RenderingContext) => {
  let prog: WebGLProgram | undefined;
  let u: Record<string, WebGLUniformLocation> = {};
  /** The picture `from` with its lines, from the G-buffer `gb`, into `to` (the same size); `teams`: the foes' colours. */
  return (from: Target, gb: WebGLTexture, to: Target, teams: Float32Array) => {
    if (!prog || !gl.isProgram(prog)) {
      [prog, u] = linkProgram(gl, POST_VERT, EDGES_FRAG, ['S', 'G', 'Pc']);
      gl.uniform1i(u.G, 1);
    }
    gl.useProgram(prog);
    gl.uniform3fv(u.Pc, teams);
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
