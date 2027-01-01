// A bite's share laid on a boss with a man's trunk (bite.ts): the Jarl's stance and the Dictator's
// (dictator/acts/body.ts), which share their parts. Pure, no DOM.
import { plus } from '../../dictator/acts/body';
import type { Frame, Parts } from '../../dictator/acts/body';
import type { Takes } from './bite';
import { taking } from './bite';

/**
 * His channels, by part of a stance: his hips' place (to his right, up, back); pelvis, spine, chest, neck and
 * head, each bowed forward, turned to his left, leaned to his left; a shoulder up and ahead; a wrist's place;
 * his toes, curled: his knees and his feet stay where they are.
 */
const PARTS = {
  hips: ['px', 'py', 'pz'],
  pelvis: ['pp', 'pt', 'pr'],
  spine: ['sp', 'st', 'sr'],
  chest: ['cp', 'ct', 'cr'],
  neck: ['np', 'nt', 'nr'],
  head: ['hp', 'ht', 'hr'],
  clavL: ['ul', 'al'],
  clavR: ['ur', 'ar'],
  armL: ['lx', 'ly', 'lz'],
  armR: ['rx', 'ry', 'rz'],
  legL: ['', '', '', '', '', '', '', '', '', 'tl'],
  legR: ['', '', '', '', '', '', '', '', '', 'tr'],
} as const;
export type ManKey = Exclude<(typeof PARTS)[keyof typeof PARTS][number], ''>;
type Man = Frame & { armL: number[]; armR: number[] };

/** The bite over the stance `b`, as `takes` says. */
export const bitten = (takes: Takes<ManKey>) => {
  const take = taking(takes);
  const names = Object.entries(PARTS) as [keyof typeof PARTS, readonly (ManKey | '')[]][];
  const shares = Object.fromEntries(names.map(([k, c]) => [k, c.map(() => 0)])) as Record<
    keyof typeof PARTS,
    number[]
  >;
  return <B extends Man & Parts<B>>(b: B, bite: Parameters<typeof take>[0]): B => {
    const by = take(bite);
    for (const [part, keys] of names) {
      keys.forEach((k, i) => (shares[part][i] = (k && by[k]) || 0));
    }
    return plus(b, shares as Partial<Parts<B>>);
  };
};
