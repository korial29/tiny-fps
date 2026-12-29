// The Shadows option (2026-12-28): how finely the sun's shadows are drawn near the player.

export const SHADOW_LEVELS = ['standard', 'fine'] as const;
/** `standard`: one map of the sun, 9 cm a texel; `fine`: a second one round the player, 2.3 cm (data.ts). */
export type ShadowLevel = (typeof SHADOW_LEVELS)[number];
/** The names the Options tab gives them. */
export const SHADOW_NAMES: Record<ShadowLevel, string> = { standard: 'Standard', fine: 'Fine' };
/** The level of a player who chose none: Fine (the user, 2026-12-29, its frame times known: 60 fps held). */
export const SHADOW_DEFAULT: ShadowLevel = 'fine';
