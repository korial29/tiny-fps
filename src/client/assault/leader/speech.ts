// The leader's face as he shouts (face/expression.ts Acted): the mouth wide on each syllable he leans on, the brows down, blinks that keep
// off the words. The Hunter has no jaw to open and the ninja is masked: their heads and chests alone tell (pose.ts).
import { blink } from '../../face/expression';
import type { Acted } from '../../face/expression';
import { CH } from '../../face/features';
import { drift } from '../../ready/life';
import type { Moment } from './pose';
import { FACE } from './data';
import { GESTURES } from './gestures';
import { beating, leftOf, sayAt, shouted } from './score';

/** His face at `m`; undefined while he says nothing, his own then. */
export const facing = (m: Moment): Acted | undefined => {
  const { faction, lane } = m;
  const say = sayAt(m);
  const left = leftOf(m);
  const [breath, shout] = Object.values(shouted(say, faction)).map(v => v * left);
  const w = Math.max(breath, shout);
  if (w <= 0) {
    return;
  }
  const beat = beating(say + FACE.ahead, GESTURES[faction].beats, faction);
  const d = (n: number, hz: number) => 0.5 + 0.5 * drift(say, 611 + 13 * n + lane, hz);
  const open = shout * (FACE.jaw[0] + (FACE.jaw[1] - FACE.jaw[0]) * beat) + FACE.gasp * breath;
  return {
    w: [
      [CH.JAW, Math.min(open, 1)],
      [CH.GRIT, shout * (0.25 + 0.3 * d(1, 2.7))],
      [CH.PUCKER, 0.3 * shout * d(2, 3.9) * (1 - 0.6 * beat)],
      [CH.SNEER, 0.35 * shout * (0.4 + 0.6 * beat)],
      [CH.BROW_DOWN, 0.75 + 0.25 * shout],
      [CH.SQUINT, 0.15 + 0.4 * beat * shout],
      [CH.TENSE, 0.4 * shout],
      [CH.FLUSH, 0.45 * shout],
    ],
    blink: blink(((say + 0.7 * d(3, 0.21)) % FACE.blinks) - 0.4),
    nod: [0, 0, 0],
  };
};
