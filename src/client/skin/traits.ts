/**
 * What sets his face apart from hers, in one place: the shape functions of head.ts read the
 * numbers of the build being made (sex()), and the shape they share stays shared. Heights and
 * widths are metres, depths metres out of the skull along its normal, as bells (head.ts).
 */
export type Traits = {
  /** How far the brow ridge stands out over the eyes. */
  brow: number;
  /** How deep the sockets go under it. */
  socket: number;
  /** The cheekbones: how far out, how far across from the middle, how wide. */
  cheekbone: [number, number, number];
  /** Under the cheekbones: a hollow (over 0) or a fullness (under 0), and how tall. */
  hollow: [number, number];
  /** The jaw's corners: how far out, how far across, how wide, how high, how tall. */
  angle: [number, number, number, number, number];
  /** How soft the jaw's line is round its angle under the ear (jaw() in head.ts). */
  angleSoft: number;
  /**
   * The jaw's line (jaw() in head.ts): its height at the chin, how far it has risen 1.3 radians round and how late
   * (an exponent), then from where to where round it goes up behind the jaw's angle, and how far.
   */
  jawLine: [number, number, number, number, number, number];
  /** How wide the blend from the neck to the face is at that line, and how much sharper along the jaw's side. */
  jawSoft: [number, number];
  /** How much narrower the face is at the jaw than at the cheekbones, and the height it is its full width from. */
  taper: [number, number];
  /** How much the neck narrows up to the jaw: in its first 2 cm, and over the next 3. */
  throat: [number, number];
  /** The shadow under the jaw's front: how dark close, and from how far under its line to how far over. */
  underJaw: [number, number, number];
  /**
   * The chin: how far out, how wide, how high, how tall, and how square across (2 a round bell,
   * more a flat front with rounded corners).
   */
  chin: [number, number, number, number, number];
  /** How full the upper and the lower lip stand out. */
  lips: [number, number];
  /** How much larger the eyes are than the man's (eyes() in features.ts). */
  eyes: number;
  /**
   * The brows' paint (browAt() in head.ts): how much higher, how much thinner, how far out from
   * the nose they start, and how fast they drop past the arch's top, per metre outward.
   */
  browPaint: [number, number, number, number];
  /** How tall the upper and the lower lip are painted at their middle (colour() in head.ts). */
  lipPaint: [number, number];
  /** The lips' colour: the skin's times the first, plus the second (palette() in head.ts). */
  lipTint: [number[], number[]];
  /** Her face's LIPS weight from his id's: times the first, plus the second (femme() in runner.ts). */
  fullLips: [number, number];
  /**
   * How marked the expression lines are (lines() in shape/lines.ts), 0 to 1: the frown lines,
   * the folds from the nose to the mouth, the crow's feet, the forehead's and under the eyes.
   */
  lines: [number, number, number, number, number];
};

/**
 * His (the user, 2026-12-04: a marine's): a heavy brow, dry cheekbones with a hollow under
 * them, a broad chin. His jaw was square, its angle marked under the ear (the user, 2026-11-14 and
 * 2026-12-04); since 2027-01-01 it is soft: too angular and prominent, it did not look natural
 * (the user). The face narrows from the cheekbones to a rounded chin, the jaw's line rises all the way
 * to the ear round an angle with no corner, and its underside slopes into the throat.
 */
export const MALE: Traits = {
  brow: 0.0105,
  socket: 0.013,
  cheekbone: [0.0065, 0.048, 0.012],
  // Tall, its lower edge faded down the cheek (2027-01-01: at 10 mm it was a band of light at the lips' height).
  hollow: [0.0026, 0.016],
  angle: [0.007, 0.057, 0.017, 1.605, 0.016],
  angleSoft: 0.006,
  jawLine: [1.587, 0.0165, 1.4, 1.25, 2.05, 0.0255],
  jawSoft: [0.0068, 0.001],
  taper: [0.075, 1.65],
  throat: [0.06, 0.06],
  underJaw: [0.25, -0.016, 0.009],
  // About the mouth's width (the user, 2026-12-04: not pointed, not leading), its front round since 2027-01-01.
  chin: [0.006, 0.022, 1.5965, 0.0135, 2.8],
  // The lower one the fuller (2027-01-01: the two hardly existed), no further out than the chin.
  lips: [0.0038, 0.0042],
  eyes: 1,
  browPaint: [0, 0, 0, 0],
  lipPaint: [0.0084, 0.0102],
  // A muted rose-brown a little darker than his own skin (2027-01-01).
  lipTint: [
    [0.7, 0.5, 0.51],
    [0.01, 0.005, 0.008],
  ],
  fullLips: [1, 0],
  // Weathered and stern, not old: a hard sergeant of forty.
  lines: [1, 0.85, 0.85, 0.6, 0.55],
};

/**
 * Hers: a lighter brow and shallower sockets, fuller cheeks over soft cheekbones, a narrower,
 * softer jaw with a smooth angle, a smaller, rounder chin, fuller lips, larger eyes, thinner
 * brows.
 */
export const FEMALE: Traits = {
  brow: 0.0038,
  socket: 0.01,
  cheekbone: [0.006, 0.046, 0.016],
  hollow: [-0.0012, 0.01],
  angle: [0.006, 0.051, 0.015, 1.599, 0.014],
  angleSoft: 0.0045,
  jawLine: [1.588, 0.012, 1.6, 1.3, 1.75, 0.03],
  jawSoft: [0.0055, 0.0015],
  taper: [0.12, 1.665],
  throat: [0.12, 0],
  underJaw: [0.26, -0.012, 0.008],
  chin: [0.0058, 0.021, 1.599, 0.0105, 2],
  // Less forward than they were, the lower one less full (the user, 2026-12-04: set, not a pout).
  lips: [0.0042, 0.0042],
  eyes: 1.11,
  // Flatter, a little lower at the tail, thicker toward the nose: they go with a lowered brow.
  browPaint: [0, 0.0005, 0.0008, 0.14],
  lipPaint: [0.0092, 0.0106],
  // Red on any skin (the user, 2026-11-12), less saturated (2026-12-04).
  lipTint: [
    [0.7, 0.56, 0.58],
    [0.13, 0.01, 0.03],
  ],
  fullLips: [0.45, 0.15],
  // Barely there: a trace of a frown and under the eyes, faint crow's feet, a smooth forehead.
  lines: [0.25, 0.2, 0.2, 0, 0.25],
};

/** The traits of the build being made: hers while `fem` (head.ts) is set. */
export const sex = (fem: number): Traits => (fem ? FEMALE : MALE);
