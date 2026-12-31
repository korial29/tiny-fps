// The light that rises off the third weapon (prize.ts), blended over the finished scene as the guards' energy is (guards/energy.ts): by
// day the lights of the frame alone did not show it from across the plain. Nothing is asked of GL while there is none.
import type { World } from '../../../shared/world';
import { drawBuffers } from '../../render/attachments';
import { linkProgram } from '../../render/program';
import { fogOf } from '../../render/scene';
import type { LaserPass } from '../../render/scene';
import type { Targets } from '../../render/types';
import { SHAFT } from './data';
import { prizeNow } from './prize';

/** A: its foot and how much of it there is; S: its half width and height; E the eye, H its colour, F the fog, T the time, V a vision. */
const HEAD = `#version 300 es
precision highp float;uniform vec4 A,F;uniform vec3 E,H;uniform vec2 S;uniform float T,V;
`;
const VERT = `${HEAD}uniform mat4 m;out vec3 P;out vec2 U;
void main(){U=vec2(float(gl_VertexID&1)*2.-1.,float(gl_VertexID>>1));vec2 n=E.xz-A.xz;n/=max(length(n),.001);
P=A.xyz+vec3(n.y*U.x*S.x,U.y*S.y,-n.x*U.x*S.x);gl_Position=m*vec4(P,1);}`;
/** Soft at its sides, gone at its top, a paler line up its middle, a slow shimmer along it. */
const FRAG = `${HEAD}in vec3 P;in vec2 U;layout(location=0) out vec4 o;
void main(){float x=1.-U.x*U.x,y=1.-U.y,w=.8+.2*sin(U.y*9.-T*2.2+U.x*2.),q=exp(-U.x*U.x*22.)*y*y;
float a=min(x*x*y*(.35+.65*y)*.8*w+q*.7,1.)*smoothstep(0.,.03,U.y);vec3 c=mix(H*1.5,vec3(1.8),q*.75);
c=mix(c,F.rgb,1.-exp(-F.a*length(E-P)));c=mix(c,vec3(dot(c,vec3(.5,.3,.2))),V*.8);o=vec4(c*a,a)*A.w;}`;

export const createShaft = (
  gl: WebGL2RenderingContext,
  world: World,
  target: Pick<Targets, 'layers'>,
): LaserPass => {
  let [prog, u] = [] as unknown as ReturnType<typeof linkProgram>;
  let vao: WebGLVertexArrayObject;
  /** The first frame draws one with no light, for the driver to make its pipeline then. */
  let cold = true;
  return {
    setup() {
      [prog, u] = linkProgram(gl, VERT, FRAG, ['m', 'A', 'E', 'H', 'F', 'S', 'T', 'V']);
      gl.uniform4fv(u.F, fogOf(world.def));
      vao = gl.createVertexArray();
      cold = true;
    },
    draw(vp, eye, _rays, now, vision) {
      const { at, k, rgb } = prizeNow;
      if (k <= 0 && !cold) {
        return false;
      }
      const far = Math.hypot(at[0] - eye[0], at[2] - eye[2]);
      gl.useProgram(prog);
      gl.bindVertexArray(vao);
      gl.uniformMatrix4fv(u.m, false, vp);
      gl.uniform3fv(u.E, eye);
      gl.uniform4f(u.A, at[0], at[1], at[2], k);
      gl.uniform3f(u.H, rgb[0], rgb[1], rgb[2]);
      gl.uniform2f(u.S, Math.max(SHAFT.r, far * SHAFT.least), SHAFT.h * k);
      gl.uniform1f(u.T, now % 1000);
      gl.uniform1f(u.V, +vision);
      drawBuffers(gl, target.layers, false);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.disable(gl.CULL_FACE);
      gl.depthMask(false);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      drawBuffers(gl, target.layers, true);
      cold = false;
      return true;
    },
  };
};
