// SMAA (after Jimenez et al., SMAA 1x at its Medium preset: no diagonal or corner detection) in
// three passes over the finished picture, every read a texelFetch:
// 1. the edges (RG8): r between a pixel and its left neighbour, g between it and the one below, by
//    a luma step over SMAA_THRESHOLD, dropped under 1 / SMAA_ADAPT of the strongest step round it;
// 2. the blend weights (RGBA8): on a pixel with an edge, its run searched each way, one pixel at a
//    time up to SMAA_SEARCH (a constant bound), stopped at a crossing edge, whose side says the
//    outline's shape; the area texture (area.ts) gives r, the pixel's share blended toward the one
//    below, g, the one below's toward it, and b and a the same toward and from the left;
// 3. the blend: each pixel mixed with its neighbours by its weights and theirs, along the way that
//    weighs more.
// SMAA's search texture only decodes two edges read at once by a bilinear fetch: reading one pixel
// at a time, this needs none.
import { POST_VERT } from '../shader';
import { keptProgram } from '../program';
import type { Smooth, Target } from '../types';
import { SMAA_ADAPT, SMAA_SEARCH, SMAA_THRESHOLD } from './data';
import { areaTexture } from './area';

const N = SMAA_SEARCH;
const HEAD = `#version 300 es
precision highp float;precision highp int;uniform sampler2D S;uniform ivec2 Z;out vec4 o;`;

/** 1. The edges of the picture S (Z its size). */
export const EDGES_FRAG = `${HEAD}
float l(ivec2 q){return dot(texelFetch(S,clamp(q,ivec2(0),Z-1),0).rgb,vec3(.2126,.7152,.0722));}
void main(){ivec2 p=ivec2(gl_FragCoord.xy);float m=l(p),a=l(p-ivec2(1,0)),b=l(p-ivec2(0,1));
vec2 d=abs(m-vec2(a,b)),e=step(${SMAA_THRESHOLD.toFixed(3)},d);
if(e.x+e.y==0.){o=vec4(0);return;}
vec2 d2=abs(m-vec2(l(p+ivec2(1,0)),l(p+ivec2(0,1)))),d3=abs(vec2(a,b)-vec2(l(p-ivec2(2,0)),l(p-ivec2(0,2))));
float mx=max(max(max(d.x,d.y),max(d2.x,d2.y)),max(d3.x,d3.y));
o=vec4(e*step(mx,${SMAA_ADAPT.toFixed(1)}*d),0,0);}`;

/**
 * 2. The weights from the edges S and the area texture A. g(q): the edges at q, none off the
 * picture; ar(): the area of a pixel l pixels from its run's start and r from its end, whose ends
 * cross the kinds e1 and e2 (0 none, 1 the pixel's side, 2 the neighbour's).
 */
export const WEIGHTS_FRAG = `${HEAD}uniform sampler2D A;
vec2 g(ivec2 q){return any(lessThan(q,ivec2(0)))||any(greaterThanEqual(q,Z))?vec2(0):texelFetch(S,q,0).rg;}
int k(bool a,bool b){return a==b?0:a?1:2;}
vec2 ar(int e1,int e2,int l,int r){return texelFetch(A,ivec2((e1*3+e2)*${N + 1}+l,r),0).rg;}
void main(){ivec2 p=ivec2(gl_FragCoord.xy),X=ivec2(1,0),Y=ivec2(0,1);vec2 e=g(p);vec4 w=vec4(0);
if(e.y>0.){int a=0,b=0;
for(int i=0;i<${N};i++){ivec2 q=p-a*X;if(g(q).x>0.||g(q-Y).x>0.||g(q-X).y==0.)break;a++;}
for(int i=0;i<${N};i++){ivec2 q=p+(b+1)*X;if(g(q).x>0.||g(q-Y).x>0.||g(q).y==0.)break;b++;}
ivec2 s=p-a*X,t=p+(b+1)*X;w.rg=ar(k(g(s).x>0.,g(s-Y).x>0.),k(g(t).x>0.,g(t-Y).x>0.),a,b);}
if(e.x>0.){int a=0,b=0;
for(int i=0;i<${N};i++){ivec2 q=p-a*Y;if(g(q).y>0.||g(q-X).y>0.||g(q-Y).x==0.)break;a++;}
for(int i=0;i<${N};i++){ivec2 q=p+(b+1)*Y;if(g(q).y>0.||g(q-X).y>0.||g(q).x==0.)break;b++;}
ivec2 s=p-a*Y,t=p+(b+1)*Y;w.ba=ar(k(g(s).y>0.,g(s-X).y>0.),k(g(t).y>0.,g(t-X).y>0.),a,b);}
o=w;}`;

/** 3. The picture S blended by the weights W. */
export const BLEND_FRAG = `${HEAD}uniform sampler2D W;
vec4 c(ivec2 q){return texelFetch(S,clamp(q,ivec2(0),Z-1),0);}
float wt(ivec2 q,int i){return any(greaterThanEqual(q,Z))?0.:texelFetch(W,q,0)[i];}
void main(){ivec2 p=ivec2(gl_FragCoord.xy),X=ivec2(1,0),Y=ivec2(0,1);vec4 m=c(p),w=texelFetch(W,p,0);
float dn=w.r,lf=w.b,up=wt(p+Y,1),rt=wt(p+X,3),v=dn+up,h=lf+rt;
if(v+h<.002){o=m;return;}
vec3 r=v>=h?(dn*mix(m.rgb,c(p-Y).rgb,dn)+up*mix(m.rgb,c(p+Y).rgb,up))/v:(lf*mix(m.rgb,c(p-X).rgb,lf)+rt*mix(m.rgb,c(p+X).rgb,rt))/h;
o=vec4(r,m.a);}`;

/** The three passes, linked on first use and again after a lost context (`epoch`), as its area texture. */
export const createSmaa = (gl: WebGL2RenderingContext, epoch: () => number): Smooth => {
  const edges = keptProgram(gl, POST_VERT, EDGES_FRAG, ['S', 'Z'], epoch);
  const weights = keptProgram(gl, POST_VERT, WEIGHTS_FRAG, ['S', 'Z', 'A'], epoch, u =>
    gl.uniform1i(u.A, 1),
  );
  const blend = keptProgram(gl, POST_VERT, BLEND_FRAG, ['S', 'Z', 'W'], epoch, u =>
    gl.uniform1i(u.W, 1),
  );
  const bytes = areaTexture(N);
  let at = NaN;
  let area: WebGLTexture | null = null;
  /** The area texture, made again after a lost context. */
  const areaOf = () => {
    if (epoch() !== at) {
      at = epoch();
      area = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, area);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RG8, 9 * (N + 1), N + 1);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 9 * (N + 1), N + 1, gl.RG, gl.UNSIGNED_BYTE, bytes);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    }
    return area;
  };
  /** One pass into `to` (the canvas when undefined) at w x h, `a` on unit 0 and `b` on unit 1. */
  const pass = (
    u: Record<string, WebGLUniformLocation>,
    to: Target | undefined,
    w: number,
    h: number,
    a: WebGLTexture,
    b?: WebGLTexture | null,
  ) => {
    gl.uniform2i(u.Z, w, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, to?.f ?? null);
    gl.viewport(0, 0, w, h);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, b ?? null);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, a);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  return {
    scratch: (w, h, target) => [target(w, h, gl.RG8), target(w, h, gl.RGBA8)],
    draw: (from, to, [ed, wt]) => {
      const { w, h } = from;
      const tex = areaOf();
      pass(edges(), ed, w, h, from.t);
      pass(weights(), wt, w, h, ed.t, tex);
      pass(blend(), to, w, h, from.t, wt.t);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, null);
    },
  };
};
