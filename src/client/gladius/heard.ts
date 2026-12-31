// The marine's sabre heard in the game (sfx/sabre/; the user, 2026-12-31), in place of every sound of the katana: whose blade it
// is, and what of his state from a frame to the next makes a sound. Another's is heard where he stands, the own one centred.
import { guarding } from '../../shared/gun/guard';
import type { PlayerState } from '../../shared/types';
import { FIST_CUE, HEAVY_CUE } from '../combat/constants';
import type { Vec3 } from '../mesh';
import type { Audio } from '../sfx/audio';
import { createHum } from '../sfx/sabre/hum';
import { createSabre } from '../sfx/sabre/index';
import type { Sabre } from '../sfx/sabre/index';
import { sabred } from './bearer';

type Hands = Pick<PlayerState, 'wield' | 'blade' | 'guard' | 'swing' | 'down'>;

export interface SabreHeard {
  /** Its sounds, if the blade of `p` is a sabre. */
  of(p?: PlayerState): Sabre | undefined;
  /** The cut `c` (CUT, HEAVY_CUE over it for a heavy one) of `p`, CUT_LEAD ahead of its strike; whether it was his sabre's. */
  cut(p: PlayerState, c: number, at?: Vec3): boolean;
  /** `p` since `was`: his sabre drawn or put away, his shield opened or folded; whether his blade is a sabre. */
  hands(p: PlayerState, was: Hands, at?: Vec3): boolean;
  /** The own blade's hum, each frame: `me`, if he is there. Nothing else asks for it. */
  hum(me?: PlayerState): void;
}

export const createSabreHeard = (
  audio: Pick<Audio, 'play'> & Partial<Pick<Audio, 'loop'>>,
  /** A player's class (ROLE). */
  role: (id: number) => number,
): SabreHeard => {
  const sabre = createSabre(audio);
  const hum = audio.loop && createHum({ loop: audio.loop });
  /** What cuts short the sabre coming out or going away, by player: the other way takes its place. */
  const moving = new Map<number, (() => void) | undefined>();
  const of = (p?: PlayerState) => (p && sabred(p, role(p.id)) ? sabre : undefined);
  return {
    of,
    cut(p, c, at) {
      if (c >= FIST_CUE || !of(p)) {
        return false;
      }
      sabre.cut(c % HEAVY_CUE, c >= HEAVY_CUE, at);
      return true;
    },
    hands(p, was, at) {
      if (!of(p)) {
        return false;
      }
      // Lost with his life, it goes in silence.
      if (!!was.wield !== !!p.wield && (p.wield || p.blade)) {
        moving.get(p.id)?.();
        moving.set(p.id, p.wield ? sabre.drawn(at) : sabre.stowed(at));
      }
      const [up, before] = [guarding(p), guarding(was)];
      if (up !== before && !p.down) {
        (up ? sabre.opened : sabre.folded)(at);
      }
      return true;
    },
    hum: me => hum?.(!!me?.wield && !me.down && !!of(me)),
  };
};
