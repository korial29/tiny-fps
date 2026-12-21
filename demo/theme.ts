// The menus' theme on the title page too (the user, 2026-11-30): the game's own (sfx/anthem.ts),
// at the music's level of the game's mix, silent when the game's sound is muted. A browser lets
// sound start only after a gesture on the page: the theme starts on the first click or key.
import { DUCK, LEVELS, gain } from '../src/client/sfx/audio';
import { savedMute } from '../src/client/sfx/mute';
import { anthem } from '../src/client/sfx/anthem';
import { MUSIC_RATE } from '../src/client/sfx/music';

/** The music's share of the master, as audio.ts mixes it. */
const MUSIC = 0.5;
/** The fade's time constant (s): out when the game starts, in on the way back to the title. */
const FADE = 0.3;

export interface Theme {
  /** Plays the theme (true) or fades it out (false). */
  on(play: boolean): void;
  /** Holds the theme silent (true) while the conquest plays its own music, lets it back (false). */
  hold(on: boolean): void;
  /** Lowers the theme under a voice (true), back up (false). */
  duck(on: boolean): void;
}

export const createTheme = (page: EventTarget): Theme => {
  let ctx: AudioContext | undefined;
  let bus: GainNode | undefined;
  let want = true;
  let held = false;
  let ducked = false;
  const level = () =>
    want && !held && !savedMute() ? MUSIC * gain(LEVELS[6]) * (ducked ? DUCK : 1) : 0;
  /** Fades to the level; a silent theme's context sleeps once faded out. */
  const apply = () => {
    if (ctx && bus) {
      const audible = level() > 0;
      if (audible) {
        void ctx.resume();
      }
      bus.gain.setTargetAtTime(level(), ctx.currentTime, FADE);
      if (!audible) {
        setTimeout(() => !(level() > 0) && void ctx?.suspend(), FADE * 5000);
      }
    }
  };
  const start = () => {
    if (ctx) {
      // A context made before the browser allowed sound waits suspended: a later gesture wakes it.
      if (ctx.state == 'suspended' && level() > 0) {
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
    apply();
  };
  for (const e of ['pointerdown', 'keydown']) {
    page.addEventListener(e, () => want && start(), { passive: true });
  }
  return {
    // The game has its own AudioContext, and so has the conquest's music: this one sleeps then.
    on(play) {
      want = play;
      apply();
    },
    hold(on) {
      held = on;
      apply();
    },
    duck(on) {
      ducked = on;
      apply();
    },
  };
};
