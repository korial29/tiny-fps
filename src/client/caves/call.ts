// His own side's call to the ship (docs/CAVES.md "The way out"; the user, 2026-12-29): once a match, on the
// radio's screen the killer camera's words come on (hud/comm.ts), as he steps into the daylight.
import type { CavesWire } from '../../shared/caves/state';
import { pixelsOf } from '../hud/comm';
import type { Hud } from '../hud/types';
import type { RadioCall } from '../play/types';
import type { Audio } from '../sfx/audio';

/** How long the screen stays without a voice, seconds: his words read twice. */
export const CALL_SECS = 6;

/** What the call goes out on. */
export interface Line {
  hud: Pick<Hud, 'comm' | 'hush'>;
  audio: Pick<Audio, 'load' | 'radio'>;
}

/** Sees each frame's caves and calls when the host does; one that was made before the page joined is not said again; none goes on once he is `aboard`. */
export const createCall = (
  { who, words, face, voice }: RadioCall,
  { hud, audio }: Line,
  drawn?: () => CanvasImageSource | undefined,
) => {
  let his: CanvasImageSource | undefined;
  face?.then(
    got => {
      // Its pixels read as the match loads, not in the frame of the call.
      pixelsOf(got);
      his = got;
    },
    () => {},
  );
  if (voice) {
    void audio.load(voice.sprite);
  }
  let had = true;
  let gone = false;
  return (now: CavesWire | undefined, aboard = false) => {
    if (!now) {
      return;
    }
    if (now.called && !had) {
      hud.comm(who, 0, voice?.clip[1] ?? CALL_SECS, his ?? drawn?.(), words);
      if (voice) {
        audio.radio(voice.sprite, voice.clip);
      }
    }
    had = now.called;
    if (aboard && !gone) {
      gone = true;
      hud.hush();
    }
  };
};
