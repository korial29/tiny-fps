// The face in the HUD (the user, 2026-11-09: an expressive pixel face as in DOOM, with as many
// sprites and the same behaviour, its own look): a shaved runner with an earpiece, 24 by 29 pixels,
// drawn in code. 42 frames: 5 levels of wounds by 8 expressions (looking ahead, left and right,
// turned left and right toward a hit, an ouch, a grin, a rage), a glow for the flag carrier and the
// dead face; then 15 more, the 5 levels by the three expressions the runners' faces have and DOOM's
// had not (expression.ts): effort, focus, a shout. mood() picks the frame from what happens to the
// player.

/** The sprite's size, pixels. */
export const [FW, FH] = [24, 29];
/** The Hunter's sprite, drawn finer (the user, 2026-12-20): 36 by 44, shown at the same size in the HUD. */
export const [HUNTER_FW, HUNTER_FH] = [36, 44];
/** The xenomorph's sprite, drawn as finely (the user, 2026-12-20: "parfait"), 36 by 44. */
export const [XENO_FW, XENO_FH] = [36, 44];
/** The expressions of a wound level, in frame order. */
export const EXPR = {
  AHEAD: 0,
  LEFT: 1,
  RIGHT: 2,
  TURN_L: 3,
  TURN_R: 4,
  OUCH: 5,
  GRIN: 6,
  RAGE: 7,
  EFFORT: 8,
  FOCUS: 9,
  SHOUT: 10,
};
/** The frames past the 40 of the wound levels: the flag carrier's glow, and dead; then the 15 of effort, focus and the shout. */
export const [GLOW, DEAD, MORE, FRAMES] = [40, 41, 42, 57];
/** The frame of expression `e` at wound level `level`. */
export const frame = (level: number, e: number) =>
  e < 8 ? level * 8 + e : MORE + level * 3 + e - 8;

/** The colours of the palette, RGBA as one number each (little-endian ABGR for ImageData). */
export const PALETTE = [
  0, 0xff0a0f1a, 0xff628bc9, 0xff4363a0, 0xff7da7e0, 0xff364a6b, 0xffdce8ee, 0xff0f1420, 0xff14144a,
  0xffe0eff2, 0xff1a12b0, 0xff5a3f7d, 0xff362f2a, 0xffffd93f, 0xff4ad3ff, 0xff86908a, 0xff18243a,
  // The woman's: her hair, its light, her lips.
  0xff1c2f5e, 0xff2f4c8a, 0xff4a45cc,
  // The xenomorph's: its chitin, the chitin's sheen, a red no longer used, its acid.
  0xff1c1412, 0xff604e46, 0xff3246ff, 0xff28e696,
  // The Hunter's: his hide, its shade and light, the spikes of his crown and their sheen, his
  // dreadlocks, their shade and copper bands (pale until 2026-12-19: the user wanted the face read
  // apart from the locks), his gums and throat.
  0xffada19a, 0xff83726b, 0xffdacfc9, 0xff57473e, 0xff927c6f, 0xff222c6a, 0xff0a0c1e, 0xff4474b8,
  0xff977fc0, 0xff50366b,
  // The light (the user, 2026-12-19: a more realistic face, a key light and a rim light as the
  // conquest's Krigare pilot): the skin's deep shade and highlight, the cool rim light on the far
  // edge, the scalp's sheen, the dead face's shade and light, dark clotted blood, a bruise's
  // yellowed edge, the hair's shade, wet blood's shine; the chitin's deep gloss and wet light.
  0xff243a6e, 0xff9ac4f0, 0xffc8b49c, 0xff526a8e, 0xff60645c, 0xffb4bcb4, 0xff120a5a, 0xff587090,
  0xff101c3a, 0xff4a42e8, 0xff3a2c28, 0xffd8cec8,
  // The details pushed (the user, 2026-12-19): the irises and their shade under the lid, her lower
  // lip's light, the Hunter's eye glow round its light; his clotted green blood (the user,
  // 2026-12-19: the Hunter read more clearly, his wounds visible on the grey hide).
  0xff4e7a5a, 0xff2c4632, 0xff8a8cf0, 0xff80682a, 0xff1e6e3c,
];
export const [
  ,
  LINE,
  SKIN,
  SHADE,
  LIGHT,
  SCALP,
  WHITE,
  PUPIL,
  MOUTH,
  TEETH,
  BLOOD,
  BRUISE,
  SET,
  LED,
  GOLD,
  GREY,
  BROW,
  HAIR,
  SHEEN,
  LIP,
  CHIT,
  CHIT_HI,
  ,
  ACID,
  H_SKIN,
  H_SHADE,
  H_LIGHT,
  H_SPIKE,
  H_SPIKE_HI,
  H_DREAD,
  H_DREAD_D,
  H_BAND,
  H_GUM,
  H_THROAT,
  SKIN_D,
  SKIN_HI,
  RIM,
  SCALP_HI,
  GREY_D,
  GREY_L,
  BLOOD_D,
  BRUISE_L,
  HAIR_D,
  BLOOD_HI,
  CHIT_MID,
  CHIT_SPEC,
  IRIS,
  IRIS_D,
  LIP_HI,
  EYE_GLOW,
  ACID_D,
] = PALETTE.map((_, i) => i);

/** The faces of sprite(): the man's, the woman's, the xenomorph's and the Hunter's. */
export const LOOK = { MAN: 0, WOMAN: 1, XENO: 2, HUNTER: 3 } as const;
/** Each look's sprite size, pixels, by LOOK: the Hunter's and the xenomorph's finer than the others'. */
export const SIZES: readonly (readonly [number, number])[] = [
  [FW, FH],
  [FW, FH],
  [XENO_FW, XENO_FH],
  [HUNTER_FW, HUNTER_FH],
];
