// The barge's well deck, the numbers the drawing (assault/barge/data.ts HULL) and the rider's
// gait (gait/data/deck.ts WELL) both read. They live outside the lazy `barge` chunk so the gait,
// in the main bundle, can import them. Metres in the barge's frame (the origin is the bow).

export const DECK = {
  /** Where the hull starts behind the bow (the ramp's hinge). */
  bow: 0.3,
  /** The well's end: where the raised stern deck's step stands. */
  well: 8.55,
  /** The bulwark's inner half-width at the rail and at the deck. */
  inner: [1.84, 1.76] as [number, number],
};
