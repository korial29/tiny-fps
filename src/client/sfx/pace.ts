/**
 * The work createAudio() does in the page's idle time (its idle()), paced so a piece never runs
 * past its idle period: a match's frames leave about 10 ms between them, and the theme or a map's
 * music (25 to 40 ms each) started there held the next frame back (monkey runs, 2026-12-18).
 */
import { BANKED, secondsOf } from './render';
import { LAYERS } from './layers';
import { SOUND } from './sounds';
import { CRIES } from './voices';
import type { Voice } from './synth';

/**
 * An idle period with no frame due: the browser gives one up to 50 ms. A piece whose time is not
 * known yet (the music, a cry, the first layer) waits for one; in a match there is none.
 */
export const FREE_MS = 45;
/** The idle time (ms) left that a known piece starts in, however small its estimate. */
const IDLE_MS = 10;
/** How many times its estimate a piece must have left to start: its first runs are colder. */
const SLACK = 2;

export interface Pace {
  /** Whether layer `id` (none: a piece of music) fits in what is left of the idle period `d`. */
  fits: (d: IdleDeadline, id?: number) => boolean;
  /** Renders layer `id` with `f`, and learns the slowest time a unit of it took. */
  time: <T>(id: number, f: () => T) => T;
}

export const createPace = (layers: Voice[][]): Pace => {
  /** A layer's size: its voices' seconds; 0, not known, for the cries and the radio (render()). */
  const units = (id: number) =>
    !layers[id].length || (layers == LAYERS && (CRIES[id] || id == SOUND.STATIC))
      ? 0
      : layers[id].length * secondsOf(id, layers);
  /** The ms a unit took at the slowest so far; 0 until one is timed. */
  let rate = 0;
  return {
    fits: (d, id) => {
      // BANKED: nothing to render here (Audio.bank()).
      const n = id === undefined ? 0 : BANKED.includes(id) ? -1 : units(id);
      return (
        n < 0 || d.timeRemaining() >= (n && rate ? Math.max(IDLE_MS, rate * n * SLACK) : FREE_MS)
      );
    },
    time: (id, f) => {
      const t = performance.now();
      const r = f();
      const n = units(id);
      if (n) {
        rate = Math.max(rate, (performance.now() - t) / n);
      }
      return r;
    },
  };
};
