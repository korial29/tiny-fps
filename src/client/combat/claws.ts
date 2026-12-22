// The xenos' charged claws heard (sfx/layers/claws.ts), from the host's state alone (`charge`,
// `heavy`): the air the arm stirs as it is raised, once, cut short when the charge ends before it;
// then the whoosh of the blow, over the swipe's own sound (cues.ts swish()).
import { clawing } from '../../shared/blade';
import { HEAVY_MAX, HEAVY_TAP } from '../../shared/constants/blade';
import type { PlayerState } from '../../shared/types';
import type { Vec3 } from '../mesh';
import type { Audio } from '../sfx/audio';
import { SOUND } from '../sfx/sounds';
import { lerp } from '../shape/vec';
import { CLAW_BLOW, CLAW_RAISE } from './constants';

/** What the last frame's state must tell. */
type Was = Pick<PlayerState, 'heavy' | 'charge'>;

export const createClaws = (
  audio: Pick<Audio, 'play'>,
  /** Whether a player is a xeno. */
  beast: (id: number) => boolean,
  /** A little off 1, for each sound's speed. */
  vary: () => number,
) => {
  /** What cuts short the sweep of each xeno whose claws are held. */
  const held = new Map<number, (() => void) | undefined>();
  const drop = (id: number) => {
    held.get(id)?.();
    held.delete(id);
  };
  return {
    /** This frame of player `p`, `was` his state at the last; another's is heard at `at`. */
    hear(p: PlayerState, was: Was | undefined, at?: Vec3) {
      const charge = p.charge ?? 0;
      const claws = charge > 0 && !p.down && clawing(p) && beast(p.id);
      if (claws && !p.heavy) {
        const { from, late, db } = CLAW_RAISE;
        const begins = charge >= from && charge <= from + late;
        if (begins && was && (was.heavy || (was.charge ?? 0) < from)) {
          drop(p.id);
          held.set(p.id, audio.play(SOUND.XENO_SWEEP, at, db, vary()));
        }
        return;
      }
      if (held.size) {
        drop(p.id);
      }
      if (claws && was && !was.heavy) {
        const k = Math.max(0, (charge - HEAVY_TAP) / (HEAVY_MAX - HEAVY_TAP));
        const { db, rate } = CLAW_BLOW;
        audio.play(
          SOUND.XENO_WHOOSH,
          at,
          lerp(db[0], db[1], k),
          lerp(rate[0], rate[1], k) * vary(),
        );
      }
    },
    /** Cuts short the sweeps of those no longer there. */
    keep(me: PlayerState | undefined, others: PlayerState[]) {
      if (held.size) {
        for (const id of held.keys()) {
          if (me?.id !== id && !others.some(p => p.id === id)) {
            drop(id);
          }
        }
      }
    },
  };
};
