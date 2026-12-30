// Auto in a match (play/match.ts): the measure behind the loading screen when this machine is due one,
// the test the menu asks for, and the watch over late frames.
import { createLate } from './late';
import type { Loads } from '../play/loads';
import type { Scene } from './scene';
import { autoFree, autoOn, due, offer, release, setWish, wished } from './state';

/** The GPU's name, where the browser tells it. Kept in this browser alone. */
export const gpuOf = (gl: WebGL2RenderingContext): string => {
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  return `${gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? ''}`;
};

export interface Gauge {
  /** Whether the loading screen must wait for the measure. */
  due(): boolean;
  /**
   * Before a frame of the match is drawn: measures when it is time, `still` telling that all that loads
   * is in and drawn once. True when it did: the settings may have changed, so the match shows a frame later.
   */
  turn(still: boolean, scene: () => Scene): boolean;
  /** Each animation frame, `gap` ms after the last. */
  frame(gap: number, playing: boolean): void;
  destroy(): void;
}

const load = () => import('./index');

/** None when the page did not ask for Auto. `period`: the display's, ms (play/entry.ts). `whole`: draws
 * all that High draws, whatever the level set (what is timed is High), or the level's own again. */
export const createGauge = (
  gl: WebGL2RenderingContext,
  loads: Loads,
  period?: number,
  whole: (on: boolean) => Promise<unknown> = async () => {},
): Gauge | undefined => {
  if (!autoOn()) {
    return undefined;
  }
  const gpu = gpuOf(gl);
  let auto: Awaited<ReturnType<typeof load>> | undefined;
  const get = () =>
    Promise.all([load(), whole(true)]).then(
      ([m]) => void (auto = m),
      (e: unknown) => {
        void whole(false);
        throw e;
      },
    );
  let wanted = due(gpu);
  let asked = false;
  if (wanted) {
    // Without its chunk, the match starts on what is set.
    loads.wait(get().catch(() => void (wanted = false)));
  }
  const late = createLate(period);
  const test = () => {
    asked = true;
    if (!auto) {
      get().catch(() => {
        asked = false;
        // The menu stops waiting.
        offer(test);
      });
    }
  };
  offer(test);
  return {
    due: () => wanted,
    turn(still, scene) {
      if (still && !auto) {
        // The bar stopped waiting for a stalled chunk (LOADS_MAX, play/loads.ts): so does the match.
        wanted = false;
      }
      if (!auto || !still || !(wanted || asked)) {
        return false;
      }
      const own = asked || wished();
      wanted = asked = false;
      if (auto.measure(scene(), gpu, own) && own) {
        // The test is applied over the player's own choices. One that could not be done stays asked for.
        release();
        setWish(false);
      }
      // Asked for again at the next test, with all of High.
      auto = undefined;
      void whole(false);
      // Tells the menu that the test is over, even one that came to nothing.
      offer(test);
      return true;
    },
    frame(gap, playing) {
      const seen = late(gap, playing);
      if (seen !== undefined && autoFree()) {
        void load().then(
          m => m.lagged(seen),
          () => {},
        );
      }
    },
    destroy: () => offer(undefined),
  };
};
