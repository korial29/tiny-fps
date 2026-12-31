// The katana's guard met by a cut, or the sabre's shield by a shot, seen and heard (the user, 2026-12-26; shared/gun/guard.ts).
import type { ServerText } from '../../shared/protocol/text';
import { INTERP_DELAY } from '../../shared/constants/core';
import type { Vec3 } from '../mesh';
import type { Body } from '../body/types';
import { isGuard } from '../guards/state';
import type { Renderer } from '../render/types';
import { SOUND } from '../sfx/sounds';
import type { createAudio } from '../sfx/audio';
import type { Sabre } from '../sfx/sabre/index';
import { FEND_DB, PARRY_DB } from './constants';

/** The blocks heard so far: each the other take than the last. */
let takes = 0;

/** The blade of `m.who` takes the cut or beats it aside (katana/ward/) and rings, where he stands (`at`; the own player's, in his ears). */
export const fended = (
  m: Extract<ServerText, { t: 'fend' }>,
  you: number,
  at: Vec3 | undefined,
  to: {
    audio: Pick<ReturnType<typeof createAudio>, 'play'>;
    body: Pick<Body, 'parried' | 'blocked'>;
    rd?: Pick<Renderer, 'parried' | 'blocked'>;
    /** The sounds of the marine's sabre and shield, if they are what `m.who` has (gladius/heard.ts). */
    sabre?: Sabre;
  },
): void => {
  const own = m.who === you;
  const met = m.parry ? 'parry' : 'block';
  const heard = own ? undefined : at;
  // A guard's halberd has its own steel on it, whoever strikes, heavier, in place of the katana's (sfx/halberd/).
  const pole = !m.shot && [m.by, m.who].some(isGuard);
  if (to.sabre && m.shot) {
    to.sabre.shot(!!m.parry, heard);
  } else if (to.sabre && !pole) {
    to.sabre.met(met, heard);
  } else {
    const [parried, stopped] = pole
      ? [SOUND.HALBERD_PARRIED, SOUND.HALBERD_BLOCK_A]
      : [SOUND.KATANA_PARRIED, SOUND.KATANA_BLOCK_A];
    to.audio.play(
      m.parry ? parried : stopped + (takes++ % 2),
      heard,
      m.parry ? FEND_DB.parry : FEND_DB.block,
    );
  }
  if (own) {
    to.body.parried(met);
  } else {
    to.rd?.parried(m.who, INTERP_DELAY / 1000, met);
  }
  // Blocked, unless it was his shot, the blade of `m.by` stops on it; parried, his stumble tells it (katana/ward/state.ts).
  if (m.parry || m.shot) {
    return;
  }
  if (m.by === you) {
    to.body.blocked();
  } else {
    to.rd?.blocked(m.by);
  }
};

/** The ball `id` struck back by a blade, at `at` (none for the own player): it rings, or the marine's shield throws it. */
export const struckBack = (
  id: number,
  at: Vec3 | undefined,
  audio: Pick<ReturnType<typeof createAudio>, 'play'>,
  sabre?: Sabre,
): void => {
  if (sabre) {
    sabre.shot(true, at);
    return;
  }
  audio.play(SOUND.KATANA_PARRY, at, PARRY_DB.ring, 0.95 + 0.1 * ((id * 0.618) % 1));
  audio.play(SOUND.ZAP, at, PARRY_DB.zap, 1.3);
};
