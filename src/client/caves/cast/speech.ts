// The guards' chief speaks (docs/CAVES.md "Scenes", "He gets away"): his face and his head at a moment of the scenes `threat`
// and `escape`, from their clock alone, so that it is right wherever it is joined.
import { blink } from '../../face/expression';
import type { Acted } from '../../face/expression';
import { drift } from '../../ready/life';
import { THREATENS } from '../../sfx/caves/mix';
import * as DEFIES from './defies.data';
import { SAYS } from './escape.data';
import * as THREAT from './speech.data';
import { through } from './track';
import type { Key } from './track';

/** A line of his: its keys, seconds from the voice's first sample (speech.data.ts says what each is). */
interface Line {
  PLAYED: readonly number[];
  SPEAKS: readonly (readonly [ch: number, keys: readonly Key[]])[];
  BLINKS: readonly number[];
  LIDS: readonly Key[];
  NODS: readonly Key[];
  STRAYS: readonly (readonly [ch: number, by: number, hz: number])[];
  SWAYS: { by: number; hz: number };
}

/** His face `t` seconds into the scene whose line starts at `from`; undefined out of his part, his own then. */
const saying = (
  { PLAYED, SPEAKS, BLINKS, LIDS, NODS, STRAYS, SWAYS }: Line,
  from: number,
  seed: number,
  t: number,
): Acted | undefined => {
  const at = t - from;
  if (at < PLAYED[0] || at > PLAYED[1]) {
    return;
  }
  const stray = new Map(STRAYS.map(([ch, by, hz], i) => [ch, by * drift(t, seed + i, hz)]));
  return {
    w: SPEAKS.map(([ch, keys]) => [ch, Math.max(through(keys, at)[0] + (stray.get(ch) ?? 0), 0)]),
    blink: Math.max(through(LIDS, at)[0], ...BLINKS.map(b => blink(at - b))),
    nod: through(NODS, at).map(
      (a, i) =>
        ((a + SWAYS.by * drift(t, seed + 40 + i, SWAYS.hz * (1 + 0.31 * i))) * Math.PI) / 180,
    ),
  };
};

/** In `threat`: "End of the road, convict..." */
export const speaking = (t: number): Acted | undefined => saying(THREAT, THREATENS.at, 211, t);
/** In `escape`, all through it: "This is not over, convict..." */
export const defying = (t: number): Acted | undefined => saying(DEFIES, SAYS, 307, t);
