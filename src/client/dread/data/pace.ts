// When the Dreadnought's body does what is also heard: its acts (acts/) and its sounds (sfx/boss/dread/) read
// it here, so that a foot, a missile, a plate and their noises stay together.

/** How far a step takes it, metres, at so many m/s. */
export const STRIDES = [
  [0, 0.7],
  [2.5, 1.2],
  [4, 1.1],
  [12, 1.95],
] as const;
/** CORE's limp: how much longer its good leg's step is, and how much less far the bad one's goes. */
export const LIMP = { long: 1.16, short: 0.74, low: 0.45 };
/** Round itself: the seconds between two steps. */
export const ROUND = 0.44;

/** The missiles off: the first, seconds into the act, and one each (so the first is up and down as its mark ends, 1.2 s). */
export const LAUNCH = { from: 0.3, gap: 8 / 60, n: 6 } as const;

/** When each front plate goes, seconds after the blow that tears them off. */
export const TEARS = [0.02, 0.2, 0.44] as const;

/** When its reactor blows, seconds after it died. */
export const BLOWS = 0.55;
