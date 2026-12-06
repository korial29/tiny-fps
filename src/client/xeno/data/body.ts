// The xenomorph's body as numbers (body.ts builds it): metres in each joint's frame unless said.

/** Bone: its claws and teeth, nothing else. */
export const BONE = [0.62, 0.6, 0.52];
/** Its claws, hands and feet (the user, 2026-11-17: less white): a dull horn, darker than bone. */
export const CLAW = [0.3, 0.28, 0.24];

/** The thigh's length, hip to knee. */
export const THIGH = 0.44;

/**
 * The windows in a thigh (the user's picture, 2026-11-17): [round the thigh from its front, radians,
 * outward; from and to, as shares of its length; the ribbed tube's radius]. One, on the outside of
 * its front (the user, 2026-11-17: only the one on the side).
 */
export const WINDOWS = [[0.85, 0.38, 0.92, 0.022]];

/** The legs' and hips' details, discreet (the user, 2026-11-17: darker): their tubes' shade (and CORD, body.ts). */
export const DIM = 0.45;

/**
 * The rib cage's arch by height (the user, 2026-11-16: tighter, more of them, higher up on the
 * pecs; a row every 3 cm, the top ones over the pecs only across the front, clear of the armpits):
 * [height at the back, half width, half depth].
 */
export const CAGE = [
  [0.2, 0.14, 0.108],
  [0.165, 0.145, 0.116],
  [0.135, 0.152, 0.126],
  [0.09, 0.158, 0.141],
  [0.04, 0.156, 0.137],
  [-0.01, 0.153, 0.133],
  [-0.06, 0.146, 0.127],
  [-0.11, 0.136, 0.118],
  [-0.15, 0.129, 0.112],
];
/**
 * The floating ribs on the spine joint, two under the cage (the user, 2026-11-15), shorter, not
 * reaching round to the front: [height at the back, half width, half depth, where it starts round
 * from the back].
 */
export const FLOATING = [
  [0.035, 0.122, 0.108, Math.PI],
  [0.005, 0.124, 0.106, Math.PI],
];
