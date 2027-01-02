// The leader on the round's first barge (docs/ASSAULT.md "The leader's words"; the user, 2026-12-31): his own side's words to the
// troops, one sprite a faction (scripts/leaders.py), over the storm and the engine: in the voice of his briefings, but for the
// marine's, a recording the user supplied (2027-01-02). A chunk of its own, fetched with the faction's sprite once the own player's
// class is known on the landing (play/net.ts), never in the main bundle.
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
 * Each leader's `level`, dB over the voices' bus, and what the storm, the engines, a burst in the water or a knock of the hull lose
 * while he speaks, `under`, dB: they make way for his whole voice, which is not thinned to pierce them (the user, 2026-12-31). The
 * mix's peak with a burst stays under the limiter's threshold (sfx/limiter.ts), which so never colours him.
 * The marine's was "too loud against the war" (the user, 2027-01-01): he sits in it now, about level with what is left instead of 7 dB
 * over it, and a speech recogniser still has each of his words on the three lanes. The Krigare, lower and rougher, loses words there.
 */
export const MIX: Readonly<Record<Leader, { level: number; under: number }>> = {
  terran: { level: 14, under: -6 },
  krigare: { level: 18, under: -8 },
  hyoko: { level: 18, under: -8 },
};
/** Metres a placed sound is at its level within (audio.ts NEAR). */
const NEAR = 2;

export interface Chief {
  readonly faction: Leader;
  /** How long he speaks, seconds. */
  readonly secs: number;
  /** When each phrase starts and ends, seconds since say(): his gestures and his mouth go by them. */
  readonly phrases: readonly (readonly [from: number, to: number])[];
  /** What the storm, the engines, a burst or a knock of the hull is played down by while he speaks, dB (MIX). */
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
  const { level, under } = MIX[faction];
  return {
    faction,
    secs,
    phrases,
    under,
    ready: audio.load(sprite),
    say(at, eye) {
      const d = Math.hypot(at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]);
      return audio.line(sprite, [0, secs], at, level + 20 * Math.log10(Math.max(d, NEAR) / NEAR));
    },
  };
};
