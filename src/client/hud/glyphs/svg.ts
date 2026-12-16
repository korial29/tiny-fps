// A weapon's glyph as inline SVG markup, for the weapon counter and the kill feed.
import { GLYPHS, GRID } from './data';

const box = `viewBox="0 0 ${GRID[0]} ${GRID[1]}"`;

/** The path of the weapon `arm` (ARM), with its holes cut when it has some. */
export const glyphPath = (arm: number): string => {
  const [, d, holes] = GLYPHS[arm];
  return `<path${holes ? ' fill-rule="evenodd"' : ''} d="${d}"/>`;
};

/** The weapon `arm`'s glyph, an <svg> of class `cls` (none when empty). */
export const glyph = (arm: number, cls = ''): string =>
  `<svg${cls && ` class=${cls}`} ${box}>${glyphPath(arm)}</svg>`;

/** The weapon `arm`'s name, as the kill feed's title says it. */
export const glyphName = (arm: number): string => GLYPHS[arm]?.[0] ?? '';
