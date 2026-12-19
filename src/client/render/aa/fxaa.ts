// FXAA (after Lottes' FXAA 3.11, quality preset 12): one pass over the finished picture. Where the
// luma's range round a pixel passes FXAA_MIN and FXAA_REL, the edge's way (along x or y) and side
// are found, its ends searched along it (FXAA_STEPS, a constant bound), and the pixel read back
// bilinear, moved across the edge by how near it stands to the nearer end; a lone pixel is blurred
// by FXAA_SUBPIX of its contrast besides.
import { POST_VERT } from '../shader';
import { keptProgram } from '../program';
import type { Smooth } from '../types';
import { FXAA_MIN, FXAA_REL, FXAA_STEPS, FXAA_SUBPIX } from './data';

const f = (x: number) => x.toFixed(4);
const N = FXAA_STEPS.length;

/** S: the picture (bilinear), R: a pixel's size on it (1 / its size). */
export const FXAA_FRAG = `#version 300 es
precision highp float;uniform sampler2D S;uniform vec2 R;in vec2 U;out vec4 o;
const float Q[${N}]=float[${N}](${FXAA_STEPS.map(x => x.toFixed(1)).join(',')});
float lm(vec2 p){return dot(texture(S,p).rgb,vec3(.299,.587,.114));}
void main(){vec4 c=texture(S,U);float m=dot(c.rgb,vec3(.299,.587,.114));
float n=lm(U+vec2(0,R.y)),s=lm(U-vec2(0,R.y)),e=lm(U+vec2(R.x,0)),w=lm(U-vec2(R.x,0));
float hi=max(m,max(max(n,s),max(e,w))),rg=hi-min(m,min(min(n,s),min(e,w)));
if(rg<max(${f(FXAA_MIN)},hi*${f(FXAA_REL)})){o=c;return;}
float ne=lm(U+R),sw=lm(U-R),nw=lm(U+vec2(-R.x,R.y)),se=lm(U+vec2(R.x,-R.y));
float ns=n+s,ew=e+w;
float sb=clamp(abs((2.*(ns+ew)+ne+nw+se+sw)/12.-m)/rg,0.,1.);sb=smoothstep(0.,1.,sb);sb*=sb*${f(FXAA_SUBPIX)};
float eh=abs(-2.*w+nw+sw)+2.*abs(-2.*m+ns)+abs(-2.*e+ne+se),ev=abs(-2.*s+sw+se)+2.*abs(-2.*m+ew)+abs(-2.*n+nw+ne);
bool hz=eh>=ev;float a=hz?s:w,b=hz?n:e,ga=a-m,gb=b-m,gs=.25*max(abs(ga),abs(gb)),sl=hz?R.y:R.x,la;
if(abs(ga)>=abs(gb)){sl=-sl;la=.5*(a+m);}else la=.5*(b+m);
vec2 p=U+(hz?vec2(0,sl*.5):vec2(sl*.5,0)),d=hz?vec2(R.x,0):vec2(0,R.y),p1=p,p2=p;float e1=0.,e2=0.;bool d1=false,d2=false;
for(int i=0;i<${N};i++){if(!d1){p1-=d*Q[i];e1=lm(p1)-la;d1=abs(e1)>=gs;}if(!d2){p2+=d*Q[i];e2=lm(p2)-la;d2=abs(e2)>=gs;}if(d1&&d2)break;}
float t1=hz?p.x-p1.x:p.y-p1.y,t2=hz?p2.x-p.x:p2.y-p.y;bool f1=t1<t2;
float po=.5-min(t1,t2)/(t1+t2);bool ok=((f1?e1:e2)<0.)!=(m<la);
float fo=max(ok?po:0.,sb);
o=vec4(texture(S,U+(hz?vec2(0,fo*sl):vec2(fo*sl,0))).rgb,c.a);}`;

/** The pass, linked on first use and again after a lost context (`epoch`, Offscreen.resets). */
export const createFxaa = (gl: WebGL2RenderingContext, epoch: () => number): Smooth => {
  const use = keptProgram(gl, POST_VERT, FXAA_FRAG, ['S', 'R'], epoch);
  return {
    scratch: () => [],
    draw: (from, to) => {
      const u = use();
      gl.uniform2f(u.R, 1 / from.w, 1 / from.h);
      gl.bindFramebuffer(gl.FRAMEBUFFER, to?.f ?? null);
      gl.viewport(0, 0, from.w, from.h);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, from.t);
      // Bilinear: its reads between pixels are the blend (a pass may have left it nearest).
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindTexture(gl.TEXTURE_2D, null);
    },
  };
};
