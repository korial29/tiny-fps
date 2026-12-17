// The deathmatch HUD: the two players the score shows (top centre, round the clock), and the
// ranking under the own frags.
import { board } from './ranking';
import { insigniaImg } from '../profile/insignia';
import type { Row } from './ranking';

/** 1ST, 2ND, 3RD, 4TH… 11TH, 12TH, 13TH… 21ST. */
export const ordinal = (n: number): string => {
  const tens = n % 100;
  const end = tens >= 11 && tens <= 13 ? 'TH' : (['TH', 'ST', 'ND', 'RD'][n % 10] ?? 'TH');
  return `${n}${end}`;
};

/**
 * The two rows the score shows (the user, 2026-12-16: "YOU 3" and "7 BOB" did not say what they
 * were): the leader and the second, or the leader and the own player when he is neither.
 */
export const duel = (rows: readonly Row[], me: number): [Row | undefined, Row | undefined] => {
  const [first, second] = rows;
  const own = rows.find(r => r.id === me);
  return [first, own && own !== first && own !== second ? own : second];
};

/** A score chip: the place's badge, the name (YOU for the own player) and the frags, in his colour. */
const chip = (el: HTMLElement, r: Row | undefined, me: number) => {
  if (!r) {
    el.replaceChildren();
    el.className = '';
    return;
  }
  const badge = document.createElement('abbr');
  badge.textContent = ordinal(r.place);
  // Gold, silver and bronze for the podium, grey further down.
  badge.className = r.place <= 3 ? `p${r.place}` : '';
  const name = document.createElement('b');
  name.textContent = r.id === me ? 'YOU' : r.name.toUpperCase();
  const frags = document.createElement('data');
  frags.textContent = `${r.frags}`;
  el.replaceChildren(badge, name, frags);
  el.className = r.id === me ? 'me' : '';
  el.style.setProperty('--c', r.color);
};

/**
 * Writes `rows` into `list` (one <bdo> each (an <li> is a segment of the health bar), in their
 * colours) and the two score spans (duel()), only when they changed.
 */
export const createBoard = (list: HTMLElement, left: HTMLElement, right: HTMLElement) => {
  let shown = '';
  return {
    /** `rows` is the whole ranking (rank()), `me` the own id. */
    update(rows: readonly Row[], me: number) {
      const lines = board(rows, me);
      const pair = duel(rows, me);
      const key = [me, ...lines, '', ...pair]
        .map(r =>
          typeof r === 'object'
            ? `${r.id}|${r.rank}|${r.name}|${r.color}|${r.frags}|${r.place}`
            : r,
        )
        .join('\n');
      if (key === shown) {
        return;
      }
      shown = key;
      chip(left, pair[0], me);
      chip(right, pair[1], me);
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
        // The insignia in a ranked room alone (conquest, the user, 2026-12-16).
        li.replaceChildren(
          `${r.place}  `,
          ...(r.rank === undefined ? [] : [insigniaImg(r.rank, 2, true)]),
          ` ${r.name}  ${r.frags}`,
        );
      });
    },
    clear() {
      shown = '';
      list.replaceChildren();
      [left, right].forEach(el => chip(el, undefined, 0));
    },
  };
};
