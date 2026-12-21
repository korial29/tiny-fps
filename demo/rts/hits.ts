// What of the page's own a point of the window is on: the Tab button (tab.ts) or a part of the
// sidebar (sidebar.ts). Both let the mouse through (pointer-events: none), as the pointer lock may
// hold the system's cursor and ours is drawn, so the hit is found here. control.ts acts on it.

export type Hit =
  | { kind: 'tab' }
  /** The radar, from its top left corner, 0 to 1 each way. */
  | { kind: 'radar'; u: number; v: number }
  /** A kind of squad to buy, a squad's reinforcement, a squad's line: their number. */
  | { kind: 'recruit' | 'buy' | 'squad'; n: number }
  /** An order of the menu (commands.ts COMMANDS). */
  | { kind: 'cmd'; cmd: string }
  /** The sidebar's own ground. */
  | { kind: 'bar' };

/** What answers a click, the innermost first: a squad's reinforcement lies on its line. */
const PARTS = ['recruit', 'buy', 'squad', 'cmd'] as const;

const inside = (el: Element, x: number, y: number): DOMRect | undefined => {
  const r = el.getBoundingClientRect();
  return x >= r.left && x < r.right && y >= r.top && y < r.bottom ? r : undefined;
};

/** The part under (x, y), CSS pixels, and its element. */
const partAt = (x: number, y: number): [Hit, Element] | undefined => {
  const tab = document.querySelector('#tab:not([hidden]):not(.off)');
  if (tab && inside(tab, x, y)) {
    return [{ kind: 'tab' }, tab];
  }
  const side = document.querySelector('#side:not([hidden])');
  if (!side || !inside(side, x, y)) {
    return undefined;
  }
  const radar = side.querySelector('#radar');
  const r = radar && inside(radar, x, y);
  if (r) {
    return [{ kind: 'radar', u: (x - r.left) / r.width, v: (y - r.top) / r.height }, radar];
  }
  for (const kind of PARTS) {
    const el = [...side.querySelectorAll<HTMLElement>(`[data-${kind}]`)].find(e => inside(e, x, y));
    if (el) {
      const value = el.dataset[kind]!;
      return [kind === 'cmd' ? { kind, cmd: value } : { kind, n: Number(value) }, el];
    }
  }
  return [{ kind: 'bar' }, side];
};

export const hitAt = (x: number, y: number): Hit | undefined => partAt(x, y)?.[0];

/** Lights the part under our cursor, and only it (page.ts .hover). */
export const hoverAt = (x: number, y: number): void => {
  const el = partAt(x, y)?.[1];
  for (const lit of document.querySelectorAll('.rts-page .hover')) {
    if (lit !== el) {
      lit.classList.remove('hover');
    }
  }
  el?.classList.add('hover');
};
