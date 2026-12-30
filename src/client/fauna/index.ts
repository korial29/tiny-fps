// The living fauna (the user, 2026-12-30): gulls, crabs and butterflies in a map's scenery, Details' Medium and
// High. Its own chunk, loaded by render/wild.ts behind the loading bar. Three meshes built here once, each drawn
// by instance in one draw; the animals live on the CPU (life/), some sixty small states a frame.
import type { World } from '../../shared/world';
import type { Programs } from '../render/programs';
import { LANDFALL } from './data';
import { FAUNA_CAST, FAUNA_DEPTH, FAUNA_VERT, faunaFrag } from './glsl';
import { createLife } from './life';
import { COPY, VERTEX, createPoser } from './pose';
import { butterfly } from './shape/butterfly';
import { crab } from './shape/crab';
import { gull } from './shape/gull';
import { FLOATS } from './shape/tube';
import type { FaunaBudget } from './types';

/** The kinds of program it brings the renderer (Programs.bring()). */
const [SCENE, DEPTH] = ['FAUNA', 'FAUNA_DEPTH'];

/** The animals of `budget` on `world`, its first `n` vertices of `level` the opaque ones; the programs linked now. */
export const createFauna = (
  gl: WebGL2RenderingContext,
  world: World,
  P: Programs,
  budget: FaunaBudget,
  level: Float32Array,
  n: number,
) => {
  const life = createLife(world, LANDFALL, budget, level, n);
  const { out, count, pack } = createPoser(life);
  const meshes = [gull(), crab(), butterfly()];
  const sizes = meshes.map(m => m.length / FLOATS);
  const floats = new Float32Array(meshes.flat());
  let vao: WebGLVertexArrayObject | null = null;
  let [mesh, copies] = [null as WebGLBuffer | null, null as WebGLBuffer | null];
  P.bring(SCENE, (p, sight) => [FAUNA_VERT, faunaFrag(p, sight)]);
  P.bring(DEPTH, () => [FAUNA_CAST, FAUNA_DEPTH]);

  return {
    life,
    /** Makes its arrays, on a new context too. Leaves its own bound. */
    setup: () => {
      gl.bindVertexArray((vao = gl.createVertexArray()));
      gl.bindBuffer(gl.ARRAY_BUFFER, (mesh = gl.createBuffer()));
      gl.bufferData(gl.ARRAY_BUFFER, floats, gl.STATIC_DRAW);
      let at = 0;
      [4, 4, 3, 3, 3].forEach((size, i) => {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, size, gl.FLOAT, false, VERTEX, at * 4);
        at += size;
      });
      copies = gl.createBuffer();
      for (let i = 5; i < 9; i++) {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribDivisor(i, 1);
      }
    },
    /**
     * Draws those in the frustum of `m`, with its own program for the picture or a shadow map. False when none
     * is there; else leaves its program and its array bound.
     */
    draw: (m: Float32Array, eye: ArrayLike<number>, shadow: boolean): boolean => {
      const used = pack(m, eye, shadow);
      if (!used) {
        return false;
      }
      P.use(P.brought.get(shadow ? DEPTH : SCENE)!);
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, copies);
      // A new store each time: the last one may still be read.
      gl.bufferData(gl.ARRAY_BUFFER, out, gl.DYNAMIC_DRAW, 0, used);
      let [first, from] = [0, 0];
      for (let i = 0; i < 3; i++) {
        if (count[i]) {
          for (let j = 0; j < 4; j++) {
            gl.vertexAttribPointer(5 + j, 4, gl.FLOAT, false, COPY * 4, (from * COPY + j * 4) * 4);
          }
          gl.drawArraysInstanced(gl.TRIANGLES, first, sizes[i], count[i]);
        }
        first += sizes[i];
        from += count[i];
      }
      return true;
    },
    free: () => {
      gl.deleteVertexArray(vao);
      gl.deleteBuffer(mesh);
      gl.deleteBuffer(copies);
      P.bring(SCENE);
      P.bring(DEPTH);
    },
  };
};
export type LaidFauna = ReturnType<typeof createFauna>;
