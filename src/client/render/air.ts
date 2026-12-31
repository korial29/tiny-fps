// The sun's light seen in the air (shafts/, its own chunk) in the renderer: loaded and linked when Renderer.shafts() asks for it
// (Details' High), added to the pixel mode's scene before its bloom. Not asked for, no chunk, no pass, no target.
import type { World } from '../../shared/world';
import type { Vec3 } from '../mesh';
import type { Decor } from './scene';
import type { Offscreen } from './targets';

/** What the pass takes from a frame. */
export interface AirFrame {
  eye: Vec3;
  /** The view rays as drawn: right and up times the half field's tangents, then forward. */
  rays: Float32Array | number[];
  /** The sun's wide shadow window. */
  sunM: Float32Array;
  /** Whether the shadow map has the map in it (Decor.sunlit): without, the wells' beams alone (Decor.wells). */
  sunny: boolean;
  /** How much of the beams, 0 to 1. */
  share: number;
}

/**
 * The maps whose air shows it (the user, 2026-12-30: not Highline), their generated ones with them: Landfall, Seraphfall,
 * the caves, and Tranquility in its station and through its bases' windows, which the tactics' open site has not; nor the landing, under its storm (the user, 2026-12-31). No other fetches the chunk.
 */
export const hasShafts = ({ scenery, open, assault }: World['def']) =>
  (scenery === 'beach' && !assault) ||
  scenery === 'seraph' ||
  scenery === 'caves' ||
  (scenery === 'moon' && !open);

export const createAir = (gl: WebGL2RenderingContext, world: World, d: Decor, T: Offscreen) => {
  let drawn: { draw: (f: AirFrame) => void; free: () => void } | undefined;
  let last = Promise.resolve();
  let is = false;
  return {
    /** Renderer.shafts(): the calls land in their order; a chunk that failed to load leaves the picture without. */
    set: (on: boolean): Promise<void> =>
      (last = last.then(async () => {
        // Asked for again as it is (auto/gauge.ts): nothing to link twice.
        if (on === is) {
          return;
        }
        is = on;
        const m =
          on && hasShafts(world.def) ? await import('../shafts').catch(() => undefined) : undefined;
        drawn?.free();
        drawn = m?.createShafts(gl, world, (d.air ?? world.def).sun, T, d.wells, d.beams?.(world));
      })),
    /** Adds them where the scene has its G-buffer (Targets.layers): not in the classic render, nor under MSAA. */
    draw: (f: AirFrame) => {
      if (drawn && T.layers > 1 && f.share > 0) {
        drawn.draw(f);
      }
    },
  };
};
