// The players' own voices (voice/cast.ts): the taunt a player throws at the one he just fragged (an
// ally's over the radio, wherever he is, and so is the one of the enemy who fragged the own player).
// Not the cry of one going down: that is the synth's (sfx.ts, scream()). Each player has a voice of
// his body's, by his id (a ninja's in Japanese), the same on every screen, and so are the lines he
// picks.
import { FRAG } from '../../shared/protocol/text';
import { type Audio, MIMIC } from '../sfx/audio';
import type { Vec3 } from '../mesh';
import { SOUND } from '../sfx/sounds';
import { secondsOf } from '../sfx/render';
import { CAST, KIND, LINES, NINJA, VOICES } from '../voice/cast';

/** Seconds from a frag to its taunt: the victim's cry first. */
export const TAUNT_DELAY = 0.6;
/** Seconds from an own frag to its taunt when the announcer has a line for it: after the line. */
export const TAUNT_LATE = 1.3;
/** Seconds a player keeps quiet after a taunt: a quick run of frags gets one. */
export const TAUNT_GAP = 4;
/** Metres over the feet a player's voice comes from. */
const MOUTH = 1.6;

/** The voice of player `id` in a build (BODY): one of the man's or one of the woman's, a ninja's own. */
export const speakerOf = (id: number, body = 0, ninja = false): number =>
  ninja ? NINJA + body : (body ? VOICES : 0) + (id % VOICES);

/** A player's speed of speech, a little off the next's by his id, so that two in a voice differ. */
export const paceOf = (id: number): number => 0.95 + 0.1 * ((id * 0.618) % 1);

/** Clip `k` of a kind, wrapped round its lines. */
const pick = ([a, b]: readonly [number, number], k: number) => a + (k % (b - a));

/**
 * The clip (CAST) of what `speaker` says after his `n`th frag made `how` (FRAG): a word of his own
 * for the fists and the katana, else one of the taunts, a new one each frag.
 */
export const tauntOf = (speaker: number, how: number, n: number): number =>
  speaker * LINES +
  pick(
    how == FRAG.FIST ? KIND.FISTS : how == FRAG.BLADE ? KIND.BLADE : KIND.TAUNT,
    speaker * 3 + n * 7,
  );

/**
 * What a Hunter says after his `n`th frag, in turn (the user, 2026-11-24: sounds and radio voices
 * of his own): -1 the victim's own voice mimicked (a taunt of his, as the Predator says back what
 * he heard), else a sound of his. A victim with no voice (a xenomorph, a Hunter) gets the next.
 */
export const HUNTER_CALLS = [-1, SOUND.HUNTER_CLICKS, SOUND.HUNTER_TAUNT, -1, SOUND.HUNTER_GROWL];

/** The seconds a Hunter's mimicry of clip `clip` lasts at `pace` (audio.ts, speak()). */
export const mimicSeconds = (clip: number, pace: number): number =>
  (CAST[clip][1] + MIMIC.times * MIMIC.stutter) / (pace * MIMIC.rate);

/** A line over the radio that began: who says it, and its seconds. */
export interface Said {
  by: number;
  s: number;
}

export interface Taunts {
  /**
   * The host's frag message `m` at `now` (s), told to the own player `me`: its author taunts
   * `wait` s later, unless he taunted less than TAUNT_GAP s before.
   */
  frag(
    m: { by: number; who: number; how: number; n: number },
    me: number,
    now: number,
    wait?: number,
  ): void;
  /**
   * Says the taunts due at `now` (s): the own centred, an ally's and the one aimed at the own
   * player over the radio wherever their author is, any other enemy's from where `where` draws him
   * (feet), unheard when it does not draw him; a xenomorph roars in their place. Returns the
   * radio's lines that began.
   */
  frame(now: number, where: (id: number) => Vec3 | undefined): Said[];
}

export const createTaunts = (
  audio: Pick<Audio, 'speak'> & Partial<Pick<Audio, 'play'>>,
  /** A player's voice from the roster (speakerOf()). */
  speaker: (id: number) => number,
  /** A player's team from the roster. */
  team: (id: number) => number | undefined = () => undefined,
  /** Whether a player is a xenomorph: it roars (ROAR), with no words, over the radio all the same. */
  beast: (id: number) => boolean = () => false,
  /** Whether a player is a Hunter: its original click-call plays as a radio taunt. */
  hunter: (id: number) => boolean = () => false,
): Taunts => {
  /**
   * The taunts waiting: when, who says it, the clip, and whether the own player hears it close
   * (his own) or over the radio (an ally's, or aimed at him).
   */
  const due: {
    t: number;
    by: number;
    clip: number;
    /** The sound in place of a clip (clip -1): a xenomorph's roar, a Hunter's call. */
    sound: number;
    /** The clip is a Hunter's mimicry of his victim's voice. */
    mimic: boolean;
    close: boolean;
    radio: boolean;
  }[] = [];
  /** When each player last taunted. */
  const last = new Map<number, number>();
  return {
    frag(m, me, now, wait = TAUNT_DELAY) {
      if (now - (last.get(m.by) ?? -Infinity) < TAUNT_GAP) {
        return;
      }
      last.set(m.by, now);
      let clip = beast(m.by) || hunter(m.by) ? -1 : tauntOf(speaker(m.by), m.how, m.n);
      let sound: number = SOUND.ROAR;
      let mimic = false;
      if (hunter(m.by)) {
        const voiced = !beast(m.who) && !hunter(m.who);
        const n = m.n % HUNTER_CALLS.length;
        const call = HUNTER_CALLS[n] < 0 && !voiced ? HUNTER_CALLS[n + 1] : HUNTER_CALLS[n];
        mimic = call < 0;
        clip = mimic ? tauntOf(speaker(m.who), FRAG.GUN, m.n) : -1;
        sound = call;
      }
      const close = m.by == me;
      const radio =
        !close && (m.who == me || (team(m.by) !== undefined && team(m.by) === team(me)));
      due.push({ t: now + wait, by: m.by, clip, sound, mimic, close, radio });
    },
    frame(now, where) {
      const said: Said[] = [];
      for (let i = due.length; i--;) {
        const d = due[i];
        if (now < d.t) {
          continue;
        }
        due.splice(i, 1);
        const p = d.close || d.radio ? undefined : where(d.by);
        const pace = paceOf(d.by);
        if (d.clip < 0) {
          const sound = d.sound;
          if (d.radio && audio.play) {
            audio.play(sound, undefined, -3.1, paceOf(d.by), true);
            said.push({ by: d.by, s: secondsOf(sound) / paceOf(d.by) });
          } else if (d.close || p) {
            audio.play?.(sound, p, p ? 0 : -3.1, paceOf(d.by));
          }
        } else if (d.mimic) {
          if (d.radio) {
            if (audio.speak(d.clip, undefined, -3.1, pace, true, true)) {
              said.push({ by: d.by, s: mimicSeconds(d.clip, pace) });
            }
          } else if (d.close || p) {
            audio.speak(d.clip, p && [p[0], p[1] + MOUTH, p[2]], p ? 0 : -2.5, pace, false, true);
          }
        } else if (d.close) {
          audio.speak(d.clip, undefined, -2.5, paceOf(d.by));
        } else if (d.radio) {
          if (audio.speak(d.clip, undefined, -3.1, paceOf(d.by), true)) {
            said.push({ by: d.by, s: CAST[d.clip][1] / paceOf(d.by) });
          }
        } else if (p) {
          audio.speak(d.clip, [p[0], p[1] + MOUTH, p[2]], 0, paceOf(d.by));
        }
      }
      return said;
    },
  };
};
