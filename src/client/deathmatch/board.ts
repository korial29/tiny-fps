// The deathmatch HUD: the own frags and the leader's in place of the score, and the ranking under them.
import { board } from './ranking';
import type { Row } from './ranking';

/** Writes `rows` into `list` (one <bdo> each (an <li> is a segment of the health bar), in their colours) and the two score spans, only when they changed. */
export const createBoard = (list: HTMLElement, mine: HTMLElement, lead: HTMLElement) => {
  let shown = '';
  const text = (el: HTMLElement, s: string, color = '') => {
    if (el.textContent !== s) {
      el.textContent = s;
    }
    el.style.color = color;
  };
  return {
    /** `rows` is the whole ranking (rank()), `me` the own id. */
    update(rows: readonly Row[], me: number) {
      const lines = board(rows, me);
      const key = lines.map(r => `${r.id}|${r.name}|${r.color}|${r.frags}|${r.place}`).join('\n');
      if (key === shown) {
        return;
      }
      shown = key;
      const own = rows.find(r => r.id === me);
      const top = rows[0];
      text(mine, own ? `YOU ${own.frags}` : '', own?.color);
      text(lead, top ? `${top.frags} ${top.name.toUpperCase()}` : '', top?.color);
      while (list.children.length > lines.length) {
        list.lastElementChild!.remove();
      }
      while (list.children.length < lines.length) {
        list.append(document.createElement('bdo'));
      }
      lines.forEach((r, i) => {
        const li = list.children[i] as HTMLElement;
        li.style.color = r.color;
        li.style.fontWeight = r.id === me ? '900' : '';
        li.textContent = `${r.place}  ${r.name}  ${r.frags}`;
      });
    },
    clear() {
      shown = '';
      list.replaceChildren();
      [mine, lead].forEach(el => text(el, ''));
    },
  };
};
