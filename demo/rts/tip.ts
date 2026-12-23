// The consoles' hover card (the user, 2026-12-21: plain icons and pictures, the words on hover): a
// part's `data-tip` holds its name, its key and what it does; the card stands beside the console,
// clear of our cursor.

/** A part's `data-tip`. */
export const tip = (name: string, key: string, about: string): string =>
  [name, key, about].map(t => t.replace(/["|<>&]/g, '')).join('|');

/** CSS pixels between the card and what it tells of. */
const GAP = 10;

/** Shows the card of `part` (none: hidden), left of the sidebar's parts, over the strip's and the command bar's. */
export const showTip = (part: Element | undefined): void => {
  const card = document.getElementById('rts-tip');
  if (!card) {
    return;
  }
  const said = part instanceof HTMLElement ? part.dataset.tip : undefined;
  card.hidden = !said;
  if (!part || !said) {
    return;
  }
  const [name, key, about] = said.split('|');
  const html = `<strong>${name}</strong>${key ? `<kbd>${key}</kbd>` : ''}<p>${about}</p>`;
  if (card.dataset.said !== said) {
    card.dataset.said = said;
    card.innerHTML = html;
  }
  const r = part.getBoundingClientRect();
  const c = card.getBoundingClientRect();
  const beside = !!part.closest('#rts-side');
  const x = beside
    ? part.closest('#rts-side')!.getBoundingClientRect().left - c.width - GAP
    : r.left + r.width / 2 - c.width / 2;
  const y = beside
    ? r.top
    : part.closest('#rts-bar, #rts-squads')!.getBoundingClientRect().top - c.height - GAP;
  card.style.left = `${Math.max(4, x)}px`;
  card.style.top = `${Math.max(4, Math.min(innerHeight - c.height - 4, y))}px`;
};
