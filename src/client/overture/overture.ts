// The menus' theme before the match (the user, 2026-11-30): it starts when the game's page shows,
// plays on over the character screen and the map's loading, and goes when the player is in the
// game. The match's own sound (audio.ts) is made with the scene, after Start: too late for those
// screens. One context of its own, closed once it has faded out.
import { LEVELS, MUSIC, gain } from '../sfx/audio';
import { savedMute } from '../sfx/mute';
import { MUSIC_RATE } from '../sfx/music';
import { anthem } from '../sfx/anthem';

export interface Overture {
  /** Still playing: the match's sound keeps quiet meanwhile (Audio.hold()). */
  readonly live: boolean;
  /** Follows the game's mute. */
  mute(on: boolean): void;
  /** Fades the theme out and closes its context, for good. */
  stop(): void;
}

const GESTURES = ['pointerdown', 'keydown', 'click'];
/** The fade out's time constant, the crossfade's between the theme and a map's music (audio.ts). */
const FADE = 0.4;

/** Starts the theme at once; none when the browser has no Web Audio. */
export const createOverture = (theme = anthem): Overture | undefined => {
  let ctx: AudioContext;
  try {
    ctx = new AudioContext();
  } catch {
    return;
  }
  // The music bus under the master (LEVELS[7]), as the game's own sounds.
  const level = MUSIC * gain(LEVELS[6]) * gain(LEVELS[7]);
  const out = ctx.createGain();
  out.gain.value = savedMute() ? 0 : level;
  out.connect(ctx.destination);
  // A browser lets a page sound once it has had a gesture: at once after the click that opened
  // the game (the demo's Play), on the first click or key otherwise.
  const wake = () => void ctx.resume().catch(() => {});
  GESTURES.forEach(e => document.addEventListener(e, wake, true));
  wake();
  // Rendered after the screen's first paint: the synthesis holds the main thread a moment.
  const timer = setTimeout(() => {
    const samples = theme();
    const b = ctx.createBuffer(1, samples.length, MUSIC_RATE);
    b.getChannelData(0).set(samples);
    const src = ctx.createBufferSource();
    src.buffer = b;
    src.loop = true;
    src.connect(out);
    src.start();
  });
  const o: Overture = {
    live: true,
    mute(on) {
      out.gain.setTargetAtTime(on ? 0 : level, ctx.currentTime, 0.05);
    },
    stop() {
      if (!o.live) {
        return;
      }
      (o as { live: boolean }).live = false;
      clearTimeout(timer);
      GESTURES.forEach(e => document.removeEventListener(e, wake, true));
      out.gain.setTargetAtTime(0, ctx.currentTime, FADE);
      setTimeout(() => ctx.close(), FADE * 5000);
    },
  };
  return o;
};
