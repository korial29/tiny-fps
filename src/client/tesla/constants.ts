// The drawn side of the Tesla gun (the rail gun): what it does to those it shocks, and its ring.
// The host's side is shared/tesla/.

/** How strong the shock of a victim of the bolt is drawn, from the first touch to the full hold; of one the ring drains; and the seconds it dies down over. */
export const HOLD = [0.6, 1] as const;
export const DRAINED = 0.75;
export const FADE = 0.25;

/** The lightning over a body: [halo, core] half widths in metres and colours. */
export const SKIN: [number, number[]][] = [
  [0.011, [0.5, 0.25, 1.8]],
  [0.0045, [1.9, 1.6, 3.2]],
];
export const SKIN_FAR: [number, number[]][] = [[0.009, [0.28, 0.06, 2.6]]];
/** Metres past which it thickens with the distance. */
export const SEEN = 9;
/** The Hunter's radii, in a man's. */
export const GIRTH = 1.7;
/** Victims drawn in full in a frame; the others as from afar. */
export const FULL = 3;
/** Per level of detail (0 far, 1 near, 3 close): kinks to a bone, strands round the trunk besides the limbs', arcs to the ground. */
export const DETAIL: Record<number, [number, number, number]> = {
  0: [1, 1, 1],
  1: [2, 2, 2],
  3: [3, 3, 2],
};

/** Victims that light what is round them, the nearest first; the light's range, strength and colour. */
export const GLOWS = 2;
export const [GLOW_RANGE, GLOW] = [2.4, 1];
export const GLOW_RGB = [0.6, 0.35, 2];

/** The convulsion: how far each joint jerks at the full shock, radians, and its beats a second. */
export const JERK = { spine: 0.07, chest: 0.1, head: 0.2, arm: 0.16, knee: 0.14, rate: 9 };

/**
 * The ring in the shooter's own view, where a loop on the floor is mostly under the screen: the
 * heights of its loops, the bolts that stand on it and how tall, and those that run out to it.
 */
export const LOOPS = [0.15, 0.95];
export const [TONGUES, TONGUE] = [14, 1.5];
export const SPOKES = 8;
