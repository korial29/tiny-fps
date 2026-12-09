// The own gun kill's feedback (2026-12-09): the host's frag message, not the snapshot's hit
// count, tells that a shot put the foe down. A kill marker on the crosshair and SOUND.KILL, so a
// kill reads apart from a plain hit, and a hit-stop of the drawn clock only (GUN_STOP). The
// blades, fists and claws have their own (melee/index.ts).
import { FRAG } from '../../shared/protocol/text';
import type { Audio } from '../sfx/audio';
import type { Hud } from '../hud/types';
import { SOUND } from '../sfx/sounds';
import { GUN_STOP } from './constants';

/** The frags a gun makes: the pistols and the laser rifle, the rail gun, the flak shotgun, the rocket launcher. */
export const GUN_FRAGS: readonly number[] = [FRAG.GUN, FRAG.RAIL, FRAG.FLAK, FRAG.ROCKET];

/** Whether the frag `by` put `who` down `how` (FRAG) is a gun kill of the own player `you`. */
export const gunKill = (by: number, who: number, how: number, you: number): boolean =>
  by == you && who != you && GUN_FRAGS.includes(how);

/** Plays the own gun kill's feedback for a frag told, when it is one; true when it was. */
export const killFeedback = (
  hud: Pick<Hud, 'hit'>,
  audio: Pick<Audio, 'play'>,
  m: { by: number; who: number; how: number },
  you: number,
  /** Stands the drawn clock still that many seconds (Melee.hold): never the steps. */
  stop?: (seconds: number) => void,
): boolean => {
  if (!gunKill(m.by, m.who, m.how, you)) {
    return false;
  }
  hud.hit(true);
  audio.play(SOUND.KILL);
  stop?.(GUN_STOP);
  return true;
};
