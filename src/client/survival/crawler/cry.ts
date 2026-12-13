// A crawler's cry as it leaps at a face (the user, 2026-12-13), read off the states of two frames in
// a row: the wire has no leap, but a leap is the only stumble that throws a crawler off the ground
// (shared/survival/crawler/latch.ts crawl()). Its hop back off a face counts a hit, a missed leap
// lies it down where it is, and a blow leaves it on its feet. The sound is sfx/cry/. No DOM.
import { CRAWLER_MID, KIND } from '../../../shared/survival/crawler/data';
import { MODE } from '../../../shared/types';
import type { PlayerState } from '../../../shared/types';
import type { Audio } from '../../sfx/audio';
import type { Vec3 } from '../../mesh';
import { CRY_PITCH } from '../../sfx/cry/data';
import { leapCry } from '../../sfx/cry/render';
import { SOUND } from '../../sfx/sounds';
import { kindOf } from './kin';

type Seen = Pick<PlayerState, 'mode' | 'stun' | 'hits' | 'vy' | 'down' | 'lock' | 'zap'>;

/** Whether the crawler seen as `was` has taken off at a face as `p`. */
export const leapt = (was: Seen, p: Seen): boolean =>
  p.mode === MODE.AIR &&
  p.stun > was.stun &&
  p.hits === was.hits &&
  !p.zap &&
  !p.down &&
  !p.lock &&
  !was.lock &&
  // Landed and off again within one snapshot: still in the air, but going up.
  (was.mode !== MODE.AIR || p.vy > 0);

/** The speed the crawler `id` cries at, `r` in [0, 1) this leap's own share. */
export const pitchOf = (id: number, r: number): number => {
  const [low, high, off] = CRY_PITCH;
  return (low + (high - low) * ((id * 0.618) % 1)) * (1 + off * (2 * r - 1));
};

let cry: Float32Array | undefined;
/** The cry rendered, once a page: some 20 ms, at the chunk's warm-up (survival/warm.ts). */
export const crySamples = (): Float32Array => (cry ??= leapCry());

/** Plays each crawler's cry where it takes off, once a leap; called with the others as drawn, each frame. */
export const createLeapCries = (
  audio: Pick<Audio, 'play'> & Partial<Pick<Audio, 'bank'>>,
  random = Math.random,
) => {
  audio.bank?.(SOUND.CRAWLER_LEAP, crySamples());
  let seen = new Map<number, Seen>();
  return (others: readonly PlayerState[]): void => {
    const now = new Map<number, Seen>();
    for (const p of others) {
      if (kindOf(p.id) !== KIND.CRAWLER) {
        continue;
      }
      const was = seen.get(p.id);
      if (was && leapt(was, p)) {
        const at: Vec3 = [p.x, p.y + CRAWLER_MID, p.z];
        audio.play(SOUND.CRAWLER_LEAP, at, 0, pitchOf(p.id, random()));
      }
      now.set(p.id, p);
    }
    seen = now;
  };
};
