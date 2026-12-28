// The marks shots leave on the world (marks/, its own chunk) in the renderer: loaded and linked when
// Renderer.marks() asks for them, drawn over the map before what moves. No mark, no chunk.
import type { World } from '../../shared/world';
import type { MarkBudget } from '../details/data';
import type { Laid } from '../marks';
import type { Run } from '../marks/faces';
import type { Marks } from '../marks/types';
import type { Vec3 } from '../mesh';
import type { Buffers } from './buffers';
import type { Programs } from './programs';
import type { Scenery } from './scenery/types';
import type { Targets } from './types';

export interface Scars {
  /** Renderer.marks(): the calls land in their order. */
  set(budget: MarkBudget | undefined): Promise<Marks | undefined>;
  /** Draws the marks standing, over the map as drawn so far. */
  draw(vp: Float32Array, eye: Vec3): void;
  /** Makes what GL owns again, on a restored context. */
  setup(): void;
}

/**
 * The runs of vertices that take marks, of the `opaque` first ones: the level and its detail
 * (render/detail/), its fine pieces told apart, without their stand-ins from afar nor its dressing,
 * which would leave a mark in the air once they switch.
 */
export const marked = (opaque: number, { detail: d, dressed = 0 }: Scenery): Run[] => {
  const fine = opaque - dressed - (d?.n ?? 0);
  if (!d) {
    return [[0, fine]];
  }
  const bare = fine + d.near + d.far;
  const flat = bare + d.bare + d.base;
  return [
    [0, fine],
    [fine, d.near, true],
    [bare, d.bare + d.base],
    [flat, d.flatNear, true],
    [flat + d.flatNear + d.flatFar, d.flatBare],
  ];
};

export const createScars = (
  gl: WebGL2RenderingContext,
  world: World,
  runs: readonly Run[],
  B: Buffers,
  P: Pick<Programs, 'fresh'>,
  T: Pick<Targets, 'layers'>,
): Scars => {
  let laid: Laid | undefined;
  let last: Promise<unknown> = Promise.resolve();
  /** The frame's own arrays, buffer and program again after the pass's. */
  const back = () => {
    gl.bindVertexArray(B.main);
    gl.bindBuffer(gl.ARRAY_BUFFER, B.frameBuf);
    P.fresh();
  };
  const setup = () => {
    if (laid) {
      laid.setup();
      back();
    }
  };
  const put = (next: Laid | undefined) => {
    laid?.free();
    laid = next;
    setup();
    return laid?.book;
  };
  return {
    set(budget) {
      const next = last.then(() =>
        budget
          ? import('../marks')
              .then(m => m.createMarks(gl, world, T, B.level, runs, budget))
              // A chunk that failed to load: the world as drawn, unmarked.
              .then(put, () => put(undefined))
          : put(undefined),
      );
      last = next;
      return next;
    },
    draw(vp, eye) {
      if (laid?.draw(vp, eye)) {
        back();
      }
    },
    setup,
  };
};
