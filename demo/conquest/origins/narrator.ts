// The narrator of the faction pick (the user, 2026-12-21): a woman reads the home world's
// presentation, the text typed in step with her. The picked faction's reading comes in a chunk of
// its own while the pick plays; without sound, or before it is in, the text types by itself.
import { LEVELS, SPEECH, gain } from '../../../src/client/sfx/audio';
import type { Sprite } from '../../../src/client/sfx/audio';
import { decode } from '../../../src/client/sfx/decode';
import { savedMute } from '../../../src/client/sfx/mute';
import type { Pace } from '../cinema/stage';
import { shownAt } from './reading';
import { CUES } from './voice/cues';

export type Reading = keyof typeof CUES;

/** The readings, Opus first, then MP3 where the browser cannot decode it. */
const READINGS: Readonly<Record<Reading, Sprite>> = {
  terran: [
    () => import('./voice/terran-opus').then(m => m.default),
    () => import('./voice/terran-mp3').then(m => m.default),
  ],
  hyoko: [
    () => import('./voice/hyoko-opus').then(m => m.default),
    () => import('./voice/hyoko-mp3').then(m => m.default),
  ],
  krigare: [
    () => import('./voice/krigare-opus').then(m => m.default),
    () => import('./voice/krigare-mp3').then(m => m.default),
  ],
};

/** dB over the announcer's level: the readings are made at -20 LUFS, his lines at about -15.5. */
const LIFT = 4.5;
/** Seconds after the world is in place past which a reading still loading is dropped. */
export const LATE = 3;
/** Seconds the sound may stand still before the text goes on without it. */
const STALL = 0.5;
/** The time constant (s) of the fade that cuts a reading, and of the ones round a pause. */
const CUT = 0.05;
/** The voices' bus and the master, in LEVELS' order. */
const VOICES = 0;
const MASTER = 7;

/** The narrator's gain: the announcer's level, or 0 when the game's sound is muted. */
export const voiceLevel = (): number =>
  savedMute() ? 0 : SPEECH * gain(LEVELS[VOICES] + LEVELS[MASTER] + LIFT);

export interface NarratorOptions {
  /** Lowers the music under the reading (true), back up (false). */
  duck?(on: boolean): void;
  context?: () => AudioContext;
  take?: (ctx: AudioContext, id: Reading) => Promise<AudioBuffer | undefined>;
  level?: () => number;
}

export interface Narrator {
  /** Fetches and decodes a reading: on the pick's gesture, which lets the sound start. */
  load(id: Reading): void;
  /** Reads it now, or as soon as it is in; in place of the last. */
  read(id: Reading): void;
  /** Where the reading asks the text to be (stage.ts say()). */
  pace(): Pace;
  /** The pause menu: silent (true), then on from the same word (false). */
  hold(on: boolean): void;
  /** Cuts the reading with a short fade. */
  stop(): void;
  destroy(): void;
}

export const createNarrator = ({
  duck = () => {},
  context = () => new AudioContext(),
  take = (ctx, id) => decode(ctx, READINGS[id]),
  level = voiceLevel,
}: NarratorOptions = {}): Narrator => {
  let ctx: AudioContext | undefined;
  const loading = new Map<Reading, Promise<void>>();
  const ready = new Map<Reading, AudioBuffer>();
  /** The reading under way: `from` seconds of it said at the context's time `at`. */
  let now: { id: Reading; from: number; at: number; along: boolean } | undefined;
  let playing: { src: AudioBufferSourceNode; g: GainNode } | undefined;
  /** The characters a reading said to its end leaves on screen. */
  let told = 0;
  let held = false;
  /** Bumped at each read and stop: a reading that comes in after it is not played. */
  let turn = 0;
  /** The context's time when last looked at, and the page's (ms) when it last moved. */
  let seen = -1;
  let moved = 0;

  const elapsed = () =>
    now!.from + (playing ? Math.max(0, ctx!.currentTime - now!.at - (ctx!.outputLatency || 0)) : 0);

  const play = () => {
    const buffer = ready.get(now!.id)!;
    const src = ctx!.createBufferSource();
    src.buffer = buffer;
    const g = ctx!.createGain();
    // From its first word as recorded; from the middle, faded in.
    g.gain.value = now!.from ? 0 : level();
    if (now!.from) {
      g.gain.setTargetAtTime(level(), ctx!.currentTime, CUT);
    }
    src.connect(g).connect(ctx!.destination);
    src.onended = () => {
      told = now!.along ? 0 : shownAt(CUES[now!.id], Infinity);
      now = playing = undefined;
      duck(false);
    };
    now!.at = ctx!.currentTime;
    src.start(0, now!.from);
    playing = { src, g };
    seen = -1;
  };
  const silence = () => {
    if (playing) {
      playing.src.onended = null;
      playing.g.gain.setTargetAtTime(0, ctx!.currentTime, CUT);
      playing.src.stop(ctx!.currentTime + 5 * CUT);
      playing = undefined;
    }
  };
  /** `along`: the text has begun without it. */
  const begin = (id: Reading, along: boolean) => {
    now = { id, from: 0, at: 0, along };
    duck(true);
    if (!held) {
      play();
    }
  };
  const stop = () => {
    turn++;
    told = 0;
    silence();
    if (now) {
      now = undefined;
      duck(false);
    }
  };

  return {
    load(id) {
      if (!level()) {
        return;
      }
      try {
        ctx ??= context();
      } catch {
        return;
      }
      const c = ctx;
      void c.resume().catch(() => {});
      if (!loading.has(id)) {
        loading.set(
          id,
          take(c, id).then(
            // A file that did not come is asked for again at the next pick.
            b => void (b ? ready.set(id, b) : loading.delete(id)),
            () => void loading.delete(id),
          ),
        );
      }
    },
    read(id) {
      stop();
      const c = ctx;
      if (!c || !level()) {
        return;
      }
      if (ready.has(id) && c.state == 'running') {
        begin(id, false);
        return;
      }
      const mine = turn;
      const asked = performance.now();
      void Promise.all([loading.get(id), c.resume()]).then(
        () => {
          if (mine == turn && ready.has(id) && performance.now() - asked < LATE * 1000) {
            begin(id, true);
          }
        },
        () => {},
      );
    },
    pace() {
      if (now && playing) {
        const t = performance.now();
        if (ctx!.currentTime != seen) {
          seen = ctx!.currentTime;
          moved = t;
        } else if (t - moved > STALL * 1000) {
          stop();
        }
      }
      if (!now) {
        return { to: told, by: 'typist' };
      }
      return now.along
        ? { to: 0, by: 'typist', silent: true }
        : { to: shownAt(CUES[now.id], elapsed()), by: 'voice' };
    },
    hold(on) {
      if (on == held) {
        return;
      }
      if (on && now) {
        now.from = elapsed();
        silence();
      }
      held = on;
      if (!on && now) {
        play();
      }
    },
    stop,
    destroy() {
      stop();
      const c = ctx;
      ctx = undefined;
      // Once the fade is over.
      setTimeout(() => void c?.close().catch(() => {}), 10_000 * CUT);
    },
  };
};
