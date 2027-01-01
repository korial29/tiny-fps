// The Jarl's cinematic heard (film.data.ts) as the page draws it (boss/intro/ear.ts): each sound once at its beat, everything
// stopped at once when a key skips it. His order is then heard with the gesture his model gives in the watch, unless it was
// heard already.
import { INTRO } from '../../../../shared/boss/wave';
import { TICK_HZ } from '../../../../shared/constants/core';
import { PYRE } from '../../../../shared/den/data';
import { BEATS as B } from '../../../boss/intro/beats';
import type { Shown } from '../../../boss/intro/ear';
import type { Vec3 } from '../../../mesh';
import type { Audio, Loop } from '../../audio';
import { SOUND } from '../../sounds';
import { CUES, FIRE, LATE, ORDERED } from './film.data';
import type { Cue } from './film.data';

/** Where his sounds come from: his chest, and his guards'. */
export interface Places {
  him: Vec3;
  guards: readonly Vec3[];
}

/** Seconds from a skip at `t` of it to his arm thrown out: the order begins then, or goes on from where it was. */
export const orderIn = (t: number): number =>
  B.alone * (1 - Math.max(0, Math.min(1, (t - B.winds) / (B.throws - B.winds))));

export const createFilm = (
  audio: Pick<Audio, 'play' | 'loop' | 'listen'>,
  clock: () => number,
  places: () => Places | undefined,
) => {
  /** Its next cue, and the next of an order given after it. */
  let next = 0;
  let after = ORDERED.length;
  /** When the order given after it throws his arm out. */
  let due = 0;
  /** Where it was last shown, in seconds. */
  let last: number | undefined;
  let stops: (() => void)[] = [];
  let fire: Loop | undefined;
  /** How loud the fire was left, from where, and when. */
  let [loud, left] = [0, 0];

  const say = ([, id, db, rate, guard]: Cue, at: Places) => {
    const from = guard === undefined ? at.him : at.guards[guard];
    return from && audio.play(id, from, db, rate);
  };
  const burn = (volume: number) =>
    fire?.set(volume, FIRE.rate, [PYRE.x, (places()?.him[1] ?? 0) + FIRE.up, PYRE.z]);

  return {
    /** A frame of it, or its end. */
    told(shown: Shown | undefined): void {
      if (!shown) {
        if (last === undefined) {
          return;
        }
        if (last < INTRO / TICK_HZ - LATE) {
          stops.forEach(stop => stop());
          burn((loud = 0));
        }
        if (next < CUES.length && CUES[next][0] <= B.throws) {
          [after, due] = [0, clock() + orderIn(last)];
        }
        [stops, last, left, next] = [[], undefined, clock(), CUES.length];
        return;
      }
      const { t, eye, yaw } = shown;
      last = t;
      // Heard from where it is seen, not from where the player's eyes are held.
      audio.listen(eye, yaw);
      fire ??= audio.loop(SOUND.JARL_FIRE);
      loud = Math.min(1, FIRE.near / Math.hypot(eye[0] - PYRE.x, eye[2] - PYRE.z)) ** 0.5;
      burn(loud);
      const at = places();
      for (; next < CUES.length && CUES[next][0] <= t; next++) {
        const stop = at && t - CUES[next][0] < LATE ? say(CUES[next], at) : undefined;
        if (stop) {
          stops.push(stop);
        }
      }
    },
    /** A snapshot after it: the order, and the fire dying down. */
    see(): void {
      const at = places();
      if (last !== undefined || !at) {
        return;
      }
      const t = clock() - due;
      for (; after < ORDERED.length && ORDERED[after][0] <= t; after++) {
        say(ORDERED[after], at);
      }
      if (loud) {
        const k = 1 - (clock() - left) / FIRE.goes;
        loud = k > 0 ? loud : 0;
        burn(loud * Math.max(0, k));
      }
    },
    /** The fight is over. */
    end(): void {
      stops.forEach(stop => stop());
      burn((loud = 0));
      [next, after, last, stops] = [0, ORDERED.length, undefined, []];
    },
  };
};
