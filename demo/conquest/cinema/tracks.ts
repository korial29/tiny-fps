// Which 8-bit theme each conquest scene plays (the user, 2026-12-16): the world map, the
// briefing and the two endings their own; after a match, the fanfare or the defeat first, once. The
// pick of the level and the faction keeps the title page's theme; the intro has no music, only the
// narrator's voice (the user, 2026-12-23).
import type { ThemeId } from '../../../src/client/sfx/conquest/ids';
import type { SceneCue } from './scene';

/** The theme a scene loops; undefined in a match, on the title page, at the pick and in the intro. */
export const loopOf = (cue: SceneCue | undefined): ThemeId | undefined => {
  switch (cue?.scene) {
    case 'map':
    case 'briefing':
    case 'palace':
      return cue.scene;
    // The end credits roll to the palace's theme (the user, 2026-12-19).
    case 'credits':
      return 'palace';
    case 'lost':
      return 'fallen';
    default:
      return undefined;
  }
};

/** The theme played once before the loop: the match just won or lost. */
export const stingOf = (cue: SceneCue | undefined): ThemeId | undefined =>
  cue?.after === undefined ? undefined : cue.after ? 'won' : 'lost';

/** Whether the title page's theme waits: the conquest plays its own music, or the intro its silence. */
export const scored = (cue: SceneCue | undefined): boolean =>
  cue?.scene == 'intro' || !!(loopOf(cue) || stingOf(cue));

/** The theme a scene without music renders ahead: the map's, which follows the intro. */
export const aheadOf = (cue: SceneCue | undefined): ThemeId | undefined =>
  cue?.scene == 'intro' ? 'map' : undefined;

/** The theme likely to come after `id`: rendered ahead, while the page is idle. */
export const NEXT: Readonly<Partial<Record<ThemeId, readonly ThemeId[]>>> = {
  map: ['briefing'],
  briefing: ['won', 'lost'],
};
