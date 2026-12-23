// The conquest's music (the user, 2026-12-16): each scene plays its own 8-bit theme (tracks.ts),
// crossfaded in about a second from the last; the same theme goes on through the scenes that share
// it; after a match the fanfare or the defeat plays once, then the scene's theme. The themes come
// in a chunk of their own (sfx/conquest/themes.ts), each rendered the first time it is wanted,
// after the scene has painted, and the likely next one while the page is idle. At the music's
// level of the game's mix, silent when the game's sound is muted; lowered under the pause menu.
import { LEVELS, MUSIC, gain } from '../../../src/client/sfx/audio';
import { savedMute } from '../../../src/client/sfx/mute';
import { MUSIC_RATE } from '../../../src/client/sfx/music';
import type { ThemeId } from '../../../src/client/sfx/conquest/ids';
import type { SceneCue } from './scene';
import { NEXT, aheadOf, loopOf, stingOf } from './tracks';

/** The crossfade's time constant (s): a theme is gone, or in, after about three of them. */
export const FADE = 0.3;
/** The music's share under the pause menu or a voice. */
export const DUCKED = 0.3;
/** The music's and the master's buses, in LEVELS' order (audio.ts). */
const BUS = 6;
const MASTER = 7;

/** The music's level as the game's mix sets it: 0 when the game's sound is muted. */
export const musicLevel = (): number =>
  savedMute() ? 0 : MUSIC * gain(LEVELS[BUS] + LEVELS[MASTER]);

/** A theme's samples, rendered once the page has painted the scene: from the lazy chunk. */
const renderLater = async (id: ThemeId): Promise<Float32Array> => {
  const { theme } = await import('../../../src/client/sfx/conquest/themes');
  await new Promise(r => setTimeout(r, 0));
  return theme(id);
};

/** Runs `f` while the page is idle, or soon where the browser cannot say. */
const idle = (f: () => void) =>
  typeof requestIdleCallback == 'function' ? requestIdleCallback(() => f()) : setTimeout(f, 300);

export interface ScoreOptions {
  context?: () => AudioContext;
  render?: (id: ThemeId) => Promise<Float32Array>;
  later?: (f: () => void) => void;
  level?: () => number;
}

/** What lowers the music: each lets it back up for itself only. */
export type Ducker = 'pause' | 'voice';

export interface Score {
  /** The scene on show (scene.ts); undefined stops the music: a match, the title page. */
  cue(cue: SceneCue | undefined): void;
  /** Lowers the music under the pause menu or a voice (true), back up (false) once neither holds it. */
  duck(on: boolean, by?: Ducker): void;
}

interface Playing {
  id: ThemeId;
  src: AudioBufferSourceNode;
  g: GainNode;
}

export const createScore = ({
  context = () => new AudioContext(),
  render = renderLater,
  later = idle,
  level = musicLevel,
}: ScoreOptions = {}): Score => {
  let ctx: AudioContext | undefined;
  let bus: GainNode | undefined;
  const buffers = new Map<ThemeId, Promise<AudioBuffer | undefined>>();
  /** The theme the scene loops, the loop playing, the sting playing or on its way. */
  let want: ThemeId | undefined;
  let loop: Playing | undefined;
  let sting: Playing | undefined;
  /** A sting on its way (being rendered): the loop waits for it. Bumped to drop one. */
  let waiting = false;
  let stingDue = 0;
  const duckers = new Set<Ducker>();

  const open = (): boolean => {
    if (!ctx) {
      try {
        ctx = context();
      } catch {
        return false;
      }
      bus = ctx.createGain();
      bus.gain.value = 0;
      bus.connect(ctx.destination);
      // A context made before a gesture on the page waits suspended: the next one wakes it.
      const wake = () => void ctx?.resume();
      addEventListener('pointerdown', wake, { once: true });
      addEventListener('keydown', wake, { once: true });
    }
    if (ctx.state == 'suspended') {
      void ctx.resume().catch(() => {});
    }
    return true;
  };
  const mixed = () => {
    if (ctx && bus) {
      bus.gain.setTargetAtTime(level() * (duckers.size ? DUCKED : 1), ctx.currentTime, 0.1);
    }
  };
  const get = (id: ThemeId): Promise<AudioBuffer | undefined> => {
    let b = buffers.get(id);
    if (!b) {
      b = render(id).then(
        s => {
          const out = ctx!.createBuffer(1, s.length, MUSIC_RATE);
          out.getChannelData(0).set(s);
          return out;
        },
        () => undefined,
      );
      buffers.set(id, b);
    }
    return b;
  };
  const start = (id: ThemeId, b: AudioBuffer, once: boolean): Playing => {
    const src = ctx!.createBufferSource();
    src.buffer = b;
    src.loop = !once;
    const g = ctx!.createGain();
    // A loop fades in; a sting starts on its first note.
    g.gain.value = once ? 1 : 0;
    src.connect(g).connect(bus!);
    src.start();
    if (!once) {
      g.gain.setTargetAtTime(1, ctx!.currentTime, FADE);
    }
    later(() => NEXT[id]?.forEach(n => void get(n)));
    return { id, src, g };
  };
  const fade = (p: Playing | undefined) => {
    if (p && ctx) {
      p.src.onended = null;
      p.g.gain.setTargetAtTime(0, ctx.currentTime, FADE);
      p.src.stop(ctx.currentTime + 6 * FADE);
    }
  };
  /** The loop the scene wants, crossfaded in once rendered; the one playing goes on until then. */
  const sing = () => {
    const id = want;
    if (loop?.id == id || sting || waiting) {
      return;
    }
    if (!id) {
      fade(loop);
      loop = undefined;
      return;
    }
    void get(id).then(b => {
      if (b && want == id && loop?.id != id && !sting && !waiting) {
        fade(loop);
        loop = start(id, b, false);
      }
    });
  };

  return {
    cue(cue) {
      want = loopOf(cue);
      const once = stingOf(cue);
      const ahead = aheadOf(cue);
      if (!cue) {
        stingDue++;
        waiting = false;
        fade(sting);
        sting = undefined;
      }
      if ((want || once || ahead) && !open()) {
        return;
      }
      mixed();
      if (ahead) {
        later(() => void get(ahead));
      }
      if (once) {
        const due = ++stingDue;
        fade(sting);
        sting = undefined;
        fade(loop);
        loop = undefined;
        waiting = true;
        void get(once).then(b => {
          if (due != stingDue) {
            return;
          }
          waiting = false;
          if (!b) {
            sing();
            return;
          }
          const s = (sting = start(once, b, true));
          s.src.onended = () => {
            if (sting == s) {
              sting = undefined;
              sing();
            }
          };
        });
        if (want) {
          void get(want);
        }
        return;
      }
      sing();
    },
    duck(on, by = 'pause') {
      duckers[on ? 'add' : 'delete'](by);
      mixed();
    },
  };
};
