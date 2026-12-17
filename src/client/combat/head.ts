// The own headshot's feedback (the user, 2026-12-09): the host's {t: 'head'}, sent to the shooter
// alone before any frag the hit makes, shows the crosshair's amber marker and plays SOUND.HEAD_HIT
// over the snapshot's plain HIT. A kill told after it shows the kill's marker over it.
import type { Audio } from '../sfx/audio';
import type { Hud } from '../hud/types';
import { SOUND } from '../sfx/sounds';

/** Plays the own headshot's feedback. */
export const headFeedback = (hud: Pick<Hud, 'hit'>, audio: Pick<Audio, 'play'>) => {
  hud.hit(false, true);
  audio.play(SOUND.HEAD_HIT);
};
