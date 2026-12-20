// The palace crowd's driver in a match on the palace (the boss mode's arena): the fight's
// excitement (excite.ts) and its wave at the win, each frame, which the vertex shader turns into
// motion (palace/crowd.ts). The excitement runs on performance.now()'s seconds (net.ts feeds it);
// the renderer's frame on its drawn clock (FrameView.now, the melee's hit-stops held): the wave's
// start goes from one to the other each frame. Numbers only: nothing allocated per frame.
import type { Renderer } from '../render/types';
import type { Excitement } from './excite';

/** The crowd's driver of `excite`: call it each frame with the renderer and the frame's clock in s. */
export const crowdDriver = (excite: Excitement) => {
  /** When the fight was won, on the excitement's clock; NaN before. */
  let won = NaN;
  excite.on((stir, now) => {
    if (stir === 'win') {
      won = now;
    }
  });
  return (rd: Renderer, clock: number) => {
    const now = performance.now() / 1000;
    rd.setCrowd?.(excite.level(now), Number.isNaN(won) ? undefined : clock - (now - won));
  };
};
