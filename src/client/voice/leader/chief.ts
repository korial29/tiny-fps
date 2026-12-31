// The leader on the round's first barge (docs/ASSAULT.md "The leader's words"; the user, 2026-12-31): his own side's words to the
// troops, one sprite a faction (scripts/leaders.py), shouted over the storm and the engine. A chunk of its own, fetched with
// the faction's sprite once the own player's class is known on the landing (play/net.ts), never in the main bundle.
import { ROLE } from '../../../shared/kit';
import type { Vec3 } from '../../mesh';
import type { Audio, Sprite } from '../../sfx/audio';
import { WORDS } from './words';

/** The factions, as the conquest names them. */
export type Leader = keyof typeof WORDS;

/** Opus first, and one key a faction, so the game decodes it once. */
const SPRITES: Readonly<Record<Leader, Sprite>> = {
  terran: [
    () => import('./terran-leader-opus').then(m => m.default),
    () => import('./terran-leader-mp3').then(m => m.default),
  ],
  krigare: [
    () => import('./krigare-leader-opus').then(m => m.default),
    () => import('./krigare-leader-mp3').then(m => m.default),
  ],
  hyoko: [
    () => import('./hyoko-leader-opus').then(m => m.default),
    () => import('./hyoko-leader-mp3').then(m => m.default),
  ],
};

/** The leader of the class `role` (ROLE): none for the xeno, whom no faction sends. */
export const leaderOf = (role: number): Leader | undefined =>
  role === ROLE.HUNTER
    ? 'krigare'
    : role === ROLE.NINJA
      ? 'hyoko'
      : role === ROLE.XENO
        ? undefined
        : 'terran';

/**
 * His level, dB over the voices' bus: over the engine and the rain on the deck, and still told apart under a burst taken down by
 * BURST_UNDER.
 */
export const LEADER_DB = 13;
/** Metres a placed sound is at its level within (audio.ts NEAR). */
const NEAR = 2;
/** What a burst in the water (SOUND.STORM_BURST_A on) or a knock of the hull loses while he speaks, dB. */
const BURST_UNDER = -8;

export interface Chief {
  readonly faction: Leader;
  /** How long he speaks, seconds. */
  readonly secs: number;
  /** When each phrase starts and ends, seconds since say(): his gestures and his mouth go by them. */
  readonly phrases: readonly (readonly [from: number, to: number])[];
  /** What a burst or a knock of the hull is played down by while he speaks, dB (BURST_UNDER). */
  readonly under: number;
  /** His words fetched and decoded: say() is silent before. */
  readonly ready: Promise<unknown> | void;
  /**
   * Says them once, from his mouth `at`, as loud for the last row as for the first (`eye`). Returns what cuts him short; nothing,
   * and silent, when they are not decoded or the sound is not started.
   */
  say(at: Vec3, eye: Vec3): (() => void) | undefined;
}

export const createChief = (audio: Pick<Audio, 'load' | 'line'>, faction: Leader): Chief => {
  const { secs, phrases } = WORDS[faction];
  const sprite = SPRITES[faction];
  return {
    faction,
    secs,
    phrases,
    under: BURST_UNDER,
    ready: audio.load(sprite),
    say(at, eye) {
      const d = Math.hypot(at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]);
      return audio.line(
        sprite,
        [0, secs],
        at,
        LEADER_DB + 20 * Math.log10(Math.max(d, NEAR) / NEAR),
      );
    },
  };
};
