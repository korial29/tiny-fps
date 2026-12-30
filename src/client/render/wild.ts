// The living fauna (fauna/, its own chunk) in the renderer: loaded and linked when Renderer.fauna() asks for it
// (Details' Medium and High) on a map that has some. Not asked for, no chunk, no program, no draw.
import type { World } from '../../shared/world';
import type { LaidFauna } from '../fauna';
import type { Fauna, FaunaBudget } from '../fauna/types';
import { drawBuffers } from './attachments';
import type { Buffers } from './buffers';
import type { Programs } from './programs';
import type { Targets } from './types';

/** The maps with animals: Landfall as made by hand alone for now (the user, 2026-12-30: the pilot map), not its generated ones, the landing's nor a boss's. */
export const hasFauna = ({ scenery, open, cove, den, assault }: World['def']) =>
  scenery === 'beach' && !open && !cove && !den && !assault;

export const createWild = (
  gl: WebGL2RenderingContext,
  world: World,
  B: Buffers,
  P: Programs,
  /** The level's opaque vertices, the first ones: what a gull stands on. */
  opaque: number,
  T: Pick<Targets, 'layers'>,
) => {
  let laid: LaidFauna | undefined;
  let last: Promise<unknown> = Promise.resolve();
  let is: FaunaBudget | undefined;
  /** The frame's own array and buffer again. */
  const back = () => {
    gl.bindVertexArray(B.main);
    gl.bindBuffer(gl.ARRAY_BUFFER, B.frameBuf);
  };
  const setup = () => {
    if (laid) {
      laid.setup();
      back();
    }
  };
  const draw = (m: Float32Array, eye: ArrayLike<number>, shadow = false) => {
    if (laid?.draw(m, eye, shadow)) {
      back();
      P.use(shadow ? P.shade : P.land);
    }
  };
  return {
    /** Renderer.fauna(): the calls land in their order; a chunk that failed to load leaves the map without. */
    set: (budget: FaunaBudget | undefined): Promise<Fauna | undefined> => {
      const next = last.then(async () => {
        if (budget !== is) {
          is = budget;
          const m =
            budget && hasFauna(world.def)
              ? await import('../fauna').catch(() => undefined)
              : undefined;
          laid?.free();
          laid = m?.createFauna(gl, world, P, budget!, B.level, opaque, all =>
            drawBuffers(gl, T.layers, all),
          );
          setup();
        }
        return laid?.life.fauna;
      });
      last = next;
      return next;
    },
    /** Lives on dt seconds. */
    live: (dt: number) => laid?.life.step(dt),
    /** Draws those in view, the land's program in use after; or (`shadow`) in the map of `m`, the shadows' after. */
    draw,
    /** Makes what GL owns again, on a restored context. */
    setup,
  };
};
export type Wild = ReturnType<typeof createWild>;
