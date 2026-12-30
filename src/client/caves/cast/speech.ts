// The guards' chief speaks (docs/CAVES.md "Scenes"): his face and his head at a moment of the scene `threat`, from its
// clock alone, so that it is right wherever it is joined.
import { blink } from '../../face/expression';
import type { Acted } from '../../face/expression';
import { drift } from '../../ready/life';
import { THREATENS } from '../../sfx/caves/mix';
import { BLINKS, NODS, PLAYED, SPEAKS, STRAYS, SWAYS, WORDS } from './speech.data';
import { through } from './track';

const SEED = 211;
const [SET, HEARD] = [WORDS.flatMap(w => w.set), WORDS.flatMap(w => w.heard)];

/** The time `t` among the marks `from`, moved to where it falls among `to`: before and after them, by as much as the nearest. */
export const moved = (t: number, from: readonly number[], to: readonly number[]): number => {
  const i = from.findIndex(v => v > t);
  if (i <= 0) {
    const k = i ? from.length - 1 : 0;
    return t - from[k] + to[k];
  }
  return to[i - 1] + ((t - from[i - 1]) / (from[i] - from[i - 1])) * (to[i] - to[i - 1]);
};

/** His face `t` seconds into the scene; undefined out of his part, his own then. */
export const speaking = (t: number): Acted | undefined => {
  const at = t - THREATENS.at;
  if (at < PLAYED[0] || at > PLAYED[1]) {
    return;
  }
  const key = moved(at, HEARD, SET);
  const stray = new Map(STRAYS.map(([ch, by, hz], i) => [ch, by * drift(t, SEED + i, hz)]));
  return {
    w: SPEAKS.map(([ch, keys]) => [ch, Math.max(through(keys, key)[0] + (stray.get(ch) ?? 0), 0)]),
    blink: Math.max(...BLINKS.map(b => blink(at - moved(b, SET, HEARD)))),
    nod: through(NODS, key).map(
      (a, i) =>
        ((a + SWAYS.by * drift(t, SEED + 40 + i, SWAYS.hz * (1 + 0.31 * i))) * Math.PI) / 180,
    ),
  };
};
