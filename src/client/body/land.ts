// A big drop's landing in first person (clip/land.ts HAND_*, GUN_*): through a roll both hands
// reach for the floor and plant as the view goes over, a weapon drops out of the view down the
// right side, and the body is not drawn while the view is upside down; on a hard landing the free
// hand slaps the floor and a weapon dips. Read off the gait's landing (gait/land.ts).
import { channel, sample } from '../clip/clip';
import { GUN_HARD, GUN_ROLL, HAND_ROLL, HAND_SLAP, UNSEEN } from '../clip/land';
import { LANDING, spinOf } from '../gait/land';
import type { Land } from '../gait/land';
import type { Vec3 } from '../mesh';

/** The row handed out, kept between frames. */
const row = [0, 0, 0, 0, 0, 0];

/**
 * The hand `sd` (-1 the left, 1 the right) of a landing: where it goes in the view (right, up,
 * ahead, the right hand's), its fingers' curl, its weight and how flat the palm lies on the floor. `gun`: how
 * much a weapon is still in the right hand (it is put away through a landing, stowed()), which
 * holds the hand back from the floor until it is.
 */
export const landHand = (l: Readonly<Land>, sd: number, gun: number): readonly number[] => {
  const roll = l.kind == LANDING.ROLL;
  // A hard landing puts one hand down: the free one, gait/land.ts's side.
  if (!l.kind || (!roll && sd != l.side)) {
    row[4] = row[5] = 0;
    return row;
  }
  sample(roll ? HAND_ROLL : HAND_SLAP, l.cue.t, row);
  row[4] = Math.min(row[4], 1) * (sd > 0 ? 1 - gun : 1);
  return row;
};

/** A weapon's drop through a landing, in the view's frame (right, up, ahead), into `out`. */
export const landGun = (l: Readonly<Land>, out: Vec3): Vec3 => {
  const c = l.kind == LANDING.ROLL ? GUN_ROLL : GUN_HARD;
  for (let j = 0; j < 3; j++) {
    out[j] = l.kind ? channel(c, j, l.cue.t) : 0;
  }
  return out;
};

/** Whether the roll has the view upside down: the own body is then not drawn. */
export const unseen = (l: Readonly<Land>): boolean => {
  const s = spinOf(l);
  return s > UNSEEN[0] && s < UNSEEN[1];
};
