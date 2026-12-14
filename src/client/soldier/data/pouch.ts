// The hand's trip with a new battery from the pouch as numbers (pouch.ts feeding()): metres.

/**
 * The battery's foot in the pouch, under its mouth, and how far the fist tips up there from pointing ahead; the curve out of it rises first this far over
 * the mouth, and comes to the grip from this far down its line; it is on that line from this share
 * of the way, and still goes at `pace` (of its mean) as it gets there. Where the hand holds it up from its foot: at its top in the pouch, then by its lower
 * end, most of it in sight, until the palm takes over (PISTOL_SLAP). `gone`: seen by others, the hand goes this long after the slap.
 */
export const FED = {
  deep: 0.02,
  tip: 0.25,
  rise: 0.16,
  line: 0.2,
  lined: 0.45,
  pace: 0.4,
  top: 0.05,
  hold: 0.012,
  gone: [0.012, 0.15],
};

/**
 * The old cell pulled out of the rifle's well and carried off (pulling()): the hand holds it this
 * far up from its foot (under it: its fingers stay off the stock beside the well), and the new one too; out of the well it goes on along its line this far as it turns down; it is
 * thrown this far out to the left of the pouch's mouth, over it and ahead.
 */
export const PULLED = { hold: -0.006, on: 0.12, at: [0.1, 0.12, 0.08] };

/** Seen by others, the left hand goes off a reloaded weapon and comes back to it over these shares, by its kind (kindOf()). */
export const HANDLED: Record<number, number[][]> = {
  3: [
    [0.03, 0.12],
    [0.705, 0.82],
  ],
};

/** Seen by others, the Hunter's left hand is sent to its place this many times over, each closer on his own longer bones (under a millimetre off after these). */
export const OWN_PASSES = 4;
