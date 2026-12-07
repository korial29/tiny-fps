// The menus' theme on the title page too (the user, 2026-11-30): the game's own (sfx/anthem.ts),
// at the music's level of the game's mix, silent when the game's sound is muted. A browser lets
// sound start only after a gesture on the page: the theme starts on the first click or key.
import { LEVELS, gain, savedMute } from '../src/client/sfx/audio';
import { anthem } from '../src/client/sfx/anthem';
import { MUSIC_RATE } from '../src/client/sfx/music';

/** The music's share of the master, as audio.ts mixes it. */
const MUSIC = 0.5;
/** The fade's time constant (s): out when the game starts, in on the way back to the title. */
const FADE = 0.3;

export interface Theme {
  /** Plays the theme (true) or fades it out (false). */
  on(play: boolean): void;
}

export const createTheme = (page: EventTarget): Theme => {
  let ctx: AudioContext | undefined;
  let bus: GainNode | undefined;
  let want = true;
  const level = () => (want && !savedMute() ? MUSIC * gain(LEVELS[6]) : 0);
  const start = () => {
    if (ctx) {
      // A context made before the browser allowed sound waits suspended: a later gesture wakes it.
      if (ctx.state == 'suspended') {
        void ctx.resume();
      }
      return;
    }
    try {
      ctx = new AudioContext();
    } catch {
      return;
    }
    const samples = anthem();
    const b = ctx.createBuffer(1, samples.length, MUSIC_RATE);
    b.getChannelData(0).set(samples);
    const src = ctx.createBufferSource();
    src.buffer = b;
    src.loop = true;
    bus = ctx.createGain();
    bus.gain.value = 0;
    src.connect(bus).connect(ctx.destination);
    src.start();
    bus.gain.setTargetAtTime(level(), ctx.currentTime, FADE);
  };
  for (const e of ['pointerdown', 'keydown']) {
    page.addEventListener(e, () => want && start(), { passive: true });
  }
  return {
    on(play) {
      want = play;
      if (ctx && bus) {
        // The game has its own AudioContext: this one sleeps while it plays.
        if (play) {
          void ctx.resume();
        }
        bus.gain.setTargetAtTime(level(), ctx.currentTime, FADE);
        if (!play) {
          setTimeout(() => !want && void ctx?.suspend(), FADE * 5000);
        }
      }
    },
  };
};
