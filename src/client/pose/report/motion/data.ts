// The numbers motion-report judges a move's stiffness by (the user, 2026-12-19: the Dictator's
// throne laugh passed pose-report clean and still read as stiff, not human enough). Every
// threshold is a flag: a move over any of them exits 1. See docs/CHARACTERS.md#motion-report.
export const MOTION = {
  /** Frozen: a joint whose rotation never leaves its first or its middle frame's by this much, degrees. */
  frozen: 0.5,
  /** Pure periodic: the share of the motion's energy (no DC, Hann window) in one frequency and its two neighbouring bins. */
  periodic: 0.9,
  /** Periodic is judged only on a joint that moves this much (degrees of range): a tremor is not a sine. */
  periodicRange: 2,
  /** Lockstep and mirror: the correlation at zero lag above which two curves are one. */
  correlation: 0.98,
  /** Lockstep and mirror are judged only when both joints move this much (degrees of range). */
  pairRange: 2,
  /** Lockstep: how far the best lag may stray from zero before the pair counts as following through, seconds. */
  lag: 0.02,
  /** Mirror: the amplitudes' ratio (smaller over larger) above which the two sides are alike. */
  alike: 0.85,
  /** The longest lag looked at, seconds. */
  lagMax: 0.4,
};

/** The joints, in the rig's order, by the names the report prints. */
export const NAMES = [
  'pelvis',
  'spine',
  'chest',
  'neck',
  'head',
  'clavicle.L',
  'arm.L',
  'forearm.L',
  'hand.L',
  'clavicle.R',
  'arm.R',
  'forearm.R',
  'hand.R',
  'thigh.L',
  'shin.L',
  'foot.L',
  'toe.L',
  'thigh.R',
  'shin.R',
  'foot.R',
  'toe.R',
];

/**
 * The chains whose joints should follow one another with a lag, not move as one piece: every pair
 * inside a chain is tested for lockstep.
 */
export const CHAINS: string[][] = [
  ['pelvis', 'spine', 'chest', 'neck', 'head'],
  ['chest', 'clavicle.L', 'arm.L', 'forearm.L', 'hand.L'],
  ['chest', 'clavicle.R', 'arm.R', 'forearm.R', 'hand.R'],
  ['pelvis', 'thigh.L', 'shin.L', 'foot.L', 'toe.L'],
  ['pelvis', 'thigh.R', 'shin.R', 'foot.R', 'toe.R'],
];

/** The left and right joints tested for a mirror. */
export const SIDES: [string, string][] = [
  ['clavicle.L', 'clavicle.R'],
  ['arm.L', 'arm.R'],
  ['forearm.L', 'forearm.R'],
  ['hand.L', 'hand.R'],
  ['thigh.L', 'thigh.R'],
  ['shin.L', 'shin.R'],
  ['foot.L', 'foot.R'],
  ['toe.L', 'toe.R'],
];
