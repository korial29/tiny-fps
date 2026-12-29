// Watches a match for frames that come late, whatever makes them so: a match that lags lowers what Auto
// picks for the next one, never its own settings (the user, 2026-12-29).
import { BAD, FRAME_MS, HITCH_MS, LATE, SHARE, WINDOW_MS } from './data';

/**
 * Takes each animation frame's gap, ms, and returns the mean frame of the bad windows once there are BAD of
 * them, one time; nothing else. `period`: the display's, ms, which a battery saver may hold at 30 fps.
 */
export const createLate = (period = 0) => {
  const late = LATE * Math.max(FRAME_MS, Number.isFinite(period) ? period : 0);
  let [time, frames, missed] = [0, 0, 0];
  let [bad, badTime, badFrames] = [0, 0, 0];
  return (gap: number, playing: boolean): number | undefined => {
    if (!playing || gap > HITCH_MS || bad >= BAD) {
      return undefined;
    }
    time += gap;
    frames++;
    missed += +(gap > late);
    if (time < WINDOW_MS) {
      return undefined;
    }
    if (missed > frames * SHARE) {
      bad++;
      badTime += time;
      badFrames += frames;
    }
    [time, frames, missed] = [0, 0, 0];
    return bad >= BAD ? badTime / badFrames : undefined;
  };
};
