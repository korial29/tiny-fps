// A map's things drawn by instance (instances/, Decor.instances) as the generic renderer draws
// them: the layer its scenery declares (Scenery.instanced) says how far from the eye each copy is
// drawn finely and how far cheaply; this draws them in a pass with the map's own program for them.
import { instanceDraw } from '../../instances/draw';
import type { Part } from '../../instances/draw';
import type { Instances } from '../../instances/types';
import type { Buffers } from '../buffers';
import type { Programs } from '../programs';
import type { InstancedLayer } from '../scenery/types';

export interface Instanced {
  /** Makes their vertex array and buffers on a new context (Buffers.setup). */
  setup: (layout: () => void) => void;
  /**
   * Draws the copies in the frustum of `m`: fine ones within InstancedLayer.near of `at`, cheap
   * ones past it to InstancedLayer.far unless `shadow`, with their own program (Decor.leaves, else
   * the land's dither `faded`) but in a shadow pass, which may draw a `part` of them. Leaves the frame's vertex array bound.
   */
  draw: (m: Float32Array, at: ArrayLike<number>, shadow?: boolean, part?: Part) => void;
}

export const createInstanced = (
  gl: WebGL2RenderingContext,
  t: Instances,
  { near, far }: InstancedLayer,
  P: Programs,
  B: Buffers,
): Instanced => {
  const copies = instanceDraw(gl, t);
  const draw = (m: Float32Array, at: ArrayLike<number>, shadow = false, part?: Part) => {
    const own = P.leaves ?? P.faded;
    if (!shadow && own) {
      P.use(own);
    }
    copies.draw(m, at, near, far, shadow, sm => P.uni('uniform1i', 'Sm', sm), part);
    gl.bindVertexArray(B.main);
    gl.bindBuffer(gl.ARRAY_BUFFER, B.frameBuf);
    if (!shadow && own) {
      P.use(P.land);
    }
  };
  return { setup: copies.setup, draw };
};
