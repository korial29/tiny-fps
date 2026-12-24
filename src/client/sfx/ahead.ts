// What createAudio() (audio.ts) renders before the first gesture: the layers, the map's ambience,
// the theme and the map's music. In the page's idle time from the start, behind a match's loading
// bar (Audio.ahead()), and what is left of the layers and the ambience on unlock().
import { MUSIC_RATE } from './music';
import type { Air } from './air';
import { createPace } from './pace';
import { BANKED, LOOPED, render } from './render';
import type { Voice } from './synth';
import { seam } from './voices';

type Song = () => Float32Array;

export interface Ahead {
  /** The layers rendered ahead, given to the sounds on unlock(). */
  ready: AudioBuffer[];
  /** The ambience's beds, then its cry last. */
  airs: AudioBuffer[];
  /** The music rendered ahead, until sing() takes it. */
  tunes: Map<Song, Float32Array>;
  /** Each piece left, a step: nothing for one already rendered. */
  steps(): (() => void)[];
  /** Renders all that is left but the music. */
  finish(): void;
}

export const createAhead = (
  layers: Voice[][],
  theme: Song,
  song: Song,
  air: Air | undefined,
  buffer: (samples: Float32Array, rate?: number) => AudioBuffer,
  /** The sound is unlocked: nothing more ahead. */
  started: () => boolean,
  /** Another plays instead of the map's music (Audio.stage()): the boss fight's never plays it. */
  staged: () => boolean,
): Ahead => {
  const tunes = new Map<Song, Float32Array>();
  const ready: AudioBuffer[] = [];
  const airs: AudioBuffer[] = [];
  /** The layers rendered so far, in order. */
  let rendered = 0;
  const pace = createPace(layers);
  const renderNext = () => {
    const id = rendered++;
    // bank() brings it, and may have already.
    if (!BANKED.includes(id)) {
      const s = pace.time(id, () => render(id, layers));
      ready[id] = buffer(LOOPED.includes(id) ? seam(s) : s);
    }
  };
  const music = () => (staged() ? [theme] : [theme, song]);
  /** Renders each of the ambience's buffers, once. */
  const airing = air
    ? [
        ...air.beds.map((make, i) => () => void (airs[i] ??= buffer(make(), MUSIC_RATE))),
        () => void (airs[air.beds.length] ??= buffer(render(0, [air.cry]))),
      ]
    : [];
  /**
   * A layer at a time while the page idles (most of a sound's work, before its first gesture):
   * the first click of a match rendered them all in its event, a long task (the user, 2026-12-18).
   */
  const idle = (d: IdleDeadline) => {
    while (!started() && rendered < layers.length && pace.fits(d, rendered)) {
      renderNext();
    }
    // Then the theme and the map's music (sing()), a piece at a time, in a period with no frame due.
    const tune = music().find(t => !tunes.has(t));
    if (!started() && rendered == layers.length && tune && pace.fits(d)) {
      tunes.set(tune, tune());
    }
    if (!started() && (rendered < layers.length || music().some(t => !tunes.has(t)))) {
      requestIdleCallback(idle);
    }
  };
  if (typeof requestIdleCallback == 'function') {
    requestIdleCallback(idle);
  }
  return {
    ready,
    airs,
    tunes,
    steps: () => [
      ...layers.map(() => () => {
        if (rendered < layers.length) {
          renderNext();
        }
      }),
      ...airing,
      ...[theme, song].map(t => () => {
        // Once unlocked, sing() has taken it.
        if (!started() && music().includes(t) && !tunes.has(t)) {
          tunes.set(t, t());
        }
      }),
    ],
    finish() {
      while (rendered < layers.length) {
        renderNext();
      }
      airing.forEach(f => f());
    },
  };
};
