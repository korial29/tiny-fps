// The xenomorph's mouth and belly as numbers (mouth.ts builds them): metres in the head's frame unless said.

/**
 * The chitin under its carapace (the user, 2026-11-24: glossy black from the eyes' line up), on the
 * head joint: the underside of the dome, the arc of its sections under the carapace's edge (edgeAt()) set BELLY metres out of it, its two edges turned in under the
 * carapace. At the face's edge it is no further out than the face's rim, which covers it.
 */
export const BELLY = 0.003;

/** An incisor down the tooth (the user, 2026-11-25): how far along it, the half width (of its width `w`) and half thickness (of `t`) there. */
export const INCISOR = [
  [0, 0.36, 0.5],
  [0.72, 0.5, 0.32],
  [0.92, 0.46, 0.22],
  [1, 0.3, 0.12],
];
