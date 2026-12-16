// The picture of a story screen. The pixel art comes later: the frame holds its place and names
// the picture, so the page already has the layout it will have.
export const frame = (name: string): string =>
  `<div class="frame" data-picture="${name}" role="img" aria-label="Picture to come"><span>${name}</span></div>`;

/** Words of the page as markup: the story's own text holds no markup, so only the quotes are escaped. */
export const esc = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
