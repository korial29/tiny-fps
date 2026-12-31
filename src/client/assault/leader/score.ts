// The leader's keys on his voice (voice/leader/): gestures.ts writes them in the score of the phrases, here turned into seconds since
// his first sample by the recording's own phrase times; and the breath he takes before each phrase and the shout he throws after it.
import type { Key } from '../../caves/cast/track';
import { ease, span } from '../../shape/ease';
import { TICK_HZ } from '../../../shared/constants/core';
import { WORDS } from '../../voice/leader/words';
import type { Leader } from '../../voice/leader/chief';
import { DROPS, SHOUT } from './data';

type Phrases = readonly (readonly [from: number, to: number])[];

/** The part of a phrase's place in the score its words take; the rest is the silence after it. */
const SAID = 0.8;
/** The least there is between two keys, seconds, however short a silence the recording leaves. */
const APART = 0.04;

/** The place `at` of the score as seconds: `2` the third phrase's start, `2.8` its end; before the first and after the last, seconds. */
export const secondsAt = (at: number, phrases: Phrases): number => {
  const last = phrases.length - 1;
  if (at <= 0) {
    return phrases[0][0] + at;
  }
  const k = Math.min(Math.floor(at + 1e-9), last);
  const [from, to] = phrases[k];
  const u = at - k;
  if (u <= SAID) {
    return from + ((to - from) * u) / SAID;
  }
  return k === last ? to + u - SAID : to + ((phrases[k + 1][0] - to) * (u - SAID)) / (1 - SAID);
};

const done = new WeakMap<readonly Key[], readonly Key[]>();
/** The keys `keys` of the leader `who`, in seconds: worked out once. */
export const timed = (keys: readonly Key[], who: Leader): readonly Key[] => {
  let out = done.get(keys);
  if (!out) {
    let was = -Infinity;
    out = keys.map(([at, ...v]): Key => {
      was = Math.max(secondsAt(at, WORDS[who].phrases), was + APART);
      return [was, ...v];
    });
    done.set(keys, out);
  }
  return out;
};

/** How far he is at `say` seconds: in the breath before a phrase, in the shout, 0 to 1, spent toward its end. */
export const shouted = (say: number, who: Leader): { breath: number; shout: number } => {
  let [breath, shout] = [0, 0];
  const phrases: Phrases = WORDS[who].phrases;
  phrases.forEach(([from, to], i) => {
    // As soon as the last word is out, whatever the silence.
    const taken = Math.max(from - SHOUT.breath, (phrases[i - 1]?.[1] ?? -Infinity) - 0.08);
    breath = Math.max(
      breath,
      ease(span(say, taken, from - 0.07)) * (1 - ease(span(say, from - 0.05, from + 0.2))),
    );
    const spent = 1 - SHOUT.spent * span(say, from, to);
    shout = Math.max(
      shout,
      spent *
        ease(span(say, from - 0.05, from + 0.2)) *
        (1 - ease(span(say, to - 0.03, to + 0.34))),
    );
  });
  return { breath, shout };
};

/** How hard the syllable said at `say` seconds is leant on, 0 between two. */
export const beating = (say: number, beats: readonly Key[], who: Leader): number =>
  timed(beats, who).reduce((k, [at, how]) => {
    const s = say - at;
    return Math.abs(s) > 0.4 ? k : Math.max(k, how * Math.exp(-((s / (s < 0 ? 0.055 : 0.1)) ** 2)));
  }, 0);

/** Seconds since his first sample at the round's tick `t`; before all of it while he says nothing. */
export const sayAt = ({ t, from }: { t: number; from?: number }): number =>
  from === undefined ? -Infinity : (t - from) / TICK_HZ;

/** How much of his words is left at the tick `t`, 0 to 1: all until he is cut short. */
export const leftOf = ({ t, cut }: { t: number; cut?: number }): number =>
  cut === undefined ? 1 : 1 - ease(span((t - cut) / TICK_HZ, 0, DROPS));

/** secondsAt() of the leader `who`. */
export const strongAt = (at: number, who: Leader): number => secondsAt(at, WORDS[who].phrases);
