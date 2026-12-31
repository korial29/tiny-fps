// The katana's guard met by a cut, or the sabre's shield by a shot, seen and heard (the user, 2026-12-26; shared/gun/guard.ts).
import type { ServerText } from '../../shared/protocol/text';
import { INTERP_DELAY } from '../../shared/constants/core';
import type { Vec3 } from '../mesh';
import type { Body } from '../body/types';
import { isGuard } from '../guards/state';
import type { Renderer } from '../render/types';
import { SOUND } from '../sfx/sounds';
import type { createAudio } from '../sfx/audio';
import { FEND_DB } from './constants';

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
  },
): void => {
  const own = m.who === you;
  const met = m.parry ? 'parry' : 'block';
  // A guard's halberd has its own steel on it, whoever strikes, heavier, in place of the katana's (sfx/halberd/).
  const [parried, stopped] =
    !m.shot && [m.by, m.who].some(isGuard)
      ? [SOUND.HALBERD_PARRIED, SOUND.HALBERD_BLOCK_A]
      : [SOUND.KATANA_PARRIED, SOUND.KATANA_BLOCK_A];
  to.audio.play(
    m.parry ? parried : stopped + (takes++ % 2),
    own ? undefined : at,
    m.parry ? FEND_DB.parry : FEND_DB.block,
  );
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
