// The landing barge's hull, the numbers its solids (assault/barge.ts), its drawing
// (client/assault/barge/data.ts) and the rider's gait (client/gait/data/deck.ts) all read. Metres in
// the barge's frame: the origin is the bow, on the well deck; `back` aft of it, `across` to the right.

export const DECK = {
  /** Where the hull starts behind the bow (the ramp's hinge), and the transom. */
  bow: 0.3,
  stern: 11.5,
  /** The well's end: where the raised stern deck's step stands, and how far that deck is over the well. */
  well: 8.55,
  raised: 0.55,
  /** The bulwark's inner half-width at the rail and at the deck, and the hull's outer one. */
  inner: [1.84, 1.76] as [number, number],
  half: 2,
  /** The rail's height, and how much more it rises toward the bow, eased over `sheerLen` metres. */
  rail: 1.47,
  sheer: 0.24,
  sheerLen: 5,
  /** The keel under the deck. */
  keel: 0.8,
};

/** The bow ramp: its hinge's height and place, its length and half-width, its slope lowered (radians under level). */
export const RAMP_AT = { up: 0.02, back: 0.27, long: 1.72, half: 1.71, down: 0.33 };

/** What stands on the stern deck, over it: [across, back, half across, half along, high]: the helm, the two gun tubs. */
export const STERN: readonly (readonly [number, number, number, number, number])[] = [
  [-0.25, 9.85, 0.8, 0.78, 1.5],
  [-1.32, 10.65, 0.5, 0.5, 0.78],
  [1.32, 10.65, 0.5, 0.5, 0.78],
];

/** Seconds after its grounding at which a barge backs off, at the soonest (lanes.ts). */
export const OFF = 3.4;
