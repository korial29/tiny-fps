// The special attacks of the guards' chief heard (shared/caves/chief/), for now with the sounds of his two blows, slower or
// quicker: each warning has a pitch of its own, then its blow. By the attack's own ticks (guards/specials/clock.ts).
import { SPECIAL, WHIRL } from '../../../shared/caves/chief/data';
import { blowsOf } from '../../../shared/caves/chief/state';
import { special } from '../../guards/specials/clock';
import { isChief } from '../../guards/state';
import type { PlayerState } from '../../../shared/types';
import type { Audio } from '../audio';
import { SOUND } from '../sounds';
import { TALL } from './data';

type Said = readonly [id: number, rate: number, db: number];
/** What tells each as it starts. */
const WARNS: Readonly<Record<number, Said>> = {
  [SPECIAL.SLAM]: [SOUND.HALBERD_WIND_THRUST_A, 0.72, 2],
  [SPECIAL.CRESCENT]: [SOUND.HALBERD_WIND_SWING_A, 0.8, 2],
  [SPECIAL.WHIRL]: [SOUND.HALBERD_WIND_SWING_B, 1.25, 2],
};
/** What each blow of the first two is. */
const BLOWS: Readonly<Record<number, readonly Said[]>> = {
  [SPECIAL.SLAM]: [
    [SOUND.HALBERD_BUTT, 0.55, 4],
    [SOUND.HALBERD_THRUST_B, 0.7, 2],
  ],
  [SPECIAL.CRESCENT]: [
    [SOUND.HALBERD_SWING_A, 0.8, 2],
    [SOUND.HALBERD_SWING_B, 0.8, 2],
  ],
};
/** Ticks between two passes of the blade in the whirl, and a tick later than which nothing is said any more. */
const [PASS, LATE] = [14, 12];

export const createSpecialSounds = (audio: Pick<Audio, 'play'>) => {
  let [act, last] = [0, 0];
  let stops: (() => void)[] = [];
  const say = (p: PlayerState, [id, rate, db]: Said) => {
    const stop = audio.play(id, [p.x, p.y + TALL, p.z], db, rate);
    if (stop) {
      stops.push(stop);
    }
  };
  /** Each frame, the others as drawn. */
  return (others: readonly PlayerState[]): void => {
    const now = special();
    const p = now.act ? others.find(o => isChief(o.id) && !o.down) : undefined;
    if (!p) {
      if (act && last < (blowsOf(act, false)[0] ?? WHIRL.warn)) {
        // Broken off in its warning.
        stops.forEach(stop => stop());
      }
      [act, last, stops] = [0, 0, []];
      return;
    }
    const { t, low } = now;
    if (now.act !== act || t < last - LATE) {
      [act, last, stops] = [now.act, t, []];
      if (t < LATE) {
        say(p, WARNS[act]);
      }
    }
    const passed = (at: number) => at > last && at <= t && t - at < LATE;
    if (act === SPECIAL.WHIRL) {
      const n = Math.floor((t - WHIRL.warn) / PASS);
      if (t < WHIRL.warn + WHIRL.ticks && n >= 0 && passed(WHIRL.warn + n * PASS)) {
        say(p, [n % 2 ? SOUND.HALBERD_SWING_B : SOUND.HALBERD_SWING_A, 1.1, 0]);
      }
    } else if (blowsOf(act, low).some(passed)) {
      BLOWS[act].forEach(s => say(p, s));
    }
    last = Math.max(last, t);
  };
};
