// The numbers of the xeno's glory kill seen from its own eyes (eyes.ts).
import { KILLCAM } from '../../../play/killcam';
import type { Vec3 } from '../../../mesh';

export const EYES = {
  /** Its eye from its head's joint, in the head's own axes, metres: the front of its face (xeno/data/head.ts DEPTH), its dome behind the lens. */
  AT: [0, 0.03, -0.13] as Vec3,
  /** Seconds from the player's own view into its head, over the first half of its dash. */
  IN: 0.18,
  /** Seconds the view stays with it after the kill, as the kill camera's did, and those back to the player's aim. */
  HOLD: KILLCAM.HOLD,
  OUT: 0.4,
  /** A lock let go of before the kill, or put down in it: seconds back to the player's own view. */
  CUT: 0.15,
  /** The look's time constant after its head's, seconds: its head shakes his six times a second (FEAST.CHEW), which no eye can watch. */
  EASE: 0.06,
  /** Seconds after the kill the kill camera is kept away from him: the frag's word comes a little after the lock's end. */
  KEPT: 3,
} as const;
