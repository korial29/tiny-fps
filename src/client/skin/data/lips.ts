// The mouth's shape and shades (the user, 2027-01-01: "améliorer le rendu des lèvres"; they were thin, the skin's
// colour with a hard dark outline, the open mouth a flat cut-out with square corners). Heights are metres from the line
// between the lips, up. How full, how tall and what colour each lip is, his or hers, is in traits.ts.

/** Each lip's fullest: its height off the line, and how fast it falls away from it up and down (a bell's width). */
export const UPPER_LIP = { at: 0.0024, up: 0.0042, down: 0.0028 };
export const LOWER_LIP = { at: -0.0044, up: 0.0038, down: 0.0048 };
/** How far across a lip stays full, and the power it falls to the corner by. */
export const LIP_ACROSS = [0.019, 3];
/** How much of its height a lip keeps at the mouth's corner. */
export const LIP_TAPER = 0.5;
/** The crease between the lips, to nothing at the corners: how deep, and how wide. */
export const CREASE = [0.0011, 0.001];
/** The close head's rows over the line, drawn down onto the upper lip: how far, about what height, how wide. */
export const LIP_ROWS = [0.0015, 0.0052, 0.003];
/** How soft the lips' border is. */
export const LIP_EDGE = 0.0032;
/** The open mouth's outline (gape()): the power it rounds to its corners by, and how far under the line the jaw goes down whole. */
export const GAPE = [3.3, 0.75];
export const GAPE_DEEP = 0.013;
/** How far the jaw's channel (CH.JAW) turns what is whole on the jaw, radians. */
export const JAW_TURN = 0.22;
/**
 * The cheek's share of the jaw (onJaw()): from `from` to `to` across it comes to start `up` over the line between the lips
 * (no higher: nothing over the upper lip goes down with the jaw) and to end `deep` lower; past the mouth's corner it
 * starts higher, to `high` more at `far` across, under the cheekbone; from `wide` out it ends lower still, by `slant` a
 * metre, that bend `round` metres soft. Sharper, it was a crease from the mouth to the ear as he spoke.
 */
export const CHEEK = {
  from: 0.016,
  to: 0.027,
  up: 0.003,
  deep: 0.012,
  high: 0.019,
  far: 0.042,
  wide: 0.0308,
  slant: 1.2,
  round: 0.006,
};
/** How deep the cut between the lips spreads as it comes to the corner (at the middle 0.3 mm): cut sharp there, its wall was a light nick. */
export const CORNER_SOFT = 0.005;
/**
 * The fold from the nose comes up to the skin over these heights over the lips' line. Ended across the line itself, it
 * left a ledge facing the light at the mouth's corner: a pale nick, shut, and longer as the jaw opened (2027-01-01).
 */
export const FOLD_END = [0.0005, 0.0125];
/** The close head's column at the mouth's corner: from how far across, and between which heights off the line. */
export const CORNER_ROWS = [0.019, -0.003, 0.0003];
/** How fast the inside of the lips, dark as they open, goes at the corner (by the share of the mouth left): slower, the skin stretched there was a pale nick. */
export const INNER_EDGE = 8;
/** The baked shade: on the upper lip (it faces down), in the mouth's corners. */
export const LIP_SHADE = [0.15, 0.28];
/** The line between the closed lips, as a share of their colour. */
export const LINE_SHADE = 0.55;

/**
 * The teeth: how far across each column is, a gap between two teeth at every even one (the first between the two
 * incisors); their shade (the mouth's dark) at the gum, half way down and at the edge; how much more in a gap, and toward the back.
 */
export const TOOTH = [
  0, 0.004, 0.008, 0.0108, 0.0136, 0.016, 0.0184, 0.0201, 0.0214, 0.0224, 0.0232,
];
export const TOOTH_SHADE = [0.75, 0.3, 0.08, 0.08];
export const TOOTH_GAP = 0.28;
export const TOOTH_BACK = 0.45;
/** The gaps set back, and the canine: where, and how much longer. */
export const TOOTH_IN = 0.0006;
export const CANINE = [0.016, 0.0007];
/** The lower row goes down a little more than the lip before it, or its tips showed over it as specks. */
export const TOOTH_JAW = 0.26;
