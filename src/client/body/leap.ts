// A jump in first person (clip/data.ts HAND_*, GUN_*): the free hands swing up into the view at
// the take-off, open out for balance at the top and drop before the floor; a gun in the hand only
// lags the push a little and settles, so that it stays usable. Read off the gait's jump (leap.ts).
import { blend, channel, sample } from '../clip/clip';
import { GUN_LEAP, GUN_REACH, HAND_ARMED, HAND_LEAD, HAND_REACH, HAND_TRAIL } from '../clip/data';
import type { Leap } from '../gait/leap';
import type { Vec3 } from '../mesh';

/** Rows kept between frames: the lead hand's, the other's, then the one handed out. */
const [lead, trail, row] = [0, 1, 2].map(() => [0, 0, 0, 0, 0]);

/**
 * The hand `sd` (-1 the left, 1 the right) of a jump: where it goes in the view (right, up, ahead,
 * the right hand's, as AIR), its fingers' curl, and the weight of it over the stride. The lead hand
 * is the one opposite the push-off leg; standing, both lead. `armed` (0 to 1): a weapon is in the
 * hand, which keeps the free one out of the aim (HAND_ARMED).
 */
export const leapHand = (l: Readonly<Leap>, sd: number, armed: number): readonly number[] => {
  if (l.cue.t == Infinity || l.w < 0.002) {
    row[4] = 0;
    return row;
  }
  sample(HAND_LEAD, l.cue.t, lead);
  if (sd == l.side) {
    sample(HAND_TRAIL, l.cue.t, trail);
    blend(lead, trail, l.run, row);
  } else {
    blend(lead, lead, 0, row);
  }
  for (let j = 0; j < 4; j++) {
    row[j] += (HAND_REACH[j] - row[j]) * l.reach + (HAND_ARMED[j] ?? 0) * armed;
  }
  // The weight passes no whole: an overshoot is the hand's, not a pose beyond the clip's.
  row[4] = Math.min(row[4], 1) * l.w;
  return row;
};

/** The gun's lag through a jump, in the view's frame (right, up, ahead), into `out`. */
export const leapGun = (l: Readonly<Leap>, out: Vec3): Vec3 => {
  const k = l.cue.t == Infinity || l.w < 0.002 ? 0 : l.w;
  for (let j = 0; j < 3; j++) {
    // No jump: nothing read off the flight, which a chain's pull leaves unset.
    out[j] = k && k * (channel(GUN_LEAP, j, l.cue.t) + GUN_REACH[j] * l.reach);
  }
  return out;
};
