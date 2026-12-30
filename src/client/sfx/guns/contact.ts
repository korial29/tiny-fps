// Solid pieces of steel meeting (the user, 2026-12-30: the first reloads rang like a hollow plastic
// tube, five near-harmonic modes at Q 14 to 60 struck once; he wants a full, solid mechanical noise).
// A contact is a cluster of hits a few milliseconds apart, each led by noise, over many modes that
// share no root and are damped in a few swings, and a thud with no pitch for the mass behind it.
import { rng } from '../../../shared/maths/rng';
import type { Blast, Noise, Recipe, Struck } from './types';

export interface Contact {
  /** Its own number: where its modes fall. Two contacts never share it, or they would share a timbre. */
  seed: number;
  late?: number;
  vol: number;
  /** Seconds from its start, and strength: it catches, seats, locks. */
  hits: readonly (readonly [late: number, share: number])[];
  /** The noise that leads each hit: its band's middle, how long, how loud. */
  snap: readonly [hz: number, tau: number, vol: number];
  /** The metal: its modes from and to, how many, the lowest one's Q (over 6 it starts to sing), how loud. */
  metal: readonly [from: number, to: number, count: number, q: number, vol: number];
  /** The mass: its blast wave's length, its dull noise's corner, how long, how loud. */
  mass?: readonly [len: number, hz: number, tau: number, vol: number];
}

type Parts = Required<Pick<Recipe, 'blasts' | 'noise' | 'struck'>>;

/** How much duller the later hits' noise is than the first's: the pieces are already touching. */
const DULLER = 0.85;

const parts = ({ seed, late = 0, vol, hits, snap, metal, mass }: Contact): Parts => {
  const next = rng(seed);
  const [from, to, count, q, loud] = metal;
  const noise: Noise[] = [];
  const struck: Struck[] = [];
  const blasts: Blast[] = [];
  hits.forEach(([after, share], n) => {
    const at = late + after;
    noise.push({
      late: at,
      hz: snap[0] * DULLER ** n,
      q: 0.45,
      tau: snap[1],
      vol: vol * share * snap[2],
    });
    struck.push({
      late: at,
      vol: vol * share * loud,
      modes: Array.from({ length: count }, (_, i) => {
        // One mode in each of `count` equal shares of the range, anywhere in it: dense, no root.
        const hz = from * (to / from) ** ((i + next()) / count);
        // The Q grows with the root of the pitch: the highs last a little longer than their share.
        const tau = (q * Math.sqrt(hz / from)) / (Math.PI * hz);
        return [hz, tau, (0.6 + 0.4 * next()) / Math.sqrt(count)] as const;
      }),
    });
  });
  if (mass) {
    const [len, hz, tau, heavy] = mass;
    blasts.push([late, len, vol * heavy * 0.6]);
    noise.push({ late, hz, keep: 'low', q: 0.6, tau, vol: vol * heavy });
  }
  return { blasts, noise, struck };
};

/** The recipe of `contacts` and the `rubs` between them, at `vol`: dry, no echo. */
export const mechanism = (
  secs: number,
  drive: number,
  contacts: readonly Contact[],
  rubs: readonly Noise[] = [],
  vol = 0.9,
): Recipe => {
  const all = contacts.map(parts);
  return {
    drive,
    vol,
    secs,
    blasts: all.flatMap(p => p.blasts),
    noise: [...all.flatMap(p => p.noise), ...rubs],
    struck: all.flatMap(p => p.struck),
  };
};
