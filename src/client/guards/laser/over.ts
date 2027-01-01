// Blends the blades of energy of one kind of weapon (lit.ts: the guards' halberds, pass.ts; the Jarl's axe and claws, jarl/blades.ts) over the finished scene, the furthest first: two draws each (a third in the pixel mode), nothing when none is
// held. The scene's depth hides them and they write none.
import type { World } from '../../../shared/world';
import type { Vec3 } from '../../mesh';
import { drawBuffers } from '../../render/attachments';
import { linkProgram } from '../../render/program';
import { fogOf } from '../../render/scene';
import type { LaserPass } from '../../render/scene';
import type { Targets } from '../../render/types';
import { LASER } from '../data/laser';
import { BODY_FRAG, BODY_VERT, glow as glowing } from './glsl';
import type { Lights } from './lit';
import { FLOATS } from './shape';
import type { Light, Place } from './shape';

const NAMES = ['m', 'Q', 'H', 'E', 'W', 'F', 'V', 'J', 'M', 'L', 'C'];
type At = Record<string, WebGLUniformLocation>;

/** A kind of weapon's blades. */
export interface Blades {
  /** Those drawn this frame. */
  lit: Lights;
  /** How high up it their middle is: what they are sorted by. */
  head: number;
  /** Their bodies' vertices and their cores' pieces (shape.ts), made with the pass. */
  bodies: () => number[];
  cores: () => [Place, Place][];
  light: Light;
}

/** gl.NONE, then gl.COLOR_ATTACHMENT1: the G-buffer alone. */
const SECOND = [0, 0x8ce1];

/** The pass of `B`; `target`: the scene's targets it blends into, read at each draw (Targets.layers). */
export const blades =
  ({ lit, head: HEAD, bodies, cores, light }: Blades) =>
  (
    gl: WebGL2RenderingContext,
    world: World,
    target: Pick<Targets, 'layers' | 'art'>,
  ): LaserPass => {
    const shaders = glowing(cores(), light);
    const fog = fogOf(world.def);
    const v = new Float32Array(bodies());
    const n = v.length / FLOATS;
    const turns = new Float32Array(2);
    let body: [WebGLProgram, At];
    let glow: [WebGLProgram, At];
    let vao: WebGLVertexArrayObject;
    /** Not drawn yet: the first frame draws one with no light, for the driver to make its pipelines then. */
    let cold = true;
    const place = ([prog, at]: [WebGLProgram, At], i: number) => {
      const l = lit.all[i];
      gl.useProgram(prog);
      gl.uniform4fv(at.Q, l.q);
      gl.uniform4f(at.H, l.at[0], l.at[1], l.at[2], l.k);
      gl.uniform1f(at.C, l.c);
    };
    return {
      setup() {
        body = linkProgram(gl, BODY_VERT, BODY_FRAG, NAMES) as [WebGLProgram, At];
        gl.uniform4fv(body[1].F, fog);
        glow = linkProgram(gl, ...shaders, NAMES) as [WebGLProgram, At];
        gl.uniform4fv(glow[1].F, fog);
        gl.bindVertexArray((vao = gl.createVertexArray()));
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, FLOATS, gl.FLOAT, false, FLOATS * 4, 0);
        gl.bindVertexArray(null);
        cold = true;
      },
      draw(vp, eye: Vec3, rays, now, vision) {
        const { all } = lit;
        if (cold && !lit.n) {
          [all[0].k, all[0].c] = [0, 0];
          lit.n = 1;
        }
        cold = false;
        const { n: many } = lit;
        lit.n = 0;
        if (!many) {
          return false;
        }
        for (let i = 0; i < many; i++) {
          const { at, q } = all[i];
          // Its head: up its own line, turned.
          const [x, y, z, w] = q;
          const dx = at[0] + 2 * (x * y - w * z) * HEAD - eye[0];
          const dy = at[1] + (1 - 2 * (x * x + z * z)) * HEAD - eye[1];
          const dz = at[2] + 2 * (y * z + w * x) * HEAD - eye[2];
          all[i].d = dx * dx + dy * dy + dz * dz;
          for (let j = i; j > 0 && all[j - 1].d < all[j].d; j--) {
            [all[j - 1], all[j]] = [all[j], all[j - 1]];
          }
        }
        LASER.waves.forEach(([, speed], i) => (turns[i] = (now * speed) % 1));
        for (const [prog, at] of [body, glow]) {
          gl.useProgram(prog);
          gl.uniformMatrix4fv(at.m, false, vp);
          gl.uniform3fv(at.E, eye);
          gl.uniform2fv(at.W, turns);
          gl.uniform1f(at.V, +vision);
          gl.uniform1f(at.L, target.art ? 1 : LASER.classic);
        }
        gl.uniform3fv(glow[1].J, rays);
        gl.bindVertexArray(vao);
        // Blended: the colour alone (render/attachments.ts).
        drawBuffers(gl, target.layers, false);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.depthMask(false);
        for (let i = 0; i < many; i++) {
          place(body, i);
          gl.enable(gl.CULL_FACE);
          gl.drawArrays(gl.TRIANGLES, 0, n);
          gl.disable(gl.CULL_FACE);
          place(glow, i);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }
        gl.disable(gl.BLEND);
        if (target.layers > 1) {
          // The pixel mode's lines and shade of what is behind stay off the cores.
          gl.drawBuffers(SECOND);
          gl.useProgram(glow[0]);
          gl.uniform1f(glow[1].M, 1);
          for (let i = 0; i < many; i++) {
            place(glow, i);
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
          }
          gl.uniform1f(glow[1].M, 0);
        }
        gl.depthMask(true);
        drawBuffers(gl, target.layers, true);
        return true;
      },
    };
  };
