// How Kazehime holds herself, as numbers: a channel for each turn of her trunk and her arms (degrees), her
// place (metres), her fans' opening. Each is chased by a spring of its own (boss/channels.ts), her trunk's
// first, her hands' last; her cloth and her hair then follow by themselves (drape.ts).
import { places } from '../../boss/channels';
import type { Channels, Some } from '../../boss/channels';

/** The turns of an arm: shoulder, elbow, wrist, fan, each about x, y and z; the left's as in a mirror. */
const ARM = ['sx', 'sy', 'sz', 'ex', 'ey', 'ez', 'wx', 'wy', 'wz', 'fx', 'fy', 'fz'] as const;
type Arm = (typeof ARM)[number];
export const KEYS = [
  // Off her place: to her right, up, back. The pelvis: back, to her left, its top to her left.
  ...(['px', 'py', 'pz', 'pp', 'pt', 'pr'] as const),
  // The chest, the neck, the head, alike.
  ...(['cp', 'ct', 'cr', 'np', 'nt', 'nr', 'hp', 'ht', 'hr'] as const),
  ...ARM.map(k => `r${k}` as const),
  ...ARM.map(k => `l${k}` as const),
  // How far each fan is open (0 to 1), and each hand.
  ...(['or', 'ol', 'gr', 'gl'] as const),
  // On the floor: how much her robe lies spread round her.
  'laid',
] as const;
export type Key = (typeof KEYS)[number];
export type Bits = Some<Key>;
export type Stance = Channels<Key>;
export const AT = places(KEYS);
export const NONE = Object.fromEntries(KEYS.map(k => [k, 0])) as Stance;

/** Her right arm held as `a` (data.ts HOLDS), her left one as `a` in a mirror. */
export const [right, left] = (['r', 'l'] as const).map(
  side =>
    (a: readonly number[]): Bits =>
      Object.fromEntries(ARM.map((k: Arm, i) => [side + k, a[i]])) as Bits,
);
export const ARMS = ARM;
