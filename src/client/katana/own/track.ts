// The plain cuts in his own eyes (data.ts) as drawn: eleven numbers at a share of the swing, the grip,
// the blade, the trunk, the view's roll and the lunge, chained as the flow (flow.ts) has it.
import { chained } from '../../../shared/blade';
import { CUTS } from '../../../shared/constants/blade';
import { SPECIAL_CUT } from '../../../shared/types';
import type { Flow } from '../flow';
import { GUARD } from '../poses';
import { FROM, LINKS, OWN } from './data';
import type { Keys } from './data';
import { curve, sample } from './spline';
import type { Curve } from './spline';

/** The parts, where each starts in the ten numbers, and its rest. */
const PARTS: [keyof Keys, number, number[]][] = [
  ['hands', 0, GUARD.slice(0, 3)],
  ['blade', 3, GUARD.slice(3)],
  ['trunk', 6, [0, 0, 0]],
  ['roll', 9, [0]],
  ['lunge', 10, [0]],
];
const [HANDS, BLADE, TRUNK, ROLL, LUNGE] = [0, 1, 2, 3, 4];

/** Each cut's curves over its ticks. */
export const CURVES: Curve[][] = OWN.map((keys, c) =>
  PARTS.map(([part, , rest]) =>
    curve([[0, ...rest], ...(keys[part] ?? []), [CUTS[c].ticks, ...rest]]),
  ),
);
/** The curves of the way from cut `c` into the next, over the ticks from the hand-over. */
export const wayOf = ({ to, ...keys }: (typeof LINKS)[number], c: number): Curve[] => {
  const { ticks } = CUTS[c];
  return PARTS.map(([part], i) => {
    const [a, b] = [CURVES[c][i], CURVES[chained(c)][i]];
    const at = FROM * ticks;
    return curve(
      [[at - ticks, ...sample(a, at, [])], ...(keys[part] ?? []), [to, ...sample(b, to, [])]],
      sample(a, at, [], 0, true),
      sample(b, to, [], 0, true),
    );
  });
};
export const WAYS: Curve[][] = LINKS.map(wayOf);

const WAY: number[] = [];
/** Part `i` of cut `cut` at `p` of its swing, into `out`. */
const part = (i: number, cut: number, p: number, f: Flow | undefined, out: number[]): number[] => {
  const { ticks } = CUTS[cut];
  sample(CURVES[cut][i], p * ticks, out);
  // A special goes on as its base cut does (shared/blade.ts chained()): the flow's leftover makes
  // what is left between them.
  const [way, was] = [(f?.before ?? -1) % SPECIAL_CUT, p * ticks];
  const [k, w, t] =
    f && f.from > 0 && f.before >= 0 && was < LINKS[way].to
      ? [f.from, WAYS[way], was]
      : f && f.to > 0 && p > FROM
        ? [f.to, WAYS[cut], (p - 1) * ticks]
        : [0, WAYS[cut], 0];
  if (k > 0) {
    sample(w[i], t, WAY);
    for (let j = 0; j < out.length; j++) {
      out[j] += (WAY[j] - out[j]) * k;
    }
  }
  return out;
};

const [AT, WHERE, BODY, TILT, ON]: number[][] = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0], [0]];
/** The grip and the way of the blade: a new array. */
export const ownStroke = (cut: number, p: number, f?: Flow): number[] => [
  ...part(HANDS, cut, p, f, AT),
  ...part(BLADE, cut, p, f, WHERE),
];
/** The trunk's twist, bend and lean: one array, rewritten by each call. */
export const ownTrunk = (cut: number, p: number, f?: Flow): number[] =>
  part(TRUNK, cut, p, f, BODY);
/** The view's roll, radians to the left. */
export const ownRoll = (cut: number, p: number, f?: Flow): number => part(ROLL, cut, p, f, TILT)[0];
/** How far the trunk goes forward under the eye, metres. */
export const ownLunge = (cut: number, p: number, f?: Flow): number => part(LUNGE, cut, p, f, ON)[0];
