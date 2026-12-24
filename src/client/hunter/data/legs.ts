// The Hunter's leg armour as numbers (model/legs.ts builds it, knee.ts turns the cap).

/**
 * The relief of the shin plates' and their seams' back edges, just over the leg straps, eased in from
 * the shin's ridge by the power `late` (the user, 2026-12-24: they stood off the leg like flaps).
 */
export const GREAVE_HEM = { plate: 0.019, seam: 0.023, late: 3 };
/** The knee cap: its back edges' relief, and how far its upper rim is tucked in, by the power `late` of the height. */
export const CAP = { hem: 0.031, tuck: 0.018, late: 2 };
/**
 * The cap on a bent knee (knee.ts): its share of the shin's turn (the thigh's for the rest), and how
 * far it slides back against the knee and down, metres, whole from the sine `full` of half the bend
 * (35 degrees). Found by search from 15 to 140 degrees: the least gaps with the straps still under it.
 */
export const CAP_RIDE = { share: 0.14, back: 0.02, down: 0.009, full: 0.3 };
