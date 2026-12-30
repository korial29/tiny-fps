// The guards' chief speaks (docs/CAVES.md "Scenes"): his face and his head at a moment of the scene `threat`, from its
// clock alone, so that it is right wherever it is joined.
import { blink } from '../../face/expression';
import type { Acted } from '../../face/expression';
import { drift } from '../../ready/life';
import { THREATENS } from '../../sfx/caves/mix';
import { BLINKS, LIDS, NODS, PLAYED, SPEAKS, STRAYS, SWAYS } from './speech.data';
import { through } from './track';

const SEED = 211;

/** His face `t` seconds into the scene; undefined out of his part, his own then. */
export const speaking = (t: number): Acted | undefined => {
  const at = t - THREATENS.at;
  if (at < PLAYED[0] || at > PLAYED[1]) {
    return;
  }
  const stray = new Map(STRAYS.map(([ch, by, hz], i) => [ch, by * drift(t, SEED + i, hz)]));
  return {
    w: SPEAKS.map(([ch, keys]) => [ch, Math.max(through(keys, at)[0] + (stray.get(ch) ?? 0), 0)]),
    blink: Math.max(through(LIDS, at)[0], ...BLINKS.map(b => blink(at - b))),
    nod: through(NODS, at).map(
      (a, i) =>
        ((a + SWAYS.by * drift(t, SEED + 40 + i, SWAYS.hz * (1 + 0.31 * i))) * Math.PI) / 180,
    ),
  };
};
