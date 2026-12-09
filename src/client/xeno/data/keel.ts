// The bony keels at the back of the leg's joints (keel.ts), numbers only.

/**
 * The keels' rows (the user, 2026-12-08, seventeenth pass: "les arêtes saillantes à l'arrière de
 * chaque rotule comme sur le modèle"): [where along the limb, how high the crest stands proud of the
 * skin, its half width on the skin], metres; under the skin (a height below zero) at both ends, so
 * each one grows out of the skin and fades back into it.
 *
 * KNEE_KEEL along the knee's spur (KNEE_SPUR), `k` the share of its length from its root: the
 * model's knee ends in a hooked blade, and the knee's skin swells and shrinks round its root as the
 * knee bends, so the crest rides the spur, a web down its front edge that makes the spur that blade
 * (the third number its half width against the spur's radius there). A keel on the thigh's skin
 * stood off it on the run and sank in it standing (2026-12-08, seventeenth pass).
 */
export const KNEE_KEEL = [
  [0, 0.004, 0.5],
  [0.2, 0.016, 0.5],
  [0.45, 0.016, 0.5],
  [0.7, 0.009, 0.5],
  [0.92, 0, 0.5],
];
/**
 * HEEL_KEEL down the back of the upright segment from under the heel's spur, `t` along the ankle's
 * arch (archBack() in ankle.ts): the model's blade out of the heel joint, rising slowly so the
 * segment's back stays one arc, fading by half way down.
 */
export const HEEL_KEEL = [
  [0.85, -0.004, 0.005],
  [1.2, 0.016, 0.009],
  [1.7, 0.026, 0.01],
  [2.3, 0.016, 0.009],
  [2.9, -0.004, 0.003],
];
/**
 * KNOT_KEEL down the back of its foot into the heel's knot over the toes, `k` along the bone
 * (along() in foot.ts) on its cord behind (META_CORD): the model's crest over the ground joint.
 */
export const KNOT_KEEL = [
  [0.55, -0.004, 0.002],
  [0.66, 0.014, 0.008],
  [0.76, 0.032, 0.01],
  [0.85, 0.04, 0.011],
  [0.93, -0.002, 0.006],
];
/** The rows each level of detail keeps (close keeps them all). */
export const KEEL_LODS = [
  [0, 2, 4],
  [0, 1, 2, 3, 4],
];
/** How far each keel's foot sinks under the skin, metres. */
export const KEEL_SINK = 0.004;
