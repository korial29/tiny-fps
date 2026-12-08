// The xenomorph's dome as numbers (dome.ts builds it): metres in the head's frame before the head is
// grown (HEAD_K, HEAD_X in skin/lofts.ts), its origin the middle of the face (EY over HEAD_UP).

/**
 * The dome's egg (2026-12-08, the user: head reshaped after a reference sculpt; a fat, smooth,
 * elongated egg, highest about a third back, its rear rounding down toward the nape; it was a thin
 * banana whose back swept up). Laid out level, as the head is carried: the head joint is pitched
 * TILT radians face down, so the egg is drawn in a frame turned back by it. Its centre's distance
 * behind the face's middle and height over it, its half length ahead of the centre and behind it,
 * and its half height.
 */
export const EGG = { back: 0.1, up: 0.02, fore: 0.2, aft: 0.23, half: 0.12 };
export const TILT = 0.55;
/** How wide the egg is for its height (before HEAD_X narrows the head), and its widest half width. */
export const [EGG_W, EGG_WMAX] = [1.05, 0.108];
/** Over how many metres behind the face's edge the dome turns from the face's rim into the egg. */
export const BLEND = 0.15;

/**
 * Its colour (2026-12-08, the user: head reshaped after a reference sculpt; a dark grey-olive,
 * mottled and marbled with lighter patches, glossy; it was black): the dark ground, the lighter
 * patches, and the noise's scale (cells a metre) and its seed.
 */
export const [MOTTLE_DARK, MOTTLE_LIGHT] = [
  [0.1, 0.105, 0.088],
  [0.5, 0.51, 0.44],
];
export const [MOTTLE_K, MOTTLE_SEED] = [11, 41];

/** The dome's rings along it and points round each, at each level of detail (far, near, own, close). */
export const DOME_STEPS = [
  [7, 10],
  [16, 22],
  [16, 22],
  [30, 44],
];
