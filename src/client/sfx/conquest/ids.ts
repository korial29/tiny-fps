// The conquest's themes by name (the user, 2026-12-16): what a scene plays. Apart from the themes
// themselves (themes.ts), which come in a chunk of their own, loaded on demand.

export type ThemeId =
  | 'intro-terran'
  | 'intro-hyoko'
  | 'intro-krigare'
  | 'map'
  | 'briefing'
  | 'won'
  | 'lost'
  | 'fallen'
  | 'palace';

/** The themes played once, after a match: the others loop. */
export const ONCE: ReadonlySet<ThemeId> = new Set(['won', 'lost']);
