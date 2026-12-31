// The marine's sabre and shield of light heard (data.ts): one function an event, for the game to call as each is seen. `at` is
// where it comes from, none for him who plays (centred). They remember nothing of the fight: only which take was last, so
// that no sound comes twice the same in a row. The hum is apart (hum.ts), to be left out at will.
import type { Vec3 } from '../../mesh';
import type { Audio } from '../audio';
import { SOUND } from '../sounds';
import { DEEP, HEAVY, OTHERS, STRAY, SWINGS } from './data';
import { SABRE_SOUNDS, sabreSamples } from './render';

export interface Sabre {
  /** The sabre taken in hand, as its draw starts: its power is at its top 0.4 s in, with the draw's own blade. What cuts it short. */
  drawn(at?: Vec3): (() => void) | undefined;
  /** Put away, as that starts. */
  stowed(at?: Vec3): (() => void) | undefined;
  /** Cut `cut` (CUT), CUT_LEAD ticks (combat/constants.ts) ahead of its strike, as the katana's: it is at its loudest on it. */
  cut(cut: number, heavy?: boolean, at?: Vec3): void;
  /** A cut in flesh, `deep` for a heavy one or the last. */
  flesh(deep?: boolean, at?: Vec3): void;
  /** A cut that meets a wall, at the place it does. */
  wall(at?: Vec3): void;
  /** The shield called for, as the guard goes up; and let go of. */
  opened(at?: Vec3): void;
  folded(at?: Vec3): void;
  /** A cut met by the shield: stopped, or thrown aside. */
  met(how: 'block' | 'parry', at?: Vec3): void;
  /** A shot met by it: stopped, or struck `back`. */
  shot(back: boolean, at?: Vec3): void;
}

/** What is rendered and banked as the match loads, a piece a step: before any sound of it plays. */
export const sabreAhead = (audio: Pick<Audio, 'bank'>): (() => void)[] =>
  SABRE_SOUNDS.map(id => () => audio.bank(id, sabreSamples(id)));

/** The first of the two takes of each cut's line (data.ts SWINGS). */
const LINES = {
  slash: SOUND.SABRE_SLASH_A,
  back: SOUND.SABRE_RETURN_A,
  thrust: SOUND.SABRE_THRUST_A,
};

export const createSabre = (
  audio: Pick<Audio, 'play'>,
  random: () => number = Math.random,
): Sabre => {
  /** How many times each sound of two takes was heard, by its first. */
  const heard = new Map<number, number>();
  const take = (first: number) => {
    const n = heard.get(first) ?? 0;
    heard.set(first, n + 1);
    return first + (n % 2);
  };
  const say = (id: number, at?: Vec3, db = 0, rate = 1) =>
    audio.play(id, at, db, rate * (1 + STRAY * (2 * random() - 1)));
  return {
    // At their own pace: they follow the hands.
    drawn: at => audio.play(SOUND.SABRE_OUT, at),
    stowed: at => audio.play(SOUND.SABRE_AWAY, at),
    cut(cut, heavy = false, at) {
      const [which, db, rate] = SWINGS[cut as keyof typeof SWINGS];
      say(take(LINES[which]), at, db + (heavy ? HEAVY.db : 0), rate * (heavy ? HEAVY.rate : 1));
    },
    flesh(deep = false, at) {
      say(take(SOUND.SABRE_FLESH_A), at, deep ? DEEP.db : 0, deep ? DEEP.rate : 1);
    },
    wall: at => void say(take(SOUND.SABRE_WALL_A), at),
    opened: at => void say(SOUND.SABRE_SHIELD_OPEN, at, at ? OTHERS : 0),
    folded: at => void say(SOUND.SABRE_SHIELD_FOLD, at, at ? OTHERS : 0),
    met: (how, at) => void say(how === 'parry' ? SOUND.SABRE_PARRY : take(SOUND.SABRE_BLOCK_A), at),
    shot: (back, at) => void say(take(back ? SOUND.SABRE_BACK_A : SOUND.SABRE_STOP_A), at),
  };
};
