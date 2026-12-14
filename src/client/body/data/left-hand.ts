// The left hand's weapon work in first person as numbers (left-hand.ts poses it): shares of a
// swap (swapOf()), metres in the view (x right, y up, z ahead) unless said.
import type { Vec3 } from '../../mesh';

/**
 * How the left hand carries the flak shotgun's two shells and pushes them home (the user,
 * 2026-12-02, after the reference video: flat on the gun): the fingers and the palm's normal in
 * the view (x right, y up, -z ahead), the fingers ahead and to the right, the palm down on the
 * breech; its grip point `d` from the middle of the shells' heads along the palm's normal and `a`
 * along the fingers; `hold` its reach and palm (wield()); how far the fingers close; how far the
 * hand draws back off the shells once they are home (left, down, back) and how far the shells
 * come round from the left on their way from the pouch (back, left, down), metres; and the way
 * the elbow goes, in the view. Others see it so (soldier/stance.ts); the own hand in first person
 * holds the shells instead (flakGrip(), the user, 2026-12-02), with this elbow.
 */
export const FLAK_PUSH = {
  view: [
    [0.8, 0, -0.6],
    [0, -1, 0],
  ] as Vec3[],
  d: 0.035,
  a: -0.03,
  hold: [0.08, 0.02],
  curl: 0,
  away: [0.15, 0.1, 0],
  come: [0, 0.3, 0.2],
  pole: [-1, 0.3, 0] as Vec3,
};

/** Where the left elbow goes while the hand works on a weapon, in the view: down, out and back. */
export const LEFT_POLE: Vec3 = [-0.5, -1, -0.35];
/** A weight under which the hand's work is not done at all. */
export const ON = 0.002;
/** How closed the Hunter's left hand is round his harpoon's fore-grip, and the hand round the new battery. */
export const HARPOON_CURL = 0.9;
/**
 * How straight that arm may get on the harpoon (wield()'s `lock`): past it the shoulder comes after
 * the hand. At LOCK a walk took it straight and bent again at each stride, and an arm nearly straight
 * throws its elbow out over 1 cm in a frame as it bends.
 */
export const HARPOON_LOCK = 0.92;
export const BATTERY_CURL = 0.9;
/** The rail gun's capsule: the shares of a swap the hand is on it from and to, fading in and out. */
export const RAIL_ON = [0.34, 0.46];
export const RAIL_OFF = [0.88, 0.96];
/** The battery: the hand comes onto it this share before BROUGHT, and leaves it from this share after TAP to that one. */
export const ONTO = 0.03;
export const OFF_FROM = 0.03;
export const OFF_TO = 0.9;
/** The flak shotgun's: the hand leaves the shells from this share after they are home, to the flick. */
export const FLAK_OFF = 0.015;
/** The hand goes down to the pouch over these shares of a swap. */
export const FETCH = [0.12, 0.2];
/** How far behind the gun's grip, along its body, the hand goes to on its way from the pouch. */
export const FETCH_BACK = 0.12;
/** The share of a swap the new battery or capsule is held where it is seen: the rail gun's and the others'. */
export const SEEN_RAIL = 0.42;
export const SEEN = 0.4;
/**
 * The slap (the user, 2026-11-09): the battery in but for its last 12 mm, held there a moment
 * (from SLAP_FROM); then the palm drops SLAP metres off it, opening flat over FLAT, and slaps it
 * home at TAP, faster and faster (by the cube), from SLAP_TO before it.
 */
export const SLAP = 0.12;
export const SLAP_FROM = 0.64;
export const SLAP_TO = 0.04;
export const SLAP_SHARP = 3;
export const FLAT = [0.6, 0.64];
/** How much a flat hand opens out of its curl. */
export const FLAT_OPEN = 0.85;
/** How far below the battery's foot the hand holds it. */
export const UNDER = 0.01;
/** The flak shotgun's shells home, the hand draws back off them over this share, and drops over these. */
export const LET_GO = 0.04;
export const DROP = [0.03, 0.09];
/** The button: the index tip held this far back from it along the fingers, and the thumb's side this far. */
export const PRESS_BACK = 0.1;
export const PRESS_SIDE = 0.034;
