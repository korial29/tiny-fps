// Frames drawn to be timed, not seen (Renderer.trial(), auto/): with runners, a clock and a view of
// their own, all put back after, so that the match's next frame is the one it would have been. No GL.
import type { Session } from './state';

/** Runs `draw`, whose frames leave no trace in the session. */
export const createTrial = (S: Session) => (draw: () => void) => {
  const { runners, builds, looks, gilded, clock, seeing, hunterMode, keen } = S;
  Object.assign(S, {
    ...{ runners: new Map(), builds: new Map(), looks: new Map(), gilded: new Set<number>() },
    ...{ seeing: false, hunterMode: 0, keen: false, trying: true },
  });
  try {
    draw();
  } finally {
    Object.assign(S, {
      runners,
      builds,
      looks,
      gilded,
      clock,
      seeing,
      hunterMode,
      keen,
      trying: false,
    });
  }
};
