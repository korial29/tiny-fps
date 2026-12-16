/** Words of the page as markup: the story's own text holds no markup, so only the quotes are escaped. */
export const esc = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
