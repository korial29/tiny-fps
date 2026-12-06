// Where a level's builders of fine detail put their pieces (detail.ts): what is drawn at every
// distance, what only near the eye, and the stand-ins drawn past it in its place.

/**
 * Vertices (STRIDE floats a point) in four lists: `base` at every distance, `near` within the switch
 * distance, `far` past it, and `bare` at every distance but in no shadow map: a piece flush with a
 * wall or thinner than the sun's texel of some 9 cm, whose shadow is only speckle or a dotted line.
 */
export interface Tiers {
  base: number[];
  near: number[];
  far: number[];
  bare: number[];
}

/** The pieces as seen up close, all in `o`: the fine ones with the rest, the stand-ins left out. */
export const close = (o: number[] = []): Tiers => ({ base: o, near: o, far: [], bare: o });

/** Four empty lists. */
export const tiers = (): Tiers => ({ base: [], near: [], far: [], bare: [] });
