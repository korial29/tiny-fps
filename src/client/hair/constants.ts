import { hash } from '../face/features';

export const STYLE = { PONYTAIL: 0, BOB: 1, BUN: 2, BRAID: 3, UNDERCUT: 4 } as const;
export const STYLES = Object.keys(STYLE).length;
/** The man's cuts that are more than his painted scalp, after the woman's styles (men/shells.ts). */
export const CUT = { SHORT: STYLES, FULL: STYLES + 1 } as const;
/** Every head of hair, hers and his. */
export const HEADS = STYLES + Object.keys(CUT).length;
/** Of the man's haircuts (HAIR_NAMES[0]), the one drawn over his scalp: none shaved, buzzed, or when he has picked none. */
export const cutOf = (c?: { hair?: number }): number | undefined =>
  [undefined, undefined, CUT.SHORT, CUT.FULL][c?.hair ?? 0];

/** The hair style of the woman `id`: the one she picked (`c.hair`), else her id's, the same for everyone who sees her. */
export const styleOf = (id: number, c?: { hair?: number }): number =>
  c?.hair ?? Math.floor(hash(id, 311) * STYLES);

/** The woman's head to the man's (SCALE in skin.ts), and the lowest a style may hang on the man's head at rest, metres: the chin's height. */
export const [HEAD_SCALE, LOWEST] = [0.96, 1.592];
/** A style's scale on the man's head at rest: hers smaller, his own as it is. */
export const scaleOf = (style: number) => (style < STYLES ? HEAD_SCALE : 1);
